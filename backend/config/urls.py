from django.db import DatabaseError, connection
from django.urls import include, path
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


class Probe(serializers.Serializer):
    status = serializers.CharField()


@extend_schema(responses=Probe)
@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok"})


@extend_schema(responses={200: Probe, 503: Probe})
@api_view(["GET"])
@permission_classes([AllowAny])
def ready(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT PostGIS_Version()")
            cursor.fetchone()
    except DatabaseError:
        return Response({"status": "unavailable"}, status=503)
    return Response({"status": "ready"})


urlpatterns = [
    path("api/v1/", include("accounts.api")),
    path(
        "api/v1/organizations/<uuid:organization_id>/assets/", include("registry.api")
    ),
    path("api/v1/health/", health),
    path("api/v1/ready/", ready),
]
