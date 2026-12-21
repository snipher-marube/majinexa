from accounts.members import Page, managed_org
from accounts.models import Membership
from accounts.services import _lock_managed_org
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, serializers
from rest_framework.exceptions import APIException

from .models import Assignment, WorkOrder
from .receipts import KEY_HEADER, write_once


class AssignmentConflict(APIException):
    status_code = 409
    default_detail = "Review the latest assignment before changing it."


class AssignmentInput(serializers.Serializer):
    expected_revision = serializers.IntegerField(min_value=0)
    membership_id = serializers.IntegerField(
        min_value=1, max_value=2147483647, allow_null=True
    )
    reason = serializers.CharField(max_length=500)


class AssignmentData(serializers.ModelSerializer):
    actor_id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Assignment
        fields = (
            "revision",
            "actor_id",
            "recipient_id",
            "membership_id",
            "reason",
            "created_at",
        )


@method_decorator(never_cache, name="dispatch")
@extend_schema_view(
    post=extend_schema(
        request=AssignmentInput,
        parameters=[KEY_HEADER],
        responses={201: AssignmentData, 409: dict},
    )
)
class Assignments(generics.ListCreateAPIView):
    serializer_class = AssignmentData
    pagination_class = Page

    def get_queryset(self):
        org = managed_org(self.request.user, self.kwargs["organization_id"])
        order = get_object_or_404(
            WorkOrder,
            pk=self.kwargs["order_id"],
            asset_id=self.kwargs["asset_id"],
            asset__organization=org,
        )
        return Assignment.objects.filter(order=order).order_by("-revision")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        org = _lock_managed_org(request.user, kwargs["organization_id"])
        order = get_object_or_404(
            WorkOrder.objects.select_for_update(),
            pk=kwargs["order_id"],
            asset_id=kwargs["asset_id"],
            asset__organization=org,
        )
        data = AssignmentInput(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data

        def apply():
            if order.assignment_revision != values["expected_revision"]:
                raise AssignmentConflict
            target = values["membership_id"]
            if target == order.assignee_id:
                raise serializers.ValidationError("Choose a different assignment.")
            member = None
            if target is not None:
                member = get_object_or_404(
                    Membership.objects.select_for_update(),
                    organization=org,
                    pk=target,
                    user__is_active=True,
                )
            order.assignee = member
            order.assignment_revision += 1
            order.save(update_fields=["assignee", "assignment_revision"])
            entry = Assignment.objects.create(
                order=order,
                actor=request.user,
                revision=order.assignment_revision,
                membership_id=target,
                recipient_id=member.user_id if member else None,
                reason=values["reason"],
            )
            return AssignmentData(entry).data

        return write_once(request, org, f"assign:{order.pk}", values, apply, 201)
