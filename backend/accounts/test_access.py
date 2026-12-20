from unittest.mock import patch

import pytest
from django.core.exceptions import PermissionDenied, ValidationError

from .models import Membership, MembershipEvent, Organization, User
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
        patch.object(MembershipEvent.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        grant_membership(manager, a.pk, new, Membership.Role.VIEWER)
    manager.is_active = False
    manager.save()
    assert not Organization.visible_to(manager).exists()
    with pytest.raises(PermissionDenied):
        grant_membership(manager, a.pk, new, Membership.Role.VIEWER)
    assert not Membership.objects.filter(user=new).exists()
    assert MembershipEvent.objects.count() == 1


@pytest.mark.django_db
def test_unit_and_revocation_boundaries():
    from .models import AdministrativeUnit
    from .services import create_unit, revoke_membership

    a, b = [Organization.objects.create(name=name) for name in ("A", "B")]
    manager, viewer = [
        User.objects.create_user(username=name) for name in ("manager", "viewer")
    ]
    for org in (a, b):
        Membership.objects.create(
            organization=org, user=manager, role=Membership.Role.MANAGER
        )
    grant_membership(manager, a.pk, viewer, Membership.Role.VIEWER)
    root = create_unit(manager, a.pk, code="01", name="Demo", level="County")
    child = create_unit(
        manager, a.pk, code="02", name="North", level="Ward", parent_id=root.pk
    )
    create_unit(manager, b.pk, code="01", name="Foreign", level="Region")
    assert set(AdministrativeUnit.visible_to(viewer)) == {root, child}
    with pytest.raises(ValidationError):
        create_unit(
            manager, b.pk, code="02", name="Invalid", level="Ward", parent_id=root.pk
        )
    with pytest.raises(PermissionDenied):
        create_unit(viewer, a.pk, code="03", name="Denied", level="Ward")
    with pytest.raises(PermissionDenied):
        revoke_membership(manager, a.pk, manager)
    with (
        patch.object(MembershipEvent.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        revoke_membership(manager, a.pk, viewer)
    assert Organization.visible_to(viewer).exists()
    revoke_membership(manager, a.pk, viewer)
    assert not AdministrativeUnit.visible_to(viewer).exists()
    assert list(
        MembershipEvent.objects.order_by("pk").values_list("action", flat=True)
    ) == ["grant", "revoke"]
    User.objects.filter(pk=manager.pk).update(is_active=False)
    assert not Organization.visible_to(manager).exists()


@pytest.mark.django_db
def test_api_sessions(client):
    from .services import revoke_membership

    a, b = [Organization.objects.create(name=name) for name in ("A", "B")]
    manager, viewer = [
        User.objects.create_user(username=name) for name in ("manager", "viewer")
    ]
    Membership.objects.create(
        organization=a, user=manager, role=Membership.Role.MANAGER
    )
    grant_membership(manager, a.pk, viewer, Membership.Role.VIEWER)
    url = "/api/v1/organizations/"
    units = f"{url}{a.pk}/units/"
    data = {"code": "01", "name": "Demo", "level": "District"}
    assert client.get(url).status_code == 403
    client.force_login(manager)
    assert client.post(units, data).status_code == 201
    assert client.post(units, data).status_code == 400
    client.force_login(viewer)
    assert client.get(url).json()["results"] == [
        {"id": str(a.pk), "name": "A", "role": "viewer"}
    ]
    assert client.get(units).json()["count"] == 1
    assert client.get(f"{url}{b.pk}/units/").status_code == 404
    assert client.post(units, data).status_code == 403
    revoke_membership(manager, a.pk, viewer)
    assert client.get(units).status_code == 404


@pytest.mark.django_db
def test_session_csrf():
    from django.test import Client

    from .models import AdministrativeUnit

    client = Client(enforce_csrf_checks=True)
    manager = User.objects.create_user(username="manager")
    org = Organization.objects.create(name="Test")
    Membership.objects.create(
        organization=org, user=manager, role=Membership.Role.MANAGER
    )
    client.force_login(manager)
    url = "/api/v1/organizations/"
    response = client.get(url)
    assert "no-store" in response.headers["Cache-Control"]
    units = f"{url}{org.pk}/units/"
    data = {"code": "01", "name": "Demo", "level": "District"}
    assert client.post(units, data).status_code == 403
    token = client.cookies["csrftoken"].value
    assert client.post(units, data, HTTP_X_CSRFTOKEN=token).status_code == 201
    assert AdministrativeUnit.objects.get().created_by == manager
