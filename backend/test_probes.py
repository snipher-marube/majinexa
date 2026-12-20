from unittest.mock import patch

import pytest
from django.db import OperationalError


def test_live(client):
    assert client.get("/api/v1/health/").json() == {"status": "ok"}
    assert client.post("/api/v1/health/").status_code == 405


@pytest.mark.django_db
def test_ready(client):
    assert client.get("/api/v1/ready/").json() == {"status": "ready"}


def test_down(client):
    with patch(
        "config.urls.connection.cursor", side_effect=OperationalError("private")
    ):
        result = client.get("/api/v1/ready/")
    assert result.status_code == 503
    assert result.json() == {"status": "unavailable"}
