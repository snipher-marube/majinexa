from accounts.members import Page
from accounts.models import Organization
from accounts.services import _lock_managed_org
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, serializers
from rest_framework.exceptions import APIException

from .models import Incident, IncidentUpdate
from .receipts import KEY_HEADER, write_once


class StaleIncident(APIException):
    status_code = 409
    default_detail = "Review the latest incident status before submitting again."


class UpdateInput(serializers.Serializer):
    expected_revision = serializers.IntegerField(min_value=0)
    status = serializers.ChoiceField(
        choices=[Incident.State.IN_PROGRESS, Incident.State.RESOLVED]
    )
    note = serializers.CharField(max_length=1000)


class UpdateData(serializers.ModelSerializer):
    class Meta:
        model = IncidentUpdate
        fields = ("revision", "status", "note", "recorded_at")


@method_decorator(never_cache, name="dispatch")
@extend_schema_view(
    post=extend_schema(
        request=UpdateInput,
        parameters=[KEY_HEADER],
        responses={201: UpdateData, 409: dict},
    )
)
class IncidentUpdates(generics.ListCreateAPIView):
    serializer_class = UpdateData
    pagination_class = Page

    def get_queryset(self):
        incident = get_object_or_404(
            Incident,
            pk=self.kwargs["incident_id"],
            asset_id=self.kwargs["asset_id"],
            asset__organization__in=Organization.visible_to(self.request.user).filter(
                pk=self.kwargs["organization_id"]
            ),
        )
        return IncidentUpdate.objects.filter(incident=incident).order_by("-revision")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        org = _lock_managed_org(request.user, kwargs["organization_id"])
        incident = get_object_or_404(
            Incident.objects.select_for_update(),
            pk=kwargs["incident_id"],
            asset_id=kwargs["asset_id"],
            asset__organization=org,
        )
        data = UpdateInput(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data

        def apply():
            if incident.revision != values["expected_revision"]:
                raise StaleIncident
            if incident.status == values["status"]:
                raise serializers.ValidationError(
                    {"status": "Choose a different status."}
                )
            incident.status = values["status"]
            incident.revision += 1
            incident.save(update_fields=["status", "revision"])
            event = IncidentUpdate.objects.create(
                incident=incident,
                actor=request.user,
                status=incident.status,
                revision=incident.revision,
                note=values["note"],
            )
            return UpdateData(event).data

        return write_once(
            request, org, f"incident-update:{incident.pk}", values, apply, 201
        )
