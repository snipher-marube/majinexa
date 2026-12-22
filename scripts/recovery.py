"""Disposable Linux-only restore exercise. Never accepts a database or archive path."""

import hashlib
import json
import os
import secrets
import subprocess
import sys
import time
from contextlib import contextmanager
from dataclasses import dataclass, field
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
ASSET = dict(
    name="Rehearsal pump",
    kind="borehole",
    status="limited",
    owner="Example",
    operator="Training",
    longitude=36.81,
    latitude=-1.29,
)
REGISTRATION_KEY = str(uuid4())
AFTER_DUMP_KEY = str(uuid4())
PASSWORD = secrets.token_urlsafe(24)


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def docker(*args, data=None):
    return subprocess.run(
        ["docker", *args],
        input=data,
        check=True,
        stdout=subprocess.PIPE,
        cwd=ROOT,
        timeout=180,
    ).stdout


def image(major):
    files = ["-f", "compose.yaml"]
    if major == 18:
        files += ["-f", "compose.postgis36.yaml"]
    ref = docker("compose", *files, "config", "--images", "db").decode().strip()
    require(
        ref.startswith(f"postgis/postgis:{major}-") and "@sha256:" in ref,
        "Review image pin and volume path before running this rehearsal",
    )
    return ref


@contextmanager
def cluster(ref, major):
    from django.db import connection

    mount = "/var/lib/postgresql" if major == 18 else "/var/lib/postgresql/data"
    with TemporaryDirectory(dir="/tmp") as private:
        # Only the inner directory is shared with the container's postgres UID.
        socket = Path(private) / "socket"
        socket.mkdir()
        socket.chmod(0o777)
        cid = (
            docker(
                "run",
                "--rm",
                "-d",
                "--network",
                "none",
                "--tmpfs",
                mount,
                "--mount",
                f"type=bind,src={socket},dst=/exercise",
                "-e",
                "POSTGRES_PASSWORD",
                "-e",
                "POSTGRES_USER=majinexa",
                "-e",
                "POSTGRES_DB=postgres",
                ref,
                "postgres",
                "-c",
                "unix_socket_directories=/var/run/postgresql,/exercise",
            )
            .decode()
            .strip()
        )

        def pg(*args, data=None):
            return docker("exec", "-i", cid, *args, data=data)

        try:
            for _ in range(90):
                try:
                    pg(
                        "pg_isready",
                        "-h",
                        "127.0.0.1",
                        "-U",
                        "majinexa",
                        "-d",
                        "postgres",
                    )
                    break
                except subprocess.CalledProcessError:
                    time.sleep(1)
            else:
                raise RuntimeError("Disposable PostgreSQL did not become ready")
            pg("createdb", "-U", "majinexa", "-T", "template0", "majinexa")
            connection.close()
            connection.settings_dict["HOST"] = str(socket)
            require((socket / ".s.PGSQL.5432").is_socket(), "Missing isolated socket")
            yield pg
        finally:
            connection.close()
            docker("stop", "-t", "5", cid)


def draft_access(client, base, owner):
    response = client.get(base + "draft-key/")
    require(
        response.status_code == 200
        and response.json()["user_id"] == str(owner)
        and "no-store" in response.headers["Cache-Control"],
        "Draft key access mismatch",
    )
    return response.json()["key"]


@dataclass(repr=False)
class DraftSession:
    base: str
    owner: str
    key: str
    writes: list = field(default_factory=list)

    def submit(self, client, endpoint, payload, operation):
        headers = {"X-Draft-Owner": self.owner, "Idempotency-Key": operation}
        response = client.post(endpoint, payload, headers=headers)
        require(response.status_code == 201, "Draft creation failed")
        self.writes.append((endpoint, payload, headers, response.json()))
        return response.json()


