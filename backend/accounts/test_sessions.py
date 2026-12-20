from unittest.mock import patch

import pytest
from django.core.cache import cache
from django.core.management import CommandError, call_command
from django.test import Client

from .models import Membership, MembershipEvent, Organization, User
from .services import grant_membership, revoke_membership

SESSION = "/api/v1/session/"
LOGIN = SESSION + "login/"
PASSWORD = "example-only-Harbour-78!"


@pytest.mark.django_db
def test_operator_and_session():
    cache.clear()
    with pytest.raises(CommandError):
        call_command("provision_manager", "Test", "lead")
    with patch(
        "accounts.management.commands.provision_manager.getpass", return_value=PASSWORD
    ):
        call_command("provision_manager", "Test", "lead", verified=True)
        with pytest.raises(CommandError):
            call_command("provision_manager", "Test", "other", verified=True)
    assert User.objects.count() == 1
    manager = User.objects.get()
    assert not manager.is_staff and not manager.is_superuser
    event = MembershipEvent.objects.get()
    assert event.operator and event.action == "provision"
    client = Client(enforce_csrf_checks=True)
    creds = {"username": "lead", "password": PASSWORD}
    assert client.post(LOGIN, creds).status_code == 403
    assert client.get(SESSION + "csrf/").status_code == 204
    token = client.cookies["csrftoken"].value
    assert (
        client.post(
            LOGIN, {**creds, "password": "wrong"}, HTTP_X_CSRFTOKEN=token
        ).status_code
        == 403
    )
    assert client.post(LOGIN, creds, HTTP_X_CSRFTOKEN=token).status_code == 200
    assert client.get(SESSION).json() == {"user_id": str(manager.pk)}
    assert client.delete(SESSION).status_code == 403
    assert client.delete(SESSION, HTTP_X_CSRFTOKEN=token).status_code == 403
    cookie = client.cookies["sessionid"].value
    assert (
        client.delete(
            SESSION, HTTP_X_CSRFTOKEN=client.cookies["csrftoken"].value
        ).status_code
        == 204
    )
    client.cookies["sessionid"] = cookie
    assert client.get(SESSION).status_code == 403


@pytest.mark.django_db
def test_history(client):
    org, foreign = [Organization.objects.create(name=n) for n in ("A", "B")]
    lead, peer = [User.objects.create_user(username=n) for n in ("lead", "peer")]
    Membership.objects.create(organization=org, user=lead, role="manager")
    grant_membership(lead, org.pk, peer, Membership.Role.VIEWER)

    def url(o):
        return f"/api/v1/organizations/{o.pk}/membership-events/"

    client.force_login(peer)
    assert client.get(url(org)).status_code == 404
    revoke_membership(lead, org.pk, peer)
    grant_membership(lead, org.pk, peer, Membership.Role.MANAGER)
    response = client.get(url(org))
    assert "no-store" in response.headers["Cache-Control"]
    assert [e["action"] for e in response.json()["results"]] == [
        "grant",
        "revoke",
        "grant",
    ]
    assert client.get(url(foreign)).status_code == 404
    revoke_membership(lead, org.pk, peer)
    assert client.get(url(org)).status_code == 404


@pytest.mark.django_db
def test_login_throttle(client):
    cache.clear()
    try:
        for _ in range(10):
            assert client.post(LOGIN, {}).status_code == 400
        assert (
            client.post(LOGIN, {}, HTTP_X_FORWARDED_FOR="192.0.2.1").status_code == 429
        )
    finally:
        cache.clear()
