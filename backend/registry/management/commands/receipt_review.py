import json
from datetime import UTC, datetime
from uuid import UUID

from accounts.models import Organization
from django.core.management.base import BaseCommand, CommandError
from django.db.models import Count, Q
from django.utils import timezone

from registry.models import WriteReceipt


class Command(BaseCommand):
    help = (
        "Count one organization's write receipts around a cutoff without changing them."
    )

    def add_arguments(self, parser):
        parser.add_argument("organization", type=UUID)
        parser.add_argument(
            "--cutoff",
            required=True,
            type=datetime.fromisoformat,
            help="ISO 8601 timestamp with UTC offset. The later group includes the cutoff.",
        )

    def handle(self, *args, **options):
        cutoff = options["cutoff"]
        if timezone.is_naive(cutoff):
            raise CommandError("Specify a cutoff with a UTC offset.")
        try:
            cutoff = cutoff.astimezone(UTC)
        except OverflowError as exc:
            raise CommandError("Cutoff outside the supported UTC range.") from exc
        organization = options["organization"]
        if not Organization.objects.filter(pk=organization).exists():
            raise CommandError("Unknown organization.")
        counts = WriteReceipt.objects.filter(organization_id=organization).aggregate(
            before=Count("pk", filter=Q(created_at__lt=cutoff)),
            at_or_after=Count("pk", filter=Q(created_at__gte=cutoff)),
        )
        return json.dumps({"cutoff": cutoff.isoformat(), **counts})
