import json

from accounts.members import Page, managed_org
from accounts.models import AdministrativeUnit, Organization
from accounts.services import _lock_managed_org
from django.contrib.gis.geos import MultiPolygon, Polygon
from django.contrib.gis.geos.error import GEOSException
from django.db import transaction
from django.db.models import Count, JSONField, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce, JSONObject
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers
from rest_framework.parsers import JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Asset, Boundary, Status


class GeoJSONParser(JSONParser):
    media_type = "application/geo+json"


class Properties(serializers.Serializer):
    code = serializers.CharField(max_length=64)
    name = serializers.CharField(max_length=150)
    level = serializers.CharField(max_length=80)
    source = serializers.CharField(max_length=240)


class Feature(serializers.Serializer):
    type = serializers.ChoiceField(choices=["Feature"])
    properties = Properties()
    geometry = serializers.DictField()

    def validate_geometry(self, data):
        if "crs" in data or data.get("type") not in ("Polygon", "MultiPolygon"):
            raise serializers.ValidationError("Expected WGS84 Polygon or MultiPolygon.")
        parts = data.get("coordinates")
        if data["type"] == "Polygon":
            parts = [parts]
        try:
            if not isinstance(parts, list) or not parts:
                raise ValueError
            polygons = []
            for rings in parts:
                if not isinstance(rings, list) or not rings:
                    raise ValueError
                for ring in rings:
                    if (
                        not isinstance(ring, list)
                        or len(ring) < 4
                        or ring[0] != ring[-1]
                    ):
                        raise ValueError
                    for point in ring:
                        if (
                            not isinstance(point, list)
                            or len(point) != 2
                            or any(type(n) not in (float, int) for n in point)
                        ):
                            raise ValueError
                        if not (-180 <= point[0] <= 180 and -90 <= point[1] <= 90):
                            raise ValueError
                    if any(
                        abs(a[0] - b[0]) > 180
                        for a, b in zip(ring, ring[1:], strict=False)
                    ):
                        raise ValueError
                polygons.append(Polygon(*rings))
            geometry = MultiPolygon(*polygons, srid=4326)
            if not geometry.valid or geometry.empty:
                raise ValueError
            return geometry
        except (TypeError, ValueError, GEOSException) as exc:
            raise serializers.ValidationError(
                "Invalid polygon. Check rings, coordinates and date-line splits."
            ) from exc


class Collection(serializers.Serializer):
    type = serializers.ChoiceField(choices=["FeatureCollection"])
    features = Feature(many=True, allow_empty=False, max_length=50)

    def validate(self, data):
        if "crs" in self.initial_data or any(
            "crs" in item for item in self.initial_data["features"]
        ):
            raise serializers.ValidationError("Only WGS84 GeoJSON is supported.")
        return data


class ServiceCounts(serializers.Serializer):
    working = serializers.IntegerField()
    limited = serializers.IntegerField()
    down = serializers.IntegerField()
    unknown = serializers.IntegerField()


class Summary(serializers.ModelSerializer):
    status_counts = ServiceCounts(read_only=True)
    code = serializers.CharField(source="unit.code")
    name = serializers.CharField(source="unit.name")
    level = serializers.CharField(source="unit.level")
    unit_id = serializers.UUIDField()

    class Meta:
        model = Boundary
        fields = (
            "unit_id",
            "name",
            "code",
            "level",
            "source",
            "imported_at",
            "status_counts",
        )


def scoped(user, organization_id):
    org = get_object_or_404(Organization.visible_to(user), pk=organization_id)
    return Boundary.objects.filter(unit__organization=org).select_related("unit")


@method_decorator(never_cache, name="dispatch")
class Boundaries(generics.ListAPIView):
    serializer_class = Summary
    pagination_class = Page
    parser_classes = [JSONParser, GeoJSONParser]

    def get_queryset(self):
        org_id = self.kwargs["organization_id"]
        # One spatial aggregate per polygon in the paginated query.
        counts = (
            Asset.objects.filter(
                organization_id=org_id, location__intersects=OuterRef("geometry")
            )
            .order_by()
            .values("organization_id")
            .annotate(
                totals=JSONObject(
                    **{
                        state: Count("pk", filter=Q(status=state))
                        for state in Status.values
                    }
                )
            )
            .values("totals")
        )
        return (
            scoped(self.request.user, org_id)
            .annotate(
                status_counts=Coalesce(
                    Subquery(counts),
                    Value(dict.fromkeys(Status.values, 0), output_field=JSONField()),
                )
            )
            .defer("geometry")
            .order_by("unit__code")
        )

    @extend_schema(request=Collection, responses={201: None})
    def post(self, request, organization_id):
        managed_org(request.user, organization_id)
        if int(request.META.get("CONTENT_LENGTH") or 0) > 1_000_000:
            raise serializers.ValidationError("Maximum size is 1 MB.")
        data = Collection(data=request.data)
        data.is_valid(raise_exception=True)
        with transaction.atomic():
            org = _lock_managed_org(request.user, organization_id)
            for feature in data.validated_data["features"]:
                p = feature["properties"]
                unit, _ = AdministrativeUnit.objects.get_or_create(
                    organization=org,
                    code=p["code"],
                    defaults={
                        "name": p["name"],
                        "level": p["level"],
                        "created_by": request.user,
                    },
                )
                if (unit.name, unit.level) != (
                    p["name"],
                    p["level"],
                ) or Boundary.objects.filter(unit=unit).exists():
                    raise serializers.ValidationError(
                        {"code": f"Conflicting boundary or metadata for {unit.code}"}
                    )
                Boundary.objects.create(
                    unit=unit,
                    geometry=feature["geometry"],
                    source=p["source"],
                    imported_by=request.user,
                )
        return Response(status=201)


@method_decorator(never_cache, name="dispatch")
class BoundaryFile(APIView):
    @extend_schema(responses=Collection)
    def get(self, request, organization_id, unit_id):
        boundary = get_object_or_404(
            scoped(request.user, organization_id), unit_id=unit_id
        )
        fields = Summary(boundary).data
        feature = {
            "type": "Feature",
            "properties": {
                key: fields[key] for key in ("name", "code", "level", "source")
            },
            "geometry": json.loads(boundary.geometry.geojson),
        }
        return Response(
            {"type": "FeatureCollection", "features": [feature]},
            content_type="application/geo+json",
        )
