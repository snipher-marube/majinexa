import os
from pathlib import Path

from decouple import Config, RepositoryEmpty, RepositoryEnv  # type: ignore[import-untyped]
from django.core.exceptions import ImproperlyConfigured

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"
config = Config(
    RepositoryEnv(str(ENV_FILE))
    if os.environ.get("DJANGO_SETTINGS_MODULE") != "config.production"
    and ENV_FILE.is_file()
    else RepositoryEmpty()
)


def required_env(name: str) -> str:
    value = config(name, default=None)
    if not value:
        raise ImproperlyConfigured(
            f"Set {name} in the environment or repository root .env. See docs/development/setup.md."
        )
    return value


SECRET_KEY = required_env("DJANGO_SECRET_KEY")
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]
ROOT_URLCONF = "config.urls"
INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.sessions",
    "django.contrib.staticfiles",
    "django.contrib.contenttypes",
    "django.contrib.gis",
    "rest_framework",
    "drf_spectacular",
    "drf_spectacular_sidecar",
    "accounts",
    "registry",
]
AUTH_USER_MODEL = "accounts.User"
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
DATABASES = {
    "default": {
        "ENGINE": "django.contrib.gis.db.backends.postgis",
        "NAME": "majinexa",
        "USER": "majinexa",
        "PASSWORD": required_env("POSTGRES_PASSWORD"),
        "HOST": config("DB_HOST", default="127.0.0.1"),
        "PORT": config("DB_PORT", default="5432"),
        "OPTIONS": {"connect_timeout": 3},
    }
}
REST_FRAMEWORK = {
    "NUM_PROXIES": 0,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication"
    ],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
}
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [Path(__file__).parent / "templates"],
        "APP_DIRS": True,
    }
]
STATIC_URL = "/api/static/"
SPECTACULAR_SETTINGS = {
    "SERVE_PERMISSIONS": ["rest_framework.permissions.IsAuthenticated"],
    "SWAGGER_UI_DIST": "SIDECAR",
    "SWAGGER_UI_FAVICON_HREF": "SIDECAR",
    "REDOC_DIST": "SIDECAR",
    "SWAGGER_UI_SETTINGS": {
        "deepLinking": True,
        "filter": True,
        "validatorUrl": None,
        "persistAuthorization": False,
    },
    "REDOC_UI_SETTINGS": {"disableGoogleFont": True},
    "TITLE": "MajiNexa",
    "VERSION": "1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SCHEMA_PATH_PREFIX": "/api/v1",
    "ENUM_NAME_OVERRIDES": {
        "RepairStatus": "registry.models.WorkOrder.RepairState",
        "RepairTarget": ["in_progress", "blocked", "completed"],
        "AssetStatus": "registry.models.Status",
        "IncidentStatus": "registry.models.Incident.State",
        "IncidentTarget": ["in_progress", "resolved"],
    },
}
LANGUAGES = [("en", "English"), ("sw", "Kiswahili")]
TIME_ZONE = "UTC"
DEFAULT_AUTO_FIELD = "django.db.models.AutoField"
SESSION_COOKIE_AGE = 28800
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation." + validator}
    for validator in (
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    )
]
