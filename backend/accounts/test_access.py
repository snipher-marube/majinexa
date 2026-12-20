from unittest.mock import patch

import pytest
from django.core.exceptions import PermissionDenied, ValidationError

from .models import Membership, MembershipGrant, Organization, User
from .services import grant_membership


@pytest.mark.django_db
def test_boundaries():
    a, b = [Organization.objects.create(name=name) for name in ("A", "B")]
    manager, viewer, new = [
        User.objects.create_user(username=name) for name in ("manager", "viewer", "new")
    ]
    Membership.objects.create(
        user=manager, organization=a, role=Membership.Role.MANAGER
    )
    grant_membership(manager, a.pk, viewer, Membership.Role.VIEWER)
    assert list(Organization.visible_to(viewer)) == [a]
    for actor, target in [(manager, b), (viewer, a)]:
        with pytest.raises(PermissionDenied):
            grant_membership(actor, target.pk, new, Membership.Role.MANAGER)
    with pytest.raises(ValidationError):
        grant_membership(manager, a.pk, viewer, Membership.Role.MANAGER)
    with (
        patch.object(MembershipGrant.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        grant_membership(manager, a.pk, new, Membership.Role.VIEWER)
    manager.is_active = False
    manager.save()
    assert not Organization.visible_to(manager).exists()
    with pytest.raises(PermissionDenied):
        grant_membership(manager, a.pk, new, Membership.Role.VIEWER)
    assert not Membership.objects.filter(user=new).exists()
    assert MembershipGrant.objects.count() == 1
