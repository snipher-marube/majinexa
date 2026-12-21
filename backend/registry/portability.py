"""Private, versioned operational data handover."""

import json
from datetime import datetime
from tempfile import TemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile

from accounts.members import managed_org
from accounts.models import AdministrativeUnit
from django.contrib.gis.geos import GEOSGeometry
from django.db import connection, transaction
from django.db.models import F
from django.http import FileResponse
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView

from .models import (
    Asset,
    Assignment,
    Boundary,
    Incident,
    IncidentUpdate,
    Inspection,
    RepairUpdate,
    StatusEvent,
    WorkOrder,
)


def datasets(org):
    assets = Asset.objects.filter(organization=org)
    units = AdministrativeUnit.objects.filter(organization=org)
    incidents = Incident.objects.filter(asset__in=assets)
    orders = WorkOrder.objects.filter(asset__in=assets)
    if (
        orders.exclude(incident=None).exclude(incident__asset_id=F("asset_id")).exists()
        or units.exclude(parent=None).exclude(parent__organization=org).exists()
    ):
        raise ValidationError("Resolve inconsistent register links before exporting.")
    observation = (
        "id",
        "asset_id",
        "observed_at",
        "recorded_at",
        "flow_lpm",
        "pressure_kpa",
        "evidence_ref",
        "findings",
    )
    yield (
        "assets",
        assets.values(
            "id",
            "code",
            "name",
            "kind",
            "status",
            "owner",
            "operator",
            "location",
            "updated_at",
        ),
    )
    yield (
        "status_events",
        StatusEvent.objects.filter(asset__in=assets).values(
            "id", "asset_id", "status", "created_at"
        ),
    )
    yield (
        "inspections",
        Inspection.objects.filter(asset__in=assets).values(*observation, "condition"),
    )
    yield "incidents", incidents.values(*observation, "category", "status", "revision")
    yield (
        "incident_updates",
        IncidentUpdate.objects.filter(incident__in=incidents).values(
            "id", "incident_id", "revision", "status", "note", "recorded_at"
        ),
    )
    yield (
        "work_orders",
        orders.values(
            "id",
            "asset_id",
            "incident_id",
            "priority",
            "instructions",
            "created_at",
            "repair_status",
            "repair_revision",
            "assignment_revision",
        ),
    )
    yield (
        "assignments",
        Assignment.objects.filter(order__in=orders).values(
            "id", "order_id", "revision", "created_at"
        ),
    )
    yield (
        "repair_updates",
        RepairUpdate.objects.filter(order__in=orders).values(
            "id",
            "order_id",
            "assignment_revision",
            "revision",
            "status",
            "note",
            "recorded_at",
        ),
    )
    yield (
        "units",
        units.values("id", "parent_id", "code", "name", "level", "created_at"),
    )
    yield (
        "boundaries",
        Boundary.objects.filter(unit__in=units).values(
            "unit_id", "geometry", "source", "imported_at"
        ),
    )


def encode(value):
    if isinstance(value, GEOSGeometry):
        return json.loads(value.geojson)
    if isinstance(value, datetime):
        return value.isoformat()
    return str(value)


@transaction.atomic
def write_archive(stream, user, organization_id):
    # Take a single snapshot across all files, ending before the client reads.
    with connection.cursor() as cursor:
        cursor.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
    org = managed_org(user, organization_id)
    counts: dict[str, int] = {}
    manifest = {
        "version": 1,
        "organization_id": org.pk,
        "organization_name": org.name,
        "created_at": timezone.now(),
        "counts": counts,
    }
    with ZipFile(stream, "w", compression=ZIP_DEFLATED) as archive:
        for name, query in datasets(org):
            filename = name + ".jsonl"
            counts[filename] = 0
            with archive.open(filename, "w", force_zip64=True) as target:
                for row in query.order_by("pk").iterator(chunk_size=250):
                    target.write(
                        (
                            json.dumps(row, default=encode, ensure_ascii=False) + "\n"
                        ).encode()
                    )
                    counts[filename] += 1
        archive.writestr("manifest.json", json.dumps(manifest, default=encode))


@method_decorator(never_cache, name="dispatch")
class PortableRegister(APIView):
    def perform_content_negotiation(self, request, force=False):
        # FileResponse serves ZIP even when the client only accepts that type.
        return super().perform_content_negotiation(request, force=True)

    @extend_schema(responses={(200, "application/zip"): OpenApiTypes.BINARY})
    def get(self, request, organization_id):
        if request.query_params:
            raise ValidationError(
                "This archive covers the entire organization. Remove filters."
            )
        stream = TemporaryFile()
        try:
            write_archive(stream, request.user, organization_id)
            stream.seek(0)
            return FileResponse(
                stream,
                as_attachment=True,
                filename=f"majinexa-{organization_id}.zip",
                content_type="application/zip",
            )
        except Exception:
            stream.close()
            raise
