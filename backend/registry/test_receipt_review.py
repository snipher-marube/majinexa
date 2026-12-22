import json
from datetime import UTC, datetime, timedelta
from io import StringIO
from uuid import uuid4

import pytest
from accounts.models import Organization, User
from django.core.management import call_command
from django.core.management.base import CommandError

from .models import WriteReceipt

pytestmark = pytest.mark.django_db


def review(org_id, cutoff="2025-01-01T03:00:00+03:00"):
    output = StringIO()
    call_command("receipt_review", str(org_id), "--cutoff", cutoff, stdout=output)
    return json.loads(output.getvalue())


def test_receipt_counts_are_scoped_and_include_the_exact_cutoff():
    org, other = [Organization.objects.create(name=name) for name in ("A", "B")]
    actor = User.objects.create_user(username="private")
    cutoff = datetime(2025, 1, 1, tzinfo=UTC)
    assert review(org.pk) == {
        "cutoff": cutoff.isoformat(),
        "before": 0,
        "at_or_after": 0,
    }
    for owner, seconds in [(org, -1), (org, 0), (org, 1), (other, -1), (other, 1)]:
        receipt = WriteReceipt.objects.create(
            actor=actor,
            organization=owner,
            key=uuid4(),
            fingerprint="a" * 64,
            response={"findings": "private"},
        )
        WriteReceipt.objects.filter(pk=receipt.pk).update(
            created_at=cutoff + timedelta(seconds=seconds)
        )
    rows = WriteReceipt.objects.order_by("pk").values()
    original = list(rows)
    assert review(org.pk) == {
        "cutoff": cutoff.isoformat(),
        "before": 1,
        "at_or_after": 2,
    }
    assert list(rows.all()) == original


def test_receipt_review_requires_known_scope_and_offset():
    org = Organization.objects.create(name="A")
    with pytest.raises(CommandError, match="Unknown organization"):
        review(uuid4())
    with pytest.raises(CommandError, match="UTC offset"):
        review(org.pk, "2025-01-01T00:00:00")
    with pytest.raises(CommandError):
        review(org.pk, "invalid")
    with pytest.raises(CommandError, match="UTC range"):
        review(org.pk, "0001-01-01T00:00:00+03:00")
