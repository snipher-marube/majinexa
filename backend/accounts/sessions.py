from django.contrib.auth import authenticate, login, logout
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from .models import AccountEvent


class SessionInfo(serializers.Serializer):
    user_id = serializers.UUIDField()


@method_decorator(never_cache, name="dispatch")
@method_decorator(ensure_csrf_cookie, name="dispatch")
class CurrentSession(APIView):
    @extend_schema(responses=SessionInfo)
    def get(self, request):
        return Response({"user_id": request.user.pk})

    @extend_schema(request=None, responses={204: None})
    def delete(self, request):
        user = request.user
        logout(request)
        AccountEvent.objects.create(user=user, action=AccountEvent.Action.SIGN_OUT)
        return Response(status=204)


class Credentials(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(
        write_only=True, trim_whitespace=False, max_length=4096
    )


@method_decorator(never_cache, name="dispatch")
@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfToken(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses={204: None})
    def get(self, request):
        return Response(status=204)


class LoginThrottle(AnonRateThrottle):
    rate = "10/min"


@method_decorator(never_cache, name="dispatch")
@method_decorator(csrf_protect, name="dispatch")
class SignIn(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [LoginThrottle]

    @extend_schema(request=Credentials, responses=SessionInfo)
    def post(self, request):
        if request.user.is_authenticated:
            return Response(status=409)
        data = Credentials(data=request.data)
        data.is_valid(raise_exception=True)
        user = authenticate(request, **data.validated_data)
        if user is None:
            return Response({"detail": "Invalid credentials."}, status=403)
        login(request, user)
        AccountEvent.objects.create(user=user, action=AccountEvent.Action.SIGN_IN)
        return Response({"user_id": user.pk})