def seed():
    from accounts.models import Membership, Organization, User
    from accounts.services import grant_membership
    from django.core.management import call_command
    from django.test import Client

    # Keep the original device requests and replies outside the database archive.
    drafts = {}
    viewer = User.objects.create_user(username="reader")
    for code in ("NORTH", "SOUTH"):
        org = Organization.objects.create(name=code)
        lead = User.objects.create_user(username=code, password=PASSWORD)
        Membership.objects.create(organization=org, user=lead, role="manager")
        client = Client(HTTP_HOST="localhost")
        require(
            client.post(
                "/api/v1/session/login/", dict(username=code, password=PASSWORD)
            ).status_code
            == 200,
            "Manager sign-in failed",
        )
        base = f"/api/v1/organizations/{org.pk}/assets/"
        device = DraftSession(base, str(lead.pk), draft_access(client, base, lead.pk))
        drafts[code] = device
        asset = device.submit(client, base, dict(ASSET, code=code), REGISTRATION_KEY)
        if code == "SOUTH":
            continue
        grant = grant_membership(lead, org.pk, viewer, Membership.Role.VIEWER)
        call_command(
            "publication",
            str(org.pk),
            "prepare",
            "--terms",
            "Synthetic only",
            "--attribution",
            "Training",
            stdout=StringIO(),
        )
        area = (ROOT / "docs/examples/sample-boundary.geojson").read_bytes()
        require(
            client.post(
                base + "boundaries/", area, content_type="application/geo+json"
            ).status_code
            == 201,
            "Boundary import failed",
        )
        path = base + asset["id"] + "/"
        device.submit(
            client,
            path + "inspections/",
            dict(
                condition="fair",
                findings="Trial",
                flow_lpm="0.000",
                observed_at="2025-01-01T00:00:00Z",
            ),
            str(uuid4()),
        )
        incident = device.submit(
            client,
            path + "incidents/",
            dict(category="leak", findings="Seal", observed_at="2025-01-01T00:00:00Z"),
            str(uuid4()),
        )
        progress = client.post(
            path + f"incidents/{incident['id']}/updates/",
            dict(status="in_progress", expected_revision=0, note="Isolated"),
        )
        require(progress.status_code == 201, "Incident update failed")
        order = client.post(
            path + "work-orders/",
            dict(
                incident_id=incident["id"],
                priority="urgent",
                instructions="Replace seal",
            ),
        ).json()
        assigned = client.post(
            path + f"work-orders/{order['id']}/assignments/",
            dict(expected_revision=0, membership_id=grant.pk, reason="Training"),
        )
        require(assigned.status_code == 201, "Assignment failed")
        repair = client.post(
            path + f"work-orders/{order['id']}/repairs/",
            dict(
                expected_revision=0,
                expected_assignment_revision=1,
                status="in_progress",
                note="Removed seal",
            ),
        )
        require(repair.status_code == 201, "Repair update failed")
    return drafts


def snapshot():
    from django.apps import apps
    from django.core.management import call_command
    from django.db import connection
    from django.db.migrations.recorder import MigrationRecorder

    with connection.cursor() as cursor:
        cursor.execute("SELECT current_setting('server_version'),postgis_lib_version()")
        print("PostgreSQL / PostGIS", *cursor.fetchone())
    migrations = sorted(MigrationRecorder(connection).applied_migrations())
    counts = {
        m._meta.label: m._default_manager.count()
        for app in ("accounts", "registry")
        for m in apps.get_app_config(app).get_models()
    }
    output = StringIO()
    call_command("dumpdata", "accounts", "registry", stdout=output)
    records = json.loads(output.getvalue())
    return migrations, counts, records


