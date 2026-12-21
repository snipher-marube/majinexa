from accounts.members import Page
from accounts.models import Membership, Organization
from accounts.services import _lock_managed_org
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import never_cache
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, serializers
from rest_framework.exceptions import APIException

from .models import RepairUpdate, WorkOrder
from .receipts import KEY_HEADER, write_once


class RepairConflict(APIException):
    status_code = 409
    default_detail = "Review the latest work order before updating it."


class RepairInput(serializers.Serializer):
    expected_revision = serializers.IntegerField(min_value=0)
    expected_assignment_revision = serializers.IntegerField(min_value=0)
    status = serializers.ChoiceField(choices=["in_progress", "blocked", "completed"])
    note = serializers.CharField(max_length=1000)


class RepairData(serializers.ModelSerializer):
    class Meta:
        model = RepairUpdate
        fields: tuple[str, ...] = ("revision", "status", "note", "recorded_at")


class RepairHistoryData(RepairData):
    actor_id = serializers.UUIDField(required=False, help_text="Managers only.")
    assignment_revision = serializers.IntegerField(
        required=False, help_text="Managers only."
    )

    class Meta(RepairData.Meta):
        fields = (*RepairData.Meta.fields, "actor_id", "assignment_revision")

    def get_fields(self):
        fields = super().get_fields()
        view = self.context.get("view")
        if getattr(view, "swagger_fake_view", False):
            return fields
        if (
            not view
            or not Membership.objects.filter(
                organization_id=view.kwargs["organization_id"],
                user=view.request.user,
                user__is_active=True,
                role=Membership.Role.MANAGER,
            ).exists()
        ):
            fields.pop("actor_id")
            fields.pop("assignment_revision")
        return fields


@method_decorator(never_cache, name="dispatch")
@extend_schema_view(
    post=extend_schema(
        request=RepairInput,
        parameters=[KEY_HEADER],
        responses={201: RepairData, 409: dict},
    )
)
class Repairs(generics.ListCreateAPIView):
    serializer_class = RepairHistoryData
    pagination_class = Page

    def get_queryset(self):
        order = get_object_or_404(
            WorkOrder,
            pk=self.kwargs["order_id"],
            asset_id=self.kwargs["asset_id"],
            asset__organization__in=Organization.visible_to(self.request.user).filter(
                pk=self.kwargs["organization_id"]
            ),
        )
        return RepairUpdate.objects.filter(order=order).order_by("-revision")

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        org = _lock_managed_org(request.user, kwargs["organization_id"])
        order = get_object_or_404(
            WorkOrder.objects.select_for_update(),
            pk=kwargs["order_id"],
            asset_id=kwargs["asset_id"],
            asset__organization=org,
        )
        data = RepairInput(data=request.data)
        data.is_valid(raise_exception=True)
        values = data.validated_data

        def apply():
            if (
                order.repair_revision != values["expected_revision"]
                or order.assignment_revision != values["expected_assignment_revision"]
            ):
                raise RepairConflict
            target = values["status"]
            if (
                order.repair_status == WorkOrder.RepairState.COMPLETED
                and target != WorkOrder.RepairState.IN_PROGRESS
            ):
                raise serializers.ValidationError(
                    {"status": "Reopen completed work before another update."}
                )
            order.repair_status = target
            order.repair_revision += 1
            order.save(update_fields=["repair_status", "repair_revision"])
            update = RepairUpdate.objects.create(
                order=order,
                actor=request.user,
                assignment_revision=order.assignment_revision,
                revision=order.repair_revision,
                status=target,
                note=values["note"],
            )
            return RepairData(update).data

        return write_once(request, org, f"repair:{order.pk}", values, apply, 201)
