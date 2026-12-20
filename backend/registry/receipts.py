import hashlib
import json
from uuid import UUID

from drf_spectacular.utils import OpenApiParameter
from rest_framework import serializers
from rest_framework.response import Response

from .models import WriteReceipt

KEY_HEADER = OpenApiParameter(
    "Idempotency-Key",
    UUID,
    location=OpenApiParameter.HEADER,
    description="Reuse this UUID only to retry the same write.",
)


def write_once(request, org, operation, validated, apply, status):
    """Called inside the transaction holding the organization's write lock."""
    raw = request.headers.get("Idempotency-Key")
    if raw is None:
        return Response(apply(), status=status)
    key = serializers.UUIDField().run_validation(raw)
    canonical = json.dumps([operation, validated], sort_keys=True, allow_nan=False)
    fingerprint = hashlib.sha256(canonical.encode()).hexdigest()
    identity = {"organization": org, "actor": request.user, "key": key}
    receipt = WriteReceipt.objects.filter(**identity).first()
    if receipt:
        if receipt.fingerprint != fingerprint:
            return Response(
                {"detail": "Operation key already used for a different request."},
                status=409,
            )
        return Response(
            receipt.response, status=status, headers={"Idempotency-Replayed": "true"}
        )
    result = apply()
    WriteReceipt.objects.create(**identity, fingerprint=fingerprint, response=result)
    return Response(result, status=status)
