import os

from django.core.exceptions import ImproperlyConfigured
from django.core.wsgi import get_wsgi_application

if (
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.production")
    != "config.production"
):
    raise ImproperlyConfigured("Gunicorn requires config.production")

application = get_wsgi_application()
