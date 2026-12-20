from django.shortcuts import get_object_or_404
from django.urls import path
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import generics, serializers
from rest_framework.pagination import PageNumberPagination

from .models import AdministrativeUnit, Organization
from .services import create_unit


class Page(PageNumberPagination):
    page_size = 50


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ("id", "name")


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
        return Organization.visible_to(self.request.user).order_by("name", "pk")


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


urlpatterns = [
    path("organizations/", Organizations.as_view()),
    path("organizations/<uuid:organization_id>/units/", Units.as_view()),
]
