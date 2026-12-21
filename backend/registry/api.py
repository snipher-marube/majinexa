import math
from decimal import Decimal

from accounts.members import Page, managed_org
from accounts.models import Organization
from accounts.services import _lock_managed_org
from django.contrib.gis.geos import Point
from django.core.exceptions import PermissionDenied
from django.db import transaction
from django.db.models import Avg, Count, F
from django.shortcuts import get_object_or_404
from django.urls import path, re_path
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view
from rest_framework import generics, serializers
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import APIView

from .assignments import Assignments
from .boundaries import Boundaries, BoundaryFile, scoped
from .drafts import DraftKey
from .exports import download
from .incident_updates import IncidentUpdates
from .models import (
    Asset,
    Incident,
    Inspection,
    Publication,
    RepairUpdate,
    Status,
    StatusEvent,
    WorkOrder,
)
from .portability import PortableRegister
from .receipts import KEY_HEADER, write_once
from .repairs import Repairs
from .reporting import InstitutionalReport
from .spatial import within_bounds


class StaleStatus(APIException):
    status_code = 409
    default_detail = "Asset changed. Refresh and review the current status."


class StatusInput(serializers.Serializer):
    expected_updated_at = serializers.CharField(max_length=64, trim_whitespace=False)
    status = serializers.ChoiceField(choices=Status.choices)


class AssetData(serializers.ModelSerializer):
    latitude = serializers.FloatField(source="location.y", min_value=-90, max_value=90)
    longitude = serializers.FloatField(
        source="location.x", min_value=-180, max_value=180
    )
    code = serializers.RegexField(r"^[a-zA-Z0-9][a-zA-Z0-9._-]*$", max_length=48)

    class Meta:
        model = Asset
        fields = (
            "id",
            "code",
            "kind",
            "name",
            "owner",
            "operator",
            "status",
            "latitude",
            "longitude",
            "updated_at",
        )

    def validate(self, attrs):
        if not all(math.isfinite(n) for n in attrs["location"].values()):
            raise serializers.ValidationError("Coordinates must be finite.")
        return attrs

    def create(self, validated_data):
        coords = validated_data.pop("location")
        code = validated_data.pop("code").upper()
        if Asset.objects.filter(
            organization=validated_data["organization"], code=code
        ).exists():
            raise serializers.ValidationError({"code": "Already registered."})
        return Asset.objects.create(
            **validated_data,
            code=code,
            location=Point(coords["x"], coords["y"], srid=4326),
        )


class EventData(serializers.ModelSerializer):
    class Meta:
        model = StatusEvent
        fields = ("status", "created_at")


def visible_assets(request, organization_id):
    org = get_object_or_404(Organization.visible_to(request.user), pk=organization_id)
    return Asset.objects.filter(organization=org)


def incident_status(request):
    if "incident_status" in request.query_params:
        return serializers.ChoiceField(choices=Incident.State.choices).run_validation(
            request.query_params["incident_status"]
        )
    return None


def repair_status(request):
    if "repair_status" in request.query_params:
        return serializers.ChoiceField(
            choices=WorkOrder.RepairState.choices
        ).run_validation(request.query_params["repair_status"])
    return None


def status_counts(queryset, states, field="status"):
    counts = dict.fromkeys(states.values, 0)
    counts.update(
        dict(queryset.order_by().values_list(field).annotate(total=Count("pk")))
    )
    return counts


def filtered_register(queryset, request, summary=None):
    selected = (
        serializers.ChoiceField(choices=Status.choices, required=False).run_validation(
            request.query_params["status"]
        )
        if "status" in request.query_params
        else None
    )
    # Keep the full geographic denominator when drilling into one status.
    state = incident_status(request)
    repair = repair_status(request)
    if summary is not None:
        summary.counts = status_counts(queryset, Status)
    if selected:
        queryset = queryset.filter(status=selected)
    reports = Incident.objects.filter(asset__in=queryset)
    if summary is not None:
        summary.incidents = status_counts(reports, Incident.State)
    orders = WorkOrder.objects.filter(asset__in=queryset)
    if state:
        reports = reports.filter(status=state)
        orders = orders.filter(incident__in=reports)
        queryset = queryset.filter(pk__in=reports.values("asset_id"))
    if summary is not None:
        summary.repairs = status_counts(orders, WorkOrder.RepairState, "repair_status")
        summary.mean_seconds = None
        if summary.repairs["completed"]:
            duration = RepairUpdate.objects.filter(
                order__in=orders,
                revision=F("order__repair_revision"),
                status="completed",
                order__repair_status="completed",
            ).aggregate(mean=Avg(F("recorded_at") - F("order__created_at")))["mean"]
            if duration is not None:
                summary.mean_seconds = duration.total_seconds()
    if repair:
        queryset = queryset.filter(
            pk__in=orders.filter(repair_status=repair).values("asset_id")
        )
    return queryset


