"""Same-origin HTTPS deployment behind the private Nginx socket."""

from copy import deepcopy

from django.core.exceptions import ImproperlyConfigured, ValidationError
from django.core.validators import DomainNameValidator

from . import settings as base
from .settings import *  # noqa: F403

host = base.required_env("DJANGO_PUBLIC_HOST")
try:
    DomainNameValidator(accept_idna=False)(host)
except ValidationError as exc:
    raise ImproperlyConfigured("DJANGO_PUBLIC_HOST must be one DNS name") from exc
ALLOWED_HOSTS = [host.lower()]
if (
    len(base.SECRET_KEY) < 50
    or len(set(base.SECRET_KEY)) < 5
    or base.SECRET_KEY.startswith("django-insecure-")
):
    raise ImproperlyConfigured("Generate a fresh production DJANGO_SECRET_KEY")

SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 300

DATABASES = deepcopy(base.DATABASES)
db = DATABASES["default"]
db["USER"] = base.required_env("DB_USER")
if db["USER"] in {"postgres", "majinexa"}:
    raise ImproperlyConfigured("DB_USER must be a dedicated runtime role")
db["HOST"] = base.required_env("DB_HOST")
if not db["HOST"].startswith("/"):
    db["OPTIONS"]["sslmode"] = "verify-full"

# Nginx overwrites X-Forwarded-For with the single connecting address.
REST_FRAMEWORK = {**base.REST_FRAMEWORK, "NUM_PROXIES": 1}
# Host-only trial. Expanding HSTS requires domain owner approval.
SILENCED_SYSTEM_CHECKS = ["security.W005", "security.W021"]
