from unittest.mock import patch

import pytest
from django.test import Client

from .models import Membership, MembershipEvent, Organization, User

pytestmark = pytest.mark.django_db


@pytest.fixture
def team():
    org, other = [Organization.objects.create(name=n) for n in ("One", "Two")]
    manager, peer = [User.objects.create_user(username=n) for n in ("lead", "peer")]
    own = Membership.objects.create(organization=org, user=manager, role="manager")
    foreign = Membership.objects.create(organization=other, user=peer, role="manager")
    return manager, peer, own, foreign


def roster(member):
    return f"/api/v1/organizations/{member.organization_id}/memberships/"


def test_lifecycle(team):
    manager, peer, own, foreign = team
    client = Client(enforce_csrf_checks=True)
    url = roster(own)
    assert client.get(url).status_code == 403
    client.force_login(manager)
    data = {"user_id": str(peer.pk), "role": "viewer"}
    assert client.post(url, data).status_code == 403
    client.get("/api/v1/session/csrf/")
    client.defaults["HTTP_X_CSRFTOKEN"] = client.cookies["csrftoken"].value
    assert client.post(url, {**data, "role": "admin"}).status_code == 400
    result = client.post(url, data)
    assert result.status_code == 201
    assert client.post(url, data).status_code == 400
    assert client.get(url).json()["count"] == 2
    detail = url + str(result.json()["id"]) + "/"
    assert client.delete(url + str(own.pk) + "/").status_code == 403
    assert (
        client.patch(
            url + str(own.pk) + "/", {"role": "viewer"}, content_type="application/json"
        ).status_code
        == 403
    )
    with (
        patch("accounts.services.grant_membership", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        client.patch(detail, {"role": "manager"}, content_type="application/json")
    assert MembershipEvent.objects.count() == 1
    updated = client.patch(
        detail, {"role": "manager"}, content_type="application/json"
    ).json()
    assert updated["role"] == "manager"
    assert client.delete(detail).status_code == 404
    assert client.delete(url + str(updated["id"]) + "/").status_code == 204
    assert list(
        MembershipEvent.objects.order_by("pk").values_list("action", flat=True)
    ) == ["grant", "revoke", "grant", "revoke"]
    assert Membership.objects.filter(pk=foreign.pk).exists()


def test_isolation(client, team):
    manager, peer, own, foreign = team
    client.force_login(manager)
    url = roster(own)
    assert client.get(roster(foreign)).status_code == 404
    assert client.delete(url + str(foreign.pk) + "/").status_code == 404
    assert (
        client.patch(
            url + str(foreign.pk) + "/",
            {"role": "viewer"},
            content_type="application/json",
        ).status_code
        == 404
    )
    Membership.objects.create(organization=own.organization, user=peer, role="viewer")
    client.force_login(peer)
    assert client.get(url).status_code == 404
    assert (
        client.post(url, {"user_id": str(manager.pk), "role": "manager"}).status_code
        == 404
    )
    assert client.delete(url + str(own.pk) + "/").status_code == 404
    assert not MembershipEvent.objects.exists()
