from django.db.models import F
from django.shortcuts import get_object_or_404
from django.urls import path
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import generics, serializers

from .members import MemberDetail, Members, Page, managed_org
from .models import (
    AccountEvent,
    AdministrativeUnit,
    Membership,
    MembershipEvent,
    Organization,
)
from .services import create_unit
from .sessions import CsrfToken, CurrentSession, SignIn


class OrganizationSerializer(serializers.ModelSerializer):
    role = serializers.ChoiceField(choices=Membership.Role.choices, read_only=True)

    class Meta:
        model = Organization
        fields = ("id", "name", "role")


class UnitSerializer(serializers.ModelSerializer):
    parent_id = serializers.UUIDField(allow_null=True, required=False)

    class Meta:
        model = AdministrativeUnit
        fields = ("id", "code", "level", "name", "parent_id")


@method_decorator(never_cache, name="dispatch")
@method_decorator(ensure_csrf_cookie, name="dispatch")
class Organizations(generics.ListAPIView):
    serializer_class = OrganizationSerializer
    pagination_class = Page

    def get_queryset(self):
        return (
            Organization.visible_to(self.request.user)
            .annotate(role=F("membership__role"))
            .order_by("name", "pk")
        )


@method_decorator(never_cache, name="dispatch")
class Units(generics.ListCreateAPIView):
    serializer_class = UnitSerializer
    pagination_class = Page

    def get_queryset(self):
        org = get_object_or_404(
            Organization.visible_to(self.request.user),
            pk=self.kwargs["organization_id"],
        )
        return AdministrativeUnit.objects.filter(organization=org).order_by("code")

    def perform_create(self, serializer):
        from django.core.exceptions import ValidationError

        try:
            serializer.instance = create_unit(
                self.request.user,
                self.kwargs["organization_id"],
                **serializer.validated_data,
            )
        except ValidationError as exc:
            raise serializers.ValidationError(exc.messages) from exc


class EventSerializer(serializers.ModelSerializer):
    actor_id = serializers.UUIDField(read_only=True, allow_null=True)
    recipient_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = MembershipEvent
        fields = ("id", "action", "actor_id", "recipient_id", "role", "created_at")


@method_decorator(never_cache, name="dispatch")
class MembershipHistory(generics.ListAPIView):
    serializer_class = EventSerializer
    pagination_class = Page

    def get_queryset(self):
        org = managed_org(self.request.user, self.kwargs["organization_id"])
        return MembershipEvent.objects.filter(organization=org).order_by(
            "-created_at", "-pk"
        )


class AccountEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccountEvent
        fields = ("action", "created_at")


@method_decorator(never_cache, name="dispatch")
class AccountHistory(generics.ListAPIView):
    serializer_class = AccountEventSerializer
    pagination_class = Page

    def get_queryset(self):
        return AccountEvent.objects.filter(user=self.request.user).order_by(
            "-created_at", "-pk"
        )


urlpatterns = [
    path("session/activity/", AccountHistory.as_view()),
    path("organizations/<uuid:organization_id>/memberships/", Members.as_view()),
    path(
        "organizations/<uuid:organization_id>/memberships/<int:membership_id>/",
        MemberDetail.as_view(),
    ),
    path("session/", CurrentSession.as_view()),
    path("session/csrf/", CsrfToken.as_view()),
    path("session/login/", SignIn.as_view()),
    path("organizations/", Organizations.as_view()),
    path("organizations/<uuid:organization_id>/units/", Units.as_view()),
    path(
        "organizations/<uuid:organization_id>/membership-events/",
        MembershipHistory.as_view(),
    ),
]
