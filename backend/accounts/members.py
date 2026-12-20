from django.core.exceptions import ValidationError
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Membership, Organization, User
from .services import grant_membership, update_membership


class Page(PageNumberPagination):
    page_size = 50


def managed_org(user, organization_id):
    return get_object_or_404(
        Organization.objects.filter(
            membership__user=user,
            membership__user__is_active=True,
            membership__role=Membership.Role.MANAGER,
        ),
        pk=organization_id,
    )


class RoleInput(serializers.Serializer):
    role = serializers.ChoiceField(choices=Membership.Role.choices)


class Member(RoleInput):
    id = serializers.IntegerField(read_only=True)
    user_id = serializers.UUIDField()


@method_decorator(never_cache, name="dispatch")
class Members(generics.ListCreateAPIView):
    serializer_class = Member
    pagination_class = Page

    def get_queryset(self):
        org = managed_org(self.request.user, self.kwargs["organization_id"])
        return Membership.objects.filter(organization=org).order_by("pk")

    def perform_create(self, serializer):
        org = managed_org(self.request.user, self.kwargs["organization_id"])
        data = serializer.validated_data
        try:
            recipient = User.objects.get(pk=data["user_id"], is_active=True)
            serializer.instance = grant_membership(
                self.request.user, org.pk, recipient, data["role"]
            )
        except (User.DoesNotExist, ValidationError) as exc:
            raise serializers.ValidationError("Cannot grant membership.") from exc


@method_decorator(never_cache, name="dispatch")
class MemberDetail(APIView):
    def change(self, request, organization_id, membership_id, role=None):
        org = managed_org(request.user, organization_id)
        try:
            return update_membership(request.user, org.pk, membership_id, role)
        except Membership.DoesNotExist as exc:
            raise Http404 from exc
        except ValidationError as exc:
            raise serializers.ValidationError("Cannot change membership.") from exc

    @extend_schema(request=RoleInput, responses=Member)
    def patch(self, request, organization_id, membership_id):
        data = RoleInput(data=request.data)
        data.is_valid(raise_exception=True)
        result = self.change(
            request, organization_id, membership_id, data.validated_data["role"]
        )
        return Response(Member(result).data)

    @extend_schema(responses={204: None})
    def delete(self, request, organization_id, membership_id):
        self.change(request, organization_id, membership_id)
        return Response(status=204)
