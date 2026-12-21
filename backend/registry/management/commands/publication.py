import json
import os
import pwd
from datetime import datetime
from uuid import UUID

from accounts.models import Organization
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone

from registry.models import Asset, Publication, Status


class Command(BaseCommand):
    help = "Prepare, approve or withdraw a frozen organization status summary."

    def add_arguments(self, parser):
        parser.add_argument("organization", type=UUID)
        actions = parser.add_subparsers(dest="action", required=True)
        prepare = actions.add_parser("prepare")
        prepare.add_argument("--terms", required=True)
        prepare.add_argument("--attribution", required=True)
        approve = actions.add_parser("approve")
        approve.add_argument("snapshot", type=UUID)
        approve.add_argument("--decision", required=True)
        approve.add_argument("--expires", type=datetime.fromisoformat, required=True)
        withdraw = actions.add_parser("withdraw")
        withdraw.add_argument("snapshot", type=UUID)
        withdraw.add_argument("--reason", required=True)

    @transaction.atomic
    def handle(self, *args, **options):
        org = (
            Organization.objects.select_for_update()
            .filter(pk=options["organization"])
            .first()
        )
        if not org:
            raise CommandError("Unknown organization.")
        operator = pwd.getpwuid(os.getuid()).pw_name
        records = Publication.objects.filter(organization=org)
        action = options["action"]
        record: Publication | None
        if action == "prepare":
            counts = Asset.objects.filter(organization=org).aggregate(
                **{key: Count("pk", filter=Q(status=key)) for key in Status.values}
            )
            record = Publication(
                organization=org,
                counts=counts,
                prepared_by=operator,
                terms=options["terms"].strip(),
                attribution=options["attribution"].strip(),
            )
        else:
            record = records.filter(pk=options["snapshot"], withdrawn_at=None).first()
            if not record:
                raise CommandError("Unknown or withdrawn snapshot.")
            now = timezone.now()
            if action == "approve":
                expiry = options["expires"]
                if (
                    timezone.is_naive(expiry)
                    or expiry <= now
                    or not options["decision"].strip()
                ):
                    raise CommandError(
                        "Supply a decision reference and future expiry with timezone."
                    )
                if (
                    record.approved_at
                    or records.filter(withdrawn_at=None, expires_at__gt=now).exists()
                ):
                    raise CommandError(
                        "Use a fresh snapshot and withdraw any active release first."
                    )
                record.approved_at = now
                record.approved_by = operator
                record.expires_at = expiry
                record.decision = options["decision"].strip()
            else:
                if not options["reason"].strip():
                    raise CommandError("Supply a withdrawal reason.")
                record.withdrawn_at = now
                record.withdrawn_by = operator
                record.withdrawal_reason = options["reason"].strip()
        try:
            record.full_clean()
        except ValidationError as exc:
            raise CommandError(" ".join(exc.messages)) from exc
        record.save()
        self.stdout.write(json.dumps(record.payload(), cls=DjangoJSONEncoder))