def active_publications(user, organization_id):
    now = timezone.now()
    return Publication.objects.filter(
        organization_id=organization_id,
        organization__membership__user=user,
        organization__membership__role="manager",
        organization__membership__user__is_active=True,
        approved_at__lte=now,
        expires_at__gt=now,
        withdrawn_at=None,
    )


class SummaryData(serializers.Serializer):
    id = serializers.UUIDField()
    captured_at = serializers.DateTimeField()
    terms = serializers.CharField()
    attribution = serializers.CharField()
    status_counts = serializers.DictField(child=serializers.IntegerField(min_value=0))


@method_decorator(never_cache, name="dispatch")
class SummaryDownload(APIView):
    @extend_schema(responses=SummaryData)
    def get(self, request, organization_id, snapshot_id):
        record = get_object_or_404(
            active_publications(request.user, organization_id), pk=snapshot_id
        )
        return Response(
            SummaryData(record.payload()).data,
            headers={
                "Content-Disposition": f'attachment; filename="majinexa-summary-{snapshot_id}.json"'
            },
        )


class RegisterPage(Page):
    def paginate_queryset(self, queryset, request, view=None):
        self.publication_id = (
            active_publications(request.user, view.kwargs["organization_id"])
            .values_list("pk", flat=True)
            .first()
        )
        queryset = filtered_register(queryset, request, self)
        return super().paginate_queryset(queryset, request, view)

    def get_paginated_response(self, data):
        response = super().get_paginated_response(data)
        if self.publication_id:
            response.data["publication_id"] = self.publication_id
        response.data["status_counts"] = self.counts
        response.data["repair_counts"] = self.repairs
        response.data["mean_completion_seconds"] = self.mean_seconds
        response.data["incident_counts"] = self.incidents
        return response

    def get_paginated_response_schema(self, schema):
        result = super().get_paginated_response_schema(schema)
        result["properties"]["publication_id"] = {
            "type": "string",
            "format": "uuid",
            "description": "Active organization-wide summary for managers only.",
        }
        result["properties"]["mean_completion_seconds"] = {
            "type": "number",
            "nullable": True,
            "description": "Mean seconds from creation to latest completion for currently completed orders.",
        }
        result["required"].append("mean_completion_seconds")
        for key, states, description in [
            (
                "repair_counts",
                WorkOrder.RepairState,
                "Orders after service and incident filters, before repair filtering.",
            ),
            (
                "status_counts",
                Status,
                "All assets in the area before service filtering.",
            ),
            (
                "incident_counts",
                Incident.State,
                "Reports in the area after service filtering, before incident filtering.",
            ),
        ]:
            result["properties"][key] = {
                "type": "object",
                "required": states.values,
                "properties": {
                    state: {"type": "integer", "minimum": 0} for state in states.values
                },
                "description": description,
            }
            result["required"].append(key)
        return result


def geographic_register(request, organization_id):
    assets = visible_assets(request, organization_id)
    if "unit" in request.query_params:
        unit = serializers.UUIDField().run_validation(request.query_params["unit"])
        boundary = get_object_or_404(
            scoped(request.user, organization_id), unit_id=unit
        )
        assets = assets.filter(location__intersects=boundary.geometry)
    return within_bounds(assets, request.query_params.get("bbox")).order_by(
        "-updated_at", "pk"
    )


