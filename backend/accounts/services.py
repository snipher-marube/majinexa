from uuid import UUID

from django.core.exceptions import PermissionDenied
from django.db import transaction

from .models import Membership, MembershipGrant, User


@transaction.atomic
def grant_membership(
    actor: User, organization_id: UUID, recipient: User, role: Membership.Role
) -> Membership:
    if (
        not Membership.objects.select_for_update()
        .filter(
            user=actor,
            user__is_active=True,
            organization_id=organization_id,
            role=Membership.Role.MANAGER,
        )
        .exists()
    ):
        raise PermissionDenied
    membership = Membership(organization_id=organization_id, user=recipient, role=role)
    membership.full_clean()
    membership.save()
    MembershipGrant.objects.create(
        organization_id=organization_id, actor=actor, recipient=recipient, role=role
    )
    return membership
