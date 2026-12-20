import base64

from accounts.members import managed_org
from django.utils.crypto import salted_hmac
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView


class DraftAccess(serializers.Serializer):
    user_id = serializers.UUIDField()
    key = serializers.CharField()


@method_decorator(never_cache, name="dispatch")
class DraftKey(APIView):
    @extend_schema(responses=DraftAccess)
    def get(self, request, organization_id):
        org = managed_org(request.user, organization_id)
        material = salted_hmac(
            "majinexa.registry.offline-drafts.v1",
            f"{org.pk}:{request.user.pk}",
            algorithm="sha256",
        ).digest()
        return Response(
            {
                "user_id": request.user.pk,
                "key": base64.b64encode(material).decode("ascii"),
            }
        )