REGISTER_FILTERS = [
    OpenApiParameter("repair_status", str, enum=WorkOrder.RepairState.values),
    OpenApiParameter("status", str, enum=Status.values),
    OpenApiParameter("incident_status", str, enum=Incident.State.values),
    OpenApiParameter("unit", str, description="Administrative boundary UUID"),
    OpenApiParameter(
        "bbox",
        str,
        description="WGS84 west,south,east,north, inclusive. West greater than east crosses the antimeridian.",
    ),
]


@method_decorator(never_cache, name="dispatch")
class RegisterExport(APIView):
    def perform_content_negotiation(self, request, force=False):
        # The URL selects the streamed file type. DRF renders only JSON errors.
        return super().perform_content_negotiation(request, force=True)

    @extend_schema(
        parameters=[
            *REGISTER_FILTERS,
            OpenApiParameter(
                "extension",
                str,
                location=OpenApiParameter.PATH,
                enum=["csv", "geojson"],
            ),
        ],
        responses={
            (200, "text/csv"): OpenApiTypes.BINARY,
            (200, "application/geo+json"): OpenApiTypes.BINARY,
        },
    )
    def get(self, request, organization_id, extension):
        managed_org(request.user, organization_id)
        assets = geographic_register(request, organization_id)
        return download(filtered_register(assets, request), extension)


DRAFT_OWNER = OpenApiParameter("X-Draft-Owner", str, location=OpenApiParameter.HEADER)


def check_draft_owner(request):
    owner = request.headers.get("X-Draft-Owner")
    if owner is not None and owner != str(request.user.pk):
        raise PermissionDenied


@method_decorator(never_cache, name="dispatch")
@extend_schema_view(
    post=extend_schema(
        parameters=[KEY_HEADER, DRAFT_OWNER],
        responses={201: AssetData, 409: dict},
    ),
    get=extend_schema(parameters=REGISTER_FILTERS),
)
class Register(generics.ListCreateAPIView):
    serializer_class = AssetData
    pagination_class = RegisterPage

    def get_queryset(self):
        return geographic_register(self.request, self.kwargs["organization_id"])

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        check_draft_owner(request)
        org = _lock_managed_org(request.user, kwargs["organization_id"])
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)

        def apply():
            asset = data.save(organization=org)
            StatusEvent.objects.create(
                asset=asset, actor=request.user, status=asset.status
            )
            return data.data

        return write_once(request, org, "register", data.validated_data, apply, 201)


@method_decorator(never_cache, name="dispatch")
class History(generics.ListAPIView):
    serializer_class = EventData
    pagination_class = Page

    def get_queryset(self):
        asset = get_object_or_404(
            visible_assets(self.request, self.kwargs["organization_id"]),
            pk=self.kwargs["asset_id"],
        )
        return StatusEvent.objects.filter(asset=asset).order_by("-created_at", "-pk")


@method_decorator(never_cache, name="dispatch")
class UpdateStatus(APIView):
    @extend_schema(
        request=StatusInput,
        parameters=[KEY_HEADER],
        responses={200: AssetData, 409: dict},
    )
    @transaction.atomic
    def patch(self, request, organization_id, asset_id):
        org = _lock_managed_org(request.user, organization_id)
        asset = get_object_or_404(
            Asset.objects.select_for_update(), organization=org, pk=asset_id
        )
        data = StatusInput(data=request.data)
        data.is_valid(raise_exception=True)

        def apply():
            if (
                data.validated_data["expected_updated_at"]
                != AssetData(asset).data["updated_at"]
            ):
                raise StaleStatus
            status = data.validated_data["status"]
            if asset.status != status:
                asset.status = status
                asset.save(update_fields=["status", "updated_at"])
                StatusEvent.objects.create(
                    asset=asset, actor=request.user, status=status
                )
            return AssetData(asset).data

        return write_once(
            request, org, f"status:{asset_id}", data.validated_data, apply, 200
        )


class ChangePage(serializers.Serializer):
    results = AssetData(many=True)
    cursor = serializers.IntegerField()
    has_more = serializers.BooleanField()


