from datetime import UTC, datetime, time, timedelta

from accounts.models import Organization
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from .boundaries import scoped
from .models import Asset, Incident, IncidentUpdate, Inspection, RepairUpdate, WorkOrder


class ReportPeriod(serializers.Serializer):
    start = serializers.DateField()
    end = serializers.DateField()
    unit = serializers.UUIDField(required=False)

    def validate(self, attrs):
        if attrs["start"] > attrs["end"] or attrs["end"] > timezone.now().date():
            raise serializers.ValidationError("Choose ordered UTC dates through today.")
        return attrs


class ActivityTotals(ReportPeriod):
    organization = serializers.CharField()
    area = serializers.CharField(allow_null=True)
    generated_at = serializers.DateTimeField()
    inspections = serializers.IntegerField()
    incidents = serializers.IntegerField()
    resolved = serializers.IntegerField()
    orders = serializers.IntegerField()
    completed = serializers.IntegerField()


@method_decorator(never_cache, name="dispatch")
class InstitutionalReport(APIView):
    @extend_schema(parameters=[ReportPeriod], responses=ActivityTotals)
    def get(self, request, organization_id):
        org = get_object_or_404(
            Organization.visible_to(request.user), pk=organization_id
        )
        period = ReportPeriod(data=request.query_params)
        period.is_valid(raise_exception=True)
        dates = period.validated_data
        assets = Asset.objects.filter(organization=org)
        area = None
        if "unit" in dates:
            boundary = get_object_or_404(
                scoped(request.user, organization_id), unit_id=dates["unit"]
            )
            assets = assets.filter(location__intersects=boundary.geometry)
            area = f"{boundary.unit.code} · {boundary.unit.name}"

        generated = timezone.now()
        start = datetime.combine(dates["start"], time.min, UTC)
        stop = min(
            generated, datetime.combine(dates["end"] + timedelta(days=1), time.min, UTC)
        )
        window = {"recorded_at__gte": start, "recorded_at__lt": stop}
        totals = {
            **dates,
            "organization": org.name,
            "area": area,
            "generated_at": generated,
            "inspections": Inspection.objects.filter(
                asset__in=assets, **window
            ).count(),
            "incidents": Incident.objects.filter(asset__in=assets, **window).count(),
            "resolved": IncidentUpdate.objects.filter(
                incident__asset__in=assets, status=Incident.State.RESOLVED, **window
            )
            .values("incident_id")
            .distinct()
            .count(),
            "orders": WorkOrder.objects.filter(
                asset__in=assets, created_at__gte=start, created_at__lt=stop
            ).count(),
            "completed": RepairUpdate.objects.filter(
                order__asset__in=assets,
                status=WorkOrder.RepairState.COMPLETED,
                **window,
            )
            .values("order_id")
            .distinct()
            .count(),
        }
        return Response(ActivityTotals(totals).data)
