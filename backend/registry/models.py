import uuid

from accounts.models import Organization, User
from django.contrib.gis.db import models


class Status(models.TextChoices):
    WORKING = "working"
    LIMITED = "limited"
    DOWN = "down"
    UNKNOWN = "unknown"


class Asset(models.Model):
    class Kind(models.TextChoices):
        BOREHOLE = "borehole"
        WELL = "well"
        SPRING = "spring"
        TAP = "tap"
        TANK = "tank"
        OTHER = "other"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)
    code = models.CharField(max_length=48)
    name = models.CharField(max_length=120)
    kind = models.CharField(max_length=20, choices=Kind.choices)
    status = models.CharField(max_length=20, choices=Status.choices)
    owner = models.CharField(max_length=120)
    operator = models.CharField(max_length=120)
    location = models.PointField(srid=4326)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "code"], name="asset_org_code"
            )
        ]


class StatusEvent(models.Model):
    asset = models.ForeignKey(Asset, on_delete=models.PROTECT)
    status = models.CharField(max_length=20, choices=Status.choices)
    actor = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)


class Boundary(models.Model):
    unit = models.OneToOneField(
        "accounts.AdministrativeUnit", primary_key=True, on_delete=models.PROTECT
    )
    geometry = models.MultiPolygonField(srid=4326)
    source = models.CharField(max_length=240)
    imported_by = models.ForeignKey(User, on_delete=models.PROTECT)
    imported_at = models.DateTimeField(auto_now_add=True)


class WriteReceipt(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)
    actor = models.ForeignKey(User, on_delete=models.PROTECT)
    key = models.UUIDField()
    fingerprint = models.CharField(max_length=64)
    response = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "actor", "key"], name="registry_operation_key"
            )
        ]


class ObservationEvidence(models.Model):
    flow_lpm = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True
    )
    pressure_kpa = models.DecimalField(
        max_digits=10, decimal_places=3, null=True, blank=True
    )
    evidence_ref = models.CharField(max_length=48, blank=True)

    class Meta:
        abstract = True


class Inspection(ObservationEvidence):
    class Condition(models.TextChoices):
        GOOD = "good"
        FAIR = "fair"
        POOR = "poor"
        CRITICAL = "critical"

    asset = models.ForeignKey(Asset, on_delete=models.PROTECT)
    inspector = models.ForeignKey(User, on_delete=models.PROTECT)
    observed_at = models.DateTimeField()
    condition = models.CharField(max_length=12, choices=Condition.choices)
    findings = models.CharField(max_length=1000)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["asset", "-observed_at", "-id"], name="inspection_history"
            )
        ]


class Incident(ObservationEvidence):
    class State(models.TextChoices):
        REPORTED = "reported"
        IN_PROGRESS = "in_progress"
        RESOLVED = "resolved"

    status = models.CharField(
        max_length=16, choices=State.choices, default=State.REPORTED
    )
    revision = models.PositiveIntegerField(default=0)

    class Category(models.TextChoices):
        MECHANICAL = "mechanical"
        ELECTRICAL = "electrical"
        LEAK = "leak"
        BLOCKAGE = "blockage"
        STRUCTURAL = "structural"
        OTHER = "other"

    asset = models.ForeignKey(Asset, on_delete=models.PROTECT)
    reporter = models.ForeignKey(User, on_delete=models.PROTECT)
    observed_at = models.DateTimeField()
    category = models.CharField(max_length=16, choices=Category.choices)
    findings = models.CharField(max_length=1000)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["asset", "-observed_at", "-id"], name="incident_history"
            )
        ]


class IncidentUpdate(models.Model):
    incident = models.ForeignKey(Incident, on_delete=models.PROTECT)
    actor = models.ForeignKey(User, on_delete=models.PROTECT)
    revision = models.PositiveIntegerField()
    status = models.CharField(max_length=16, choices=Incident.State.choices)
    note = models.CharField(max_length=1000)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["incident", "revision"], name="incident_revision"
            )
        ]


class WorkOrder(models.Model):
    class RepairState(models.TextChoices):
        REQUESTED = "requested"
        IN_PROGRESS = "in_progress"
        BLOCKED = "blocked"
        COMPLETED = "completed"

    repair_status = models.CharField(
        max_length=16, choices=RepairState.choices, default=RepairState.REQUESTED
    )
    repair_revision = models.PositiveIntegerField(default=0)

    assignee = models.ForeignKey(
        "accounts.Membership", null=True, blank=True, on_delete=models.SET_NULL
    )
    assignment_revision = models.PositiveIntegerField(default=0)

    class Priority(models.TextChoices):
        ROUTINE = "routine"
        URGENT = "urgent"

    asset = models.ForeignKey(Asset, on_delete=models.PROTECT)
    incident = models.ForeignKey(
        Incident, null=True, blank=True, on_delete=models.PROTECT
    )
    created_by = models.ForeignKey(User, on_delete=models.PROTECT)
    priority = models.CharField(max_length=12, choices=Priority.choices)
    instructions = models.CharField(max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["asset", "-id"], name="asset_work_orders")]


class Assignment(models.Model):
    order = models.ForeignKey(WorkOrder, on_delete=models.PROTECT)
    actor = models.ForeignKey(User, on_delete=models.PROTECT)
    recipient_id = models.UUIDField(null=True)
    membership_id = models.PositiveIntegerField(null=True)
    revision = models.PositiveIntegerField()
    reason = models.CharField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["order", "revision"], name="order_assignment_revision"
            )
        ]


class RepairUpdate(models.Model):
    order = models.ForeignKey(WorkOrder, on_delete=models.PROTECT)
    actor = models.ForeignKey(User, on_delete=models.PROTECT)
    assignment_revision = models.PositiveIntegerField()
    revision = models.PositiveIntegerField()
    status = models.CharField(max_length=16, choices=WorkOrder.RepairState.choices)
    note = models.CharField(max_length=1000)
    recorded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["order", "revision"], name="order_repair_revision"
            )
        ]


class Publication(models.Model):
    """One frozen, organization-wide status summary and its decision history."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)
    captured_at = models.DateTimeField(auto_now_add=True)
    counts = models.JSONField()
    prepared_by = models.CharField(max_length=150)
    terms = models.CharField(max_length=300)
    attribution = models.CharField(max_length=300)
    decision = models.CharField(max_length=150, blank=True)
    approved_by = models.CharField(max_length=150, blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    withdrawn_by = models.CharField(max_length=150, blank=True)
    withdrawn_at = models.DateTimeField(null=True, blank=True)
    withdrawal_reason = models.CharField(max_length=300, blank=True)

    def payload(self):
        return {
            "id": self.id,
            "captured_at": self.captured_at.replace(microsecond=0),
            "terms": self.terms,
            "attribution": self.attribution,
            "status_counts": {key: self.counts[key] for key in Status.values},
        }