@method_decorator(never_cache, name="dispatch")
class Changes(APIView):
    @extend_schema(
        parameters=[
            OpenApiParameter(
                "after",
                int,
                description="Last processed event cursor for this organization",
            )
        ],
        responses=ChangePage,
    )
    def get(self, request, organization_id):
        assets = visible_assets(request, organization_id)
        after = serializers.IntegerField(
            min_value=0, max_value=2147483647
        ).run_validation(request.query_params.get("after", "0"))
        events = list(
            StatusEvent.objects.filter(asset__in=assets, pk__gt=after)
            .select_related("asset")
            .order_by("pk")[:101]
        )
        page = events[:100]
        # Only the latest snapshot per asset is needed within this page.
        rows = {event.asset_id: event.asset for event in page}
        return Response(
            {
                "results": AssetData(list(rows.values()), many=True).data,
                "cursor": page[-1].pk if page else after,
                "has_more": len(events) > len(page),
            }
        )


EVIDENCE_FIELDS = ("flow_lpm", "pressure_kpa", "evidence_ref")


class ObservationData(serializers.ModelSerializer):
    flow_lpm = serializers.DecimalField(
        max_digits=10, decimal_places=3, min_value=Decimal("0"), required=False
    )
    pressure_kpa = serializers.DecimalField(
        max_digits=10, decimal_places=3, min_value=Decimal("0"), required=False
    )
    evidence_ref = serializers.RegexField(
        r"^[A-Za-z0-9][A-Za-z0-9_-]*\Z", max_length=48, required=False
    )

    def validate(self, attrs):
        if self.context["request"].FILES:
            raise serializers.ValidationError("File uploads are not supported.")
        return attrs

    def validate_observed_at(self, value):
        if value > timezone.now():
            raise serializers.ValidationError("Observation cannot be in the future.")
        return value


class InspectionData(ObservationData):
    class Meta:
        model = Inspection
        fields = (
            "id",
            "observed_at",
            "condition",
            "findings",
            "recorded_at",
            *EVIDENCE_FIELDS,
        )


class IncidentData(ObservationData):
    class Meta:
        model = Incident
        fields = (
            "id",
            "observed_at",
            "category",
            "findings",
            "recorded_at",
            "status",
            "revision",
            *EVIDENCE_FIELDS,
        )
        read_only_fields = ("status", "revision")


@method_decorator(never_cache, name="dispatch")
class Observations(generics.ListCreateAPIView):
    operation: str
    actor_field: str
    pagination_class = Page

    def get_queryset(self):
        asset = get_object_or_404(
            visible_assets(self.request, self.kwargs["organization_id"]),
            pk=self.kwargs["asset_id"],
        )
        return (
            self.get_serializer_class()
            .Meta.model.objects.filter(asset=asset)
            .order_by("-observed_at", "-pk")
        )

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        if self.operation == "inspect":
            check_draft_owner(request)
        org = _lock_managed_org(request.user, kwargs["organization_id"])
        asset = get_object_or_404(Asset, organization=org, pk=kwargs["asset_id"])
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)
        payload = {
            **data.validated_data,
            "observed_at": data.validated_data["observed_at"].isoformat(),
        }

        for field in ("flow_lpm", "pressure_kpa"):
            if field in payload:
                payload[field] = str(payload[field])

        def apply():
            data.save(asset=asset, **{self.actor_field: request.user})
            return data.data

        return write_once(
            request, org, f"{self.operation}:{asset.pk}", payload, apply, 201
        )


@extend_schema_view(
    post=extend_schema(
        parameters=[KEY_HEADER, DRAFT_OWNER], responses={201: InspectionData, 409: dict}
    )
)
class Inspections(Observations):
    serializer_class = InspectionData
    operation = "inspect"
    actor_field = "inspector"


@extend_schema_view(
    get=extend_schema(
        parameters=[
            OpenApiParameter("incident_id", int),
            OpenApiParameter("incident_status", str, enum=Incident.State.values),
        ]
    ),
    post=extend_schema(
        parameters=[KEY_HEADER], responses={201: IncidentData, 409: dict}
    ),
)
class Incidents(Observations):
    serializer_class = IncidentData
    operation = "incident"
    actor_field = "reporter"

    def get_queryset(self):
        reports = super().get_queryset()
        state = incident_status(self.request)
        if state:
            reports = reports.filter(status=state)
        if "incident_id" in self.request.query_params:
            target = serializers.IntegerField(
                min_value=1, max_value=2147483647
            ).run_validation(self.request.query_params["incident_id"])
            return reports.filter(pk=target)
        return reports


