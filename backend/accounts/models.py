import uuid

from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)


class Organization(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)

    @classmethod
    def visible_to(cls, user: User):
        if not user.is_active:
            return cls.objects.none()
        return cls.objects.filter(
            membership__user=user, membership__user__is_active=True
        )


class Membership(models.Model):
    class Role(models.TextChoices):
        VIEWER = "viewer"
        MANAGER = "manager"

    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    role = models.CharField(max_length=20, choices=Role.choices)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "user"], name="unique_membership"
            ),
            models.CheckConstraint(
                condition=models.Q(role__in=["viewer", "manager"]), name="known_role"
            ),
        ]


class MembershipEvent(models.Model):
    class Action(models.TextChoices):
        GRANT = "grant"
        REVOKE = "revoke"
        PROVISION = "provision"

    action = models.CharField(
        max_length=12, choices=Action.choices, default=Action.GRANT
    )
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)
    operator = models.CharField(max_length=150, blank=True)
    actor = models.ForeignKey(
        User, null=True, on_delete=models.PROTECT, related_name="+"
    )
    recipient = models.ForeignKey(User, on_delete=models.PROTECT, related_name="+")
    role = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)


class AdministrativeUnit(models.Model):
    created_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT)
    code = models.CharField(max_length=64)
    name = models.CharField(max_length=150)
    level = models.CharField(max_length=80)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "code"], name="unit_code_per_org"
            )
        ]

    @classmethod
    def visible_to(cls, user: User):
        return cls.objects.filter(organization__in=Organization.visible_to(user))


class AccountEvent(models.Model):
    class Action(models.TextChoices):
        SIGN_IN = "sign_in"
        SIGN_OUT = "sign_out"
        RECOVERY = "recovery"

    user = models.ForeignKey(User, on_delete=models.PROTECT)
    action = models.CharField(max_length=12, choices=Action.choices)
    operator = models.CharField(max_length=150, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["user", "-created_at", "-id"], name="account_history_idx"
            )
        ]
