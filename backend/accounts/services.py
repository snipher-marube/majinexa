from uuid import UUID

from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction

from .models import AdministrativeUnit, Membership, MembershipEvent, Organization, User


def _lock_managed_org(actor: User, organization_id: UUID) -> Organization:
    try:
        return (
            Organization.visible_to(actor)
            .select_for_update()
            .get(
                pk=organization_id,
                membership__user=actor,
                membership__role=Membership.Role.MANAGER,
            )
        )
    except Organization.DoesNotExist as exc:
        raise PermissionDenied from exc


@transaction.atomic
def grant_membership(
    actor: User, organization_id: UUID, recipient: User, role: Membership.Role
) -> Membership:
    org = _lock_managed_org(actor, organization_id)
    if not User.objects.filter(pk=recipient.pk, is_active=True).exists():
        raise ValidationError("Active account required.")
    membership = Membership(organization=org, user=recipient, role=role)
    membership.full_clean()
    membership.save()
    MembershipEvent.objects.create(
        organization=org, actor=actor, recipient=recipient, role=role
    )
    return membership


@transaction.atomic
def revoke_membership(actor: User, organization_id: UUID, recipient: User) -> None:
    org = _lock_managed_org(actor, organization_id)
    if actor.pk == recipient.pk:
        raise PermissionDenied
    membership = Membership.objects.get(organization=org, user=recipient)
    MembershipEvent.objects.create(
        organization=org,
        actor=actor,
        recipient=recipient,
        role=membership.role,
        action=MembershipEvent.Action.REVOKE,
    )
    membership.delete()


@transaction.atomic
def create_unit(
    actor: User,
    organization_id: UUID,
    *,
    code: str,
    name: str,
    level: str,
    parent_id: UUID | None = None,
) -> AdministrativeUnit:
    org = _lock_managed_org(actor, organization_id)
    if (
        parent_id is not None
        and not AdministrativeUnit.objects.filter(
            pk=parent_id, organization=org
        ).exists()
    ):
        raise ValidationError("Invalid parent.")
    unit = AdministrativeUnit(
        created_by=actor,
        organization=org,
        code=code,
        name=name,
        level=level,
        parent_id=parent_id,
    )
    unit.full_clean()
    unit.save()
    return unit


@transaction.atomic
def update_membership(
    actor: User,
    organization_id: UUID,
    membership_id: int,
    role: Membership.Role | None = None,
) -> Membership | None:
    """Replace the grant atomically, or revoke it when no role is supplied."""
    org = _lock_managed_org(actor, organization_id)
    current = Membership.objects.select_related("user").get(
        pk=membership_id, organization=org
    )
    if actor.pk == current.user_id:
        raise PermissionDenied
    if current.role == role:
        return current
    revoke_membership(actor, organization_id, current.user)
    if role is None:
        return None
    return grant_membership(actor, organization_id, current.user, role)