def exercise(drafts):
    from accounts.models import AdministrativeUnit, Organization, User
    from django.test import Client
    from registry.models import Asset, Incident, Inspection, WorkOrder, WriteReceipt

    client = Client(HTTP_HOST="localhost")
    require(client.get("/api/v1/ready/").status_code == 200, "Readiness failed")
    north, south = [
        f"/api/v1/organizations/{org.pk}/assets/"
        for org in Organization.objects.order_by("name")
    ]
    incident = Incident.objects.get()
    order = WorkOrder.objects.get()
    require(
        incident.revision == 1
        and order.incident_id == incident.pk
        and order.repair_revision == 1
        and order.assignee is not None
        and order.assignee.user.username == "reader",
        "Lost maintenance link",
    )
    viewer = User.objects.get(username="reader")
    client.force_login(viewer)
    require(client.get(south).status_code == 404, "Cross-organization read allowed")
    require(
        client.post(north, dict(ASSET, code="DENIED")).status_code == 403,
        "Viewer write allowed",
    )
    unit = AdministrativeUnit.objects.get()
    result = client.get(
        north, {"unit": str(unit.pk), "bbox": "36.7,-1.4,36.9,-1.2"}
    ).json()
    require(
        [r["code"] for r in result["results"]] == ["NORTH"], "Spatial result mismatch"
    )
    for base in (north, south):
        require(
            client.get(base + "draft-key/").status_code == 404,
            "Viewer received draft key",
        )

    require(
        drafts["NORTH"].key != drafts["SOUTH"].key, "Draft key reused across scopes"
    )
    for code, device in drafts.items():
        base = device.base
        client = Client(HTTP_HOST="localhost")
        require(
            client.login(username=code, password=PASSWORD), "Restored password rejected"
        )
        manager = User.objects.get(username=code)
        other = south if base == north else north
        require(
            client.get(other + "draft-key/").status_code == 404,
            "Foreign draft key exposed",
        )
        require(
            draft_access(client, base, manager.pk) == device.key, "Draft key changed"
        )
        for endpoint, payload, headers, original in device.writes:
            wrong = {**headers, "X-Draft-Owner": str(viewer.pk)}
            require(
                client.post(endpoint, payload, headers=wrong).status_code == 403,
                "Wrong draft owner accepted",
            )
            retry = client.post(endpoint, payload, headers=headers)
            require(
                retry.status_code == 201
                and retry.get("Idempotency-Replayed") == "true"
                and retry.json() == original,
                "Receipt replay mismatch",
            )
            changed = {**payload, "name" if endpoint == base else "findings": "Changed"}
            require(
                client.post(endpoint, changed, headers=headers).status_code == 409,
                "Changed draft reused a receipt",
            )
    require(
        not WriteReceipt.objects.filter(key=AFTER_DUMP_KEY).exists(),
        "Post-snapshot receipt present",
    )
    require(
        Asset.objects.count() == 2
        and Inspection.objects.count() == Incident.objects.count() == 1
        and WriteReceipt.objects.count() == 4,
        "Draft replay changed record counts",
    )
    print("Draft keys and four original receipts verified")


def check_archive(data, digest):
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Archive checksum mismatch")


def new_write(code, operation):
    from accounts.models import Organization, User
    from django.test import Client
    from registry.models import WriteReceipt

    client = Client(HTTP_HOST="localhost")
    client.force_login(User.objects.get(username="NORTH"))
    org = Organization.objects.get(name="NORTH")
    result = client.post(
        f"/api/v1/organizations/{org.pk}/assets/",
        dict(ASSET, code=code),
        HTTP_IDEMPOTENCY_KEY=operation,
    )
    require(
        result.status_code == 201
        and not result.has_header("Idempotency-Replayed")
        and WriteReceipt.objects.filter(organization=org, key=operation).exists(),
        "New write or receipt creation failed",
    )


def compatibility():
    from django.db import connection

    names = [
        "Maji",
        "maji",
        "Maji-2",
        "Maji 10",
        "École",
        "Eldoret",
        "Ñeri",
        "Ziwa",
        "Āthi",
    ]
    with connection.cursor() as cursor:
        cursor.execute("SELECT extname FROM pg_extension ORDER BY extname")
        extensions = {row[0] for row in cursor}
        require("postgis" in extensions, "Missing PostGIS")
        cursor.execute(
            """
            SELECT array_agg(name ORDER BY name),
                   array_agg(name ORDER BY name COLLATE "und-x-icu"),
                   array_agg(lower(name) ORDER BY name COLLATE "C")
            FROM unnest(%s::text[]) AS sample(name)
            """,
            [names],
        )
        ordering, icu, folded = cursor.fetchone()
    print("Extensions", sorted(extensions), "default order", ordering)
    return extensions, ordering, icu, folded


