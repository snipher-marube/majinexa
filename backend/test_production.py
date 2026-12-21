import secrets
import subprocess
import sys
from pathlib import Path

import pytest


def boot(code="", **overrides):
    return subprocess.run(
        [sys.executable, "-c", "from config.wsgi import application\n" + code],
        cwd=Path(__file__).parent,
        env={
            "DJANGO_SECRET_KEY": secrets.token_hex(48),
            "DJANGO_PUBLIC_HOST": "water.example.org",
            "POSTGRES_PASSWORD": secrets.token_hex(24),
            "DB_USER": "majinexa_runtime",
            "DB_HOST": "db.example.org",
            **overrides,
        },
        capture_output=True,
        text=True,
    )


@pytest.mark.parametrize(
    "key,value",
    [
        ("DJANGO_SETTINGS_MODULE", "config.settings"),
        ("DJANGO_PUBLIC_HOST", "*"),
        ("DJANGO_SECRET_KEY", "weak"),
        ("DB_HOST", ""),
        ("DB_USER", "majinexa"),
        ("DB_USER", "postgres"),
    ],
)
def test_invalid_deployment(key, value):
    result = boot(**{key: value})
    assert result.returncode and "ImproperlyConfigured" in result.stderr


def test_https_boundary():
    result = boot("""
from django.conf import settings
from django.test import Client
assert settings.DATABASES['default']['OPTIONS']['sslmode'] == 'verify-full'
client = Client(HTTP_HOST='water.example.org')
path = '/api/v1/session/csrf/'
assert client.get(path, HTTP_X_FORWARDED_PROTO='https').status_code == 301
assert client.get(path, secure=True, HTTP_HOST='other.example.org').status_code == 400
response = client.get(path, secure=True)
assert response.status_code == 204
assert response.headers['Strict-Transport-Security'] == 'max-age=300'
assert response.cookies['csrftoken']['secure'] and settings.SESSION_COOKIE_SECURE
""")
    assert result.returncode == 0, result.stderr
