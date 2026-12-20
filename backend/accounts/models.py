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
        return cls.objects.filter(membership__user=user)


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


class MembershipGrant(models.Model):
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT)
    actor = models.ForeignKey(User, on_delete=models.PROTECT, related_name="+")
    recipient = models.ForeignKey(User, on_delete=models.PROTECT, related_name="+")
    role = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True)