def main():
    import django
    from django.core.management import call_command

    sys.path.insert(0, str(ROOT / "backend"))
    # Do not let libpq service or address overrides select another server.
    for name in list(os.environ):
        if name.startswith("PG"):
            del os.environ[name]
    os.environ.update(
        DJANGO_SETTINGS_MODULE="config.settings",
        DJANGO_SECRET_KEY=secrets.token_hex(48),
        POSTGRES_PASSWORD=secrets.token_hex(24),
        DB_HOST="/unconfigured",
        DB_PORT="5432",
    )
    django.setup()
    require(sys.argv[1:] in ([], ["--alpine"]), "Usage: recovery.py [--alpine]")
    alpine = "--alpine" in sys.argv
    target = (
        docker("build", "--no-cache", "-q", "deploy/database").decode().strip()
        if alpine
        else image(18)
    )
    if alpine:
        import re

        require(re.fullmatch(r"sha256:[a-f0-9]{64}", target), "Expected local image ID")
    refs = {17: image(17), 18: target}
    print("Images", refs)
    with cluster(refs[17], 17) as pg:
        call_command("migrate", interactive=False, verbosity=0)
        drafts = seed()
        exercise(drafts)
        extensions, ordering, icu, folded = compatibility()
        expected = snapshot()
        require(all(expected[1].values()), "An application table was not exercised")
        print("Migrations", len(expected[0]), "rows", expected[1])
        start = time.monotonic()
        archive = pg("pg_dump", "-U", "majinexa", "-Fc", "majinexa")
        digest = hashlib.sha256(archive).hexdigest()
        print(
            f"Dump {time.monotonic() - start:.2f}s, {len(archive)} bytes, SHA256 {digest}"
        )
        new_write("AFTER-DUMP", AFTER_DUMP_KEY)
        try:
            check_archive(archive[:-1], digest)
        except ValueError:
            print("Truncated archive rejected")
        else:
            raise RuntimeError("Truncated archive accepted")
        catalog = pg("pg_restore", "--list", data=archive)
        require(b"TABLE DATA public registry_asset " in catalog, "Missing asset table")
    for major in (18, 17):
        provision = time.monotonic()
        with cluster(refs[major], major) as pg:
            if alpine and major == 18:
                uid = pg("id", "-u", "postgres").strip()
                status = pg("cat", "/proc/1/status").splitlines()
                ids = next(
                    line.split()[1:] for line in status if line.startswith(b"Uid:")
                )
                require(uid != b"0" and ids == [uid] * 4, "Unexpected PostgreSQL UID")
            restore = time.monotonic()
            check_archive(archive, digest)
            pg(
                "pg_restore",
                "--exit-on-error",
                "--single-transaction",
                "--no-owner",
                "--no-acl",
                "-U",
                "majinexa",
                "-d",
                "majinexa",
                data=archive,
            )
            restored = time.monotonic()
            require(snapshot() == expected, "Restored data or migrations differ")
            installed, actual, explicit, lower = compatibility()
            require(extensions <= installed, "Restored extension missing")
            require(explicit == icu, "Explicit ICU ordering changed")
            print(
                "Default order matches source:",
                ordering == actual,
                "Lowercase matches:",
                folded == lower,
            )
            require(
                (ordering, folded) == (actual, lower),
                "Restored text behavior changed",
            )
            exercise(drafts)
            new_write("RESTORED", str(uuid4()))
            end = time.monotonic()
            print(
                f"PG{major} PASS: provision {restore - provision:.2f}s, restore {restored - restore:.2f}s, checks {end - restored:.2f}s, snapshot age {end - start:.2f}s"
            )

    if alpine:
        subprocess.run(
            ["bash", "scripts/review-image.sh", "--candidate", target],
            check=True,
            cwd=ROOT,
        )


if __name__ == "__main__":
    main()
