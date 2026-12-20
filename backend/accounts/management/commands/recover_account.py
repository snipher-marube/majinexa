import os
import pwd
from getpass import getpass
from uuid import UUID

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import AccountEvent, User


class Command(BaseCommand):
    help = "Reset a verified active institutional account from a trusted operator terminal."

    def add_arguments(self, parser):
        parser.add_argument("user_id", type=UUID)
        parser.add_argument(
            "--verified",
            action="store_true",
            help="Confirm identity and recovery authority have been independently verified.",
        )

    def handle(self, *args, **options):
        if not options["verified"]:
            raise CommandError(
                "Verify identity and recovery authority before using --verified."
            )
        eligible = User.objects.filter(
            pk=options["user_id"], is_active=True, is_staff=False, is_superuser=False
        )
        user = eligible.first()
        if not user or not user.has_usable_password():
            raise CommandError("Account is not eligible for local recovery.")
        password = getpass("New account password: ")
        if password != getpass("Repeat password: "):
            raise CommandError("Passwords differ.")
        with transaction.atomic():
            locked = eligible.select_for_update().first()
            if not locked or locked.password != user.password:
                raise CommandError("Account changed. Repeat verification.")
            if locked.check_password(password):
                raise CommandError("Choose a different password.")
            try:
                validate_password(password, locked)
            except ValidationError as exc:
                raise CommandError(" ".join(exc.messages)) from exc
            locked.set_password(password)
            locked.save(update_fields=["password"])
            AccountEvent.objects.create(
                user=locked,
                action=AccountEvent.Action.RECOVERY,
                operator=pwd.getpwuid(os.getuid()).pw_name,
            )
        self.stdout.write("Password updated. Prior sessions must sign in again.")
