from secrets import token_urlsafe
from unittest.mock import patch

import pytest
from django.core.management import CommandError, call_command
from django.test import Client

from .models import AccountEvent, User

pytestmark = pytest.mark.django_db
PROMPT = "accounts.management.commands.recover_account.getpass"
SESSION = "/api/v1/session/"


def test_recovery_and_history(client):
    password = token_urlsafe()
    new = token_urlsafe()
    user = User.objects.create_user(username="test-user", password=password)
    peer = User.objects.create_user(username="peer")
    AccountEvent.objects.create(user=peer, action=AccountEvent.Action.SIGN_OUT)
    other = Client()
    other.force_login(user)
    assert (
        client.post(
            SESSION + "login/", {"username": user.username, "password": password}
        ).status_code
        == 200
    )
    with patch(PROMPT, return_value=new):
        call_command("recover_account", str(user.pk), verified=True)
    assert client.get(SESSION).status_code == 403
    assert other.get(SESSION).status_code == 403
    user.refresh_from_db()
    assert user.check_password(new) and not user.check_password(password)
    assert AccountEvent.objects.get(action="recovery").operator
    client.force_login(user)
    assert client.delete(SESSION).status_code == 204
    activity = SESSION + "activity/"
    assert client.get(activity).status_code == 403
    client.force_login(user)
    result = client.get(activity, {"user_id": str(peer.pk)})
    assert "no-store" in result.headers["Cache-Control"]
    rows = result.json()["results"]
    assert [row["action"] for row in rows] == ["sign_out", "recovery", "sign_in"]
    assert all(set(row) == {"action", "created_at"} for row in rows)


def test_recovery_validation_and_rollback():
    password = token_urlsafe()
    user = User.objects.create_user(username="member", password=password)
    args = ["recover_account", str(user.pk)]
    with pytest.raises(CommandError):
        call_command(*args)
    for values in [("one", "two"), ("123", "123"), (password, password)]:
        with patch(PROMPT, side_effect=values), pytest.raises(CommandError):
            call_command(*args, verified=True)
    with (
        patch(PROMPT, return_value=token_urlsafe()),
        patch.object(AccountEvent.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        call_command(*args, verified=True)
    user.refresh_from_db()
    assert user.check_password(password)
    assert not AccountEvent.objects.exists()


@pytest.mark.parametrize(
    "flags", [{"is_active": False}, {"is_staff": True}, {"is_superuser": True}]
)
def test_ineligible_accounts(flags):
    user = User.objects.create_user(
        username="excluded", password=token_urlsafe(), **flags
    )
    with patch(PROMPT) as prompt, pytest.raises(CommandError):
        call_command("recover_account", str(user.pk), verified=True)
    prompt.assert_not_called()
