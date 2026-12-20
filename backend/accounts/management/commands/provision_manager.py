import os
import pwd
from getpass import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import Membership, MembershipEvent, Organization, User


class Command(BaseCommand):
    help = "Provision a new organization and verified first manager from a trusted terminal."

    def add_arguments(self, parser):
        parser.add_argument("organization")
        parser.add_argument("username")
        parser.add_argument(
            "--verified",
            action="store_true",
            help="Confirm institutional authority and identity checks.",
        )

    def handle(self, *args, **options):
        if not options["verified"]:
            raise CommandError("Verify identity and authority before using --verified.")
        org = Organization(name=options["organization"].strip())
        user = User(username=options["username"].strip())
        password = getpass("New manager password: ")
        if password != getpass("Repeat password: "):
            raise CommandError("Passwords differ.")
        try:
            org.full_clean()
            user.set_password(password)
            user.full_clean()
            validate_password(password, user)
        except ValidationError as exc:
            raise CommandError(" ".join(exc.messages)) from exc
        with transaction.atomic():
            if Organization.objects.filter(name__iexact=org.name).exists():
                raise CommandError("Organization already exists.")
            org.save()
            user.save()
            Membership.objects.create(
                organization=org, user=user, role=Membership.Role.MANAGER
            )
            MembershipEvent.objects.create(
                organization=org,
                actor=None,
                operator=pwd.getpwuid(os.getuid()).pw_name,
                recipient=user,
                role=Membership.Role.MANAGER,
                action=MembershipEvent.Action.PROVISION,
            )
        self.stdout.write(f"Provisioned organization {org.pk}")
