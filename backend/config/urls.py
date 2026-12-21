from pathlib import Path

from django.apps import apps
from django.conf import settings
from django.contrib.auth.decorators import login_required
from django.db import DatabaseError, connection
from django.urls import include, path
from django.views.decorators.cache import never_cache
from django.views.static import serve
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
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


viewer_login = login_required(login_url="/")

urlpatterns = [
    path("api/schema/", never_cache(SpectacularAPIView.as_view()), name="schema"),
    path(
        "api/docs/",
        never_cache(viewer_login(SpectacularSwaggerView.as_view())),
        name="swagger-ui",
    ),
    path(
        "api/redoc/",
        never_cache(
            viewer_login(SpectacularRedocView.as_view(template_name="redoc.html"))
        ),
        name="redoc",
    ),
    path("api/v1/", include("accounts.api")),
    path(
        "api/v1/organizations/<uuid:organization_id>/assets/", include("registry.api")
    ),
    path("api/v1/health/", health),
    path("api/v1/ready/", ready),
]

# Expose only the packaged viewer files, including when DEBUG is off.
sidecar = "drf_spectacular_sidecar"
root = Path(apps.get_app_config(sidecar).path) / "static" / sidecar
for asset in (
    "swagger-ui-dist/swagger-ui.css",
    "swagger-ui-dist/swagger-ui-bundle.js",
    "swagger-ui-dist/swagger-ui-standalone-preset.js",
    "swagger-ui-dist/favicon-32x32.png",
    "redoc/bundles/redoc.standalone.js",
):
    urlpatterns.append(
        path(
            f"{settings.STATIC_URL.lstrip('/')}{sidecar}/{asset}",
            serve,
            {"document_root": root, "path": asset},
        )
    )