class WorkOrderData(serializers.ModelSerializer):
    incident_id = serializers.IntegerField(
        required=False, allow_null=True, min_value=1, max_value=2147483647
    )

    assignment = serializers.SerializerMethodField()

    def get_assignment(self, order) -> str:
        if not order.assignee_id:
            return "unassigned"
        if not order.assignee.user.is_active:
            return "inactive"
        return (
            "mine"
            if order.assignee.user_id == self.context["request"].user.pk
            else "assigned"
        )

    class Meta:
        model = WorkOrder
        fields = (
            "id",
            "priority",
            "instructions",
            "incident_id",
            "created_at",
            "assignment",
            "assignment_revision",
            "repair_status",
            "repair_revision",
        )
        read_only_fields = ("assignment_revision", "repair_status", "repair_revision")


@method_decorator(never_cache, name="dispatch")
@extend_schema_view(
    get=extend_schema(
        parameters=[
            OpenApiParameter("repair_status", str, enum=WorkOrder.RepairState.values),
            OpenApiParameter("incident_status", str, enum=Incident.State.values),
            OpenApiParameter("incident_id", int),
        ]
    ),
    post=extend_schema(
        parameters=[KEY_HEADER], responses={201: WorkOrderData, 409: dict}
    ),
)
class WorkOrders(generics.ListCreateAPIView):
    serializer_class = WorkOrderData
    pagination_class = Page

    def get_queryset(self):
        asset = get_object_or_404(
            visible_assets(self.request, self.kwargs["organization_id"]),
            pk=self.kwargs["asset_id"],
        )
        orders = WorkOrder.objects.filter(asset=asset)
        state = incident_status(self.request)
        repair = repair_status(self.request)
        if state:
            orders = orders.filter(incident__status=state)
        if repair:
            orders = orders.filter(repair_status=repair)
        if "incident_id" in self.request.query_params:
            target = serializers.IntegerField(
                min_value=1, max_value=2147483647
            ).run_validation(self.request.query_params["incident_id"])
            orders = orders.filter(incident_id=target)
        return orders.select_related("assignee__user").order_by("-pk")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        org = _lock_managed_org(request.user, kwargs["organization_id"])
        asset = get_object_or_404(Asset, organization=org, pk=kwargs["asset_id"])
        data = self.get_serializer(data=request.data)
        data.is_valid(raise_exception=True)
        incident_id = data.validated_data.get("incident_id")
        if incident_id is not None:
            get_object_or_404(Incident, asset=asset, pk=incident_id)

        def apply():
            data.save(asset=asset, created_by=request.user)
            return data.data

        return write_once(
            request, org, f"work-order:{asset.pk}", data.validated_data, apply, 201
        )


urlpatterns = [
    path("<uuid:asset_id>/work-orders/<int:order_id>/repairs/", Repairs.as_view()),
    path(
        "<uuid:asset_id>/work-orders/<int:order_id>/assignments/", Assignments.as_view()
    ),
    path("<uuid:asset_id>/work-orders/", WorkOrders.as_view()),
    path(
        "<uuid:asset_id>/incidents/<int:incident_id>/updates/",
        IncidentUpdates.as_view(),
    ),
    path("<uuid:asset_id>/incidents/", Incidents.as_view()),
    path("<uuid:asset_id>/inspections/", Inspections.as_view()),
    path("publications/<uuid:snapshot_id>/", SummaryDownload.as_view()),
    path("portable/", PortableRegister.as_view()),
    re_path(r"^export/(?P<extension>csv|geojson)/$", RegisterExport.as_view()),
    path("report/", InstitutionalReport.as_view()),
    path("changes/", Changes.as_view()),
    path("draft-key/", DraftKey.as_view()),
    path("boundaries/", Boundaries.as_view()),
    path("boundaries/<uuid:unit_id>/", BoundaryFile.as_view()),
    path("", Register.as_view()),
    path("<uuid:asset_id>/history/", History.as_view()),
    path("<uuid:asset_id>/status/", UpdateStatus.as_view()),
]
