from unittest.mock import patch

import pytest
from accounts.models import Membership, Organization, User

from .models import Asset, StatusEvent

pytestmark = pytest.mark.django_db


@pytest.fixture
def team(client):
    manager, viewer = [User.objects.create_user(username=n) for n in ("lead", "viewer")]
    org, other = [Organization.objects.create(name=n) for n in ("A", "B")]
    for user, role in [(manager, "manager"), (viewer, "viewer")]:
        Membership.objects.create(organization=org, user=user, role=role)
    client.force_login(manager)
    return org, other, viewer


def url(org):
    return f"/api/v1/organizations/{org.pk}/assets/"


data = dict(
    code="bh-01",
    name="Test pump",
    kind="borehole",
    owner="Test county",
    operator="Test group",
    latitude=-1.29,
    longitude=36.81,
    status="working",
)


def test_register(client, team):
    org, other, viewer = team
    base = url(org)
    assert client.get(url(other)).status_code == 404
    assert client.post(url(other), data).status_code == 403
    response = client.post(base, data)
    assert response.status_code == 201
    asset = Asset.objects.get()
    assert asset.location.coords == (36.81, -1.29)
    assert response.json()["code"] == "BH-01"
    assert client.post(base, {**data, "code": "BH-01"}).status_code == 400
    endpoint = base + str(asset.pk) + "/"

    original = response.json()["updated_at"]

    def update(version=original):
        return client.patch(
            endpoint + "status/",
            {"status": "down", "expected_updated_at": version},
            content_type="application/json",
        )

    with (
        patch.object(StatusEvent.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        update()
    asset.refresh_from_db()
    assert asset.status == "working"
    changed = update()
    assert changed.status_code == 200
    assert update(changed.json()["updated_at"]).status_code == 200
    client.force_login(viewer)
    assert [
        row["status"] for row in client.get(endpoint + "history/").json()["results"]
    ] == ["down", "working"]
    assert client.get(base).json()["count"] == 1
    assert client.post(base, data).status_code == 403
    assert update().status_code == 403
    Membership.objects.create(user=viewer, organization=other, role="manager")
    assert client.post(url(other), data).status_code == 201
    assert client.get(url(other) + str(asset.pk) + "/history/").status_code == 404
    assert (
        client.patch(
            url(other) + str(asset.pk) + "/status/",
            {"status": "limited"},
            content_type="application/json",
        ).status_code
        == 404
    )


@pytest.mark.parametrize(
    "invalid",
    [
        {"latitude": 91},
        {"longitude": 181},
        {"latitude": "NaN"},
        {"code": " "},
        {"kind": "invalid"},
        {"status": "invalid"},
    ],
)
def test_invalid(client, team, invalid):
    assert client.post(url(team[0]), {**data, **invalid}).status_code == 400
    assert not Asset.objects.exists()


def test_spatial_scope_and_edges(client, team):
    org, other, viewer = team
    for code, lng in [("west", -179), ("east", 179), ("center", 0)]:
        assert (
            client.post(
                url(org), {**data, "code": code, "longitude": lng, "latitude": 0}
            ).status_code
            == 201
        )
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    assert (
        client.post(url(other), {**data, "longitude": 179, "latitude": 0}).status_code
        == 201
    )
    for box, expected in [
        ("179,0,-179,2", {"WEST", "EAST"}),
        ("-1,-1,1,1", {"CENTER"}),
        ("1,1,2,2", set()),
        ("-180,-90,180,90", {"WEST", "EAST", "CENTER"}),
    ]:
        result = client.get(url(org), {"bbox": box}).json()
        assert {a["code"] for a in result["results"]} == expected
        assert result["count"] == len(expected)
    for invalid in [
        "",
        "1,2,3",
        "0,0,0,1",
        "NaN,0,1,2",
        "0,5,1,2",
        "-181,0,1,2",
        "0,0,1,91",
        "0,0,1,2,3",
    ]:
        assert client.get(url(org), {"bbox": invalid}).status_code == 400


def area(code="A"):
    return {
        "type": "Feature",
        "properties": {
            "code": code,
            "name": "North",
            "level": "District",
            "source": "Synthetic survey",
        },
        "geometry": {
            "type": "Polygon",
            "coordinates": [[[35, -2], [38, -2], [38, 0], [35, 0], [35, -2]]],
        },
    }


def upload(client, path, *features):
    return client.post(
        path,
        {"type": "FeatureCollection", "features": list(features)},
        content_type="application/geo+json",
    )


def test_boundary_exchange(client, team):
    org, other, viewer = team
    path = url(org) + "boundaries/"
    assert upload(client, path, area()).status_code == 201
    entry = client.get(path).json()["results"][0]
    unit = entry["unit_id"]
    assert upload(client, path, area("B"), area()).status_code == 400
    assert client.get(path).json()["count"] == 1
    for code, x in [("inside", 36), ("edge", 35), ("outside", 34)]:
        assert (
            client.post(url(org), {**data, "code": code, "longitude": x}).status_code
            == 201
        )
    client.force_login(viewer)
    assert upload(client, path, area("C")).status_code == 404
    assert client.get(url(org), {"unit": unit}).json()["count"] == 2
    assert (
        client.get(url(org), {"unit": unit, "bbox": "35.5,-2,37,0"}).json()["count"]
        == 1
    )
    assert client.get(url(org), {"unit": "invalid"}).status_code == 400
    response = client.get(path + unit + "/")
    assert response["Content-Type"] == "application/geo+json"
    assert response.json()["features"][0]["properties"] == area()["properties"]
    Membership.objects.create(user=viewer, organization=other, role="manager")
    other_path = url(other) + "boundaries/"
    assert client.get(other_path + unit + "/").status_code == 404
    assert client.get(url(other), {"unit": unit}).status_code == 404
    assert upload(client, other_path, *response.json()["features"]).status_code == 201


@pytest.mark.parametrize(
    "ring",
    [
        [],
        [[0, 0], [1, 0], [0, 1], [1, 1]],
        [[0, 0], [1, 1], [0, 1], [1, 0], [0, 0]],
        [[181, 0], [180, 1], [180, 0], [181, 0]],
        [[0, 0, 0], [1, 0], [0, 1], [0, 0]],
    ],
)
def test_bad_boundaries(client, team, ring):
    feature = area()
    feature["geometry"]["coordinates"] = [ring]
    path = url(team[0]) + "boundaries/"
    assert upload(client, path, feature).status_code == 400
    assert not client.get(path).json()["count"]


def test_idempotent_operations(client, team):
    from uuid import uuid4

    from .models import WriteReceipt

    org, other, viewer = team
    base = url(org)
    key = str(uuid4())

    def post(payload, operation=key):
        return client.post(base, payload, HTTP_IDEMPOTENCY_KEY=operation)

    assert post(data, "bad").status_code == 400
    with (
        patch.object(WriteReceipt.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        post(data)
    assert not Asset.objects.exists()
    assert not StatusEvent.objects.exists()
    first = post(data)
    assert first.status_code == 201
    assert post({**data, "name": "Different"}).status_code == 409
    path = base + first.json()["id"] + "/status/"

    original = first.json()["updated_at"]

    def update(state, operation, version=original):
        return client.patch(
            path,
            {"status": state, "expected_updated_at": version},
            content_type="application/json",
            HTTP_IDEMPOTENCY_KEY=operation,
        )

    assert update("down", key).status_code == 409
    second = str(uuid4())
    changed = update("down", second)
    assert changed.status_code == 200
    assert (
        update("limited", str(uuid4()), changed.json()["updated_at"]).status_code == 200
    )
    replay = post(data)
    assert replay.status_code == 201 and replay["Idempotency-Replayed"] == "true"
    assert replay.json() == first.json()
    assert update("down", second).json() == changed.json()
    assert Asset.objects.get().status == "limited"
    assert StatusEvent.objects.count() == 3
    assert WriteReceipt.objects.count() == 3
    manager = Membership.objects.get(organization=org, role="manager")
    manager.delete()
    assert post(data).status_code == 403
    assert update("down", second).status_code == 403
    client.force_login(viewer)
    Membership.objects.filter(user=viewer, organization=org).update(role="manager")
    assert post(data).status_code == 400
    Membership.objects.create(user=viewer, organization=other, role="manager")
    assert client.post(url(other), data, HTTP_IDEMPOTENCY_KEY=key).status_code == 201


def test_draft_key_and_account_switch(client, team):
    org, other, viewer = team
    path = url(org) + "draft-key/"
    original = client.get(path)
    assert "no-store" in original.headers["Cache-Control"]
    assert client.get(path).json() == original.json()
    assert client.get(url(other) + "draft-key/").status_code == 404
    client.force_login(viewer)
    assert client.get(path).status_code == 404
    membership = Membership.objects.get(user=viewer, organization=org)
    membership.role = "manager"
    membership.save()
    Membership.objects.create(user=viewer, organization=other, role="manager")
    key = client.get(path).json()["key"]
    assert key != original.json()["key"]
    assert client.get(url(other) + "draft-key/").json()["key"] != key
    assert (
        client.post(
            url(org), data, HTTP_X_DRAFT_OWNER=original.json()["user_id"]
        ).status_code
        == 403
    )
    assert not Asset.objects.exists()
    membership.delete()
    assert client.get(path).status_code == 404
    client.logout()
    assert client.get(path).status_code == 403


def test_draft_key_requires_original_signing_secret(client, team):
    from secrets import token_hex

    from django.test import override_settings

    org, _, _ = team
    manager = Membership.objects.get(organization=org, role="manager").user

    def fetch_key():
        client.force_login(manager)
        response = client.get(url(org) + "draft-key/")
        assert response.status_code == 200
        assert "no-store" in response.headers["Cache-Control"]
        return response.json()["key"]

    original = token_hex(48)
    with override_settings(SECRET_KEY=original):
        before = fetch_key()
        with override_settings(
            SECRET_KEY=token_hex(48), SECRET_KEY_FALLBACKS=[original]
        ):
            changed = fetch_key() != before
        restored = fetch_key() == before
    assert changed
    assert restored


def test_changes_and_conflict(client, team):
    org, other, viewer = team
    base = url(org)
    feed = base + "changes/"
    assert client.get(feed, {"after": -1}).status_code == 400
    assert client.get(url(other) + "changes/").status_code == 404
    initial = client.post(base, data).json()
    first = client.get(feed).json()
    assert first["results"] == [initial]
    path = base + initial["id"] + "/status/"

    def send(**values):
        return client.patch(
            path, {"status": "down", **values}, content_type="application/json"
        )

    assert send().status_code == 400
    updated = send(expected_updated_at=initial["updated_at"]).json()
    stale = client.patch(
        path,
        {"status": "limited", "expected_updated_at": initial["updated_at"]},
        content_type="application/json",
    )
    assert stale.status_code == 409
    assert StatusEvent.objects.count() == 2
    assert Asset.objects.get().status == "down"
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    client.post(url(other), data)
    delta = client.get(feed, {"after": first["cursor"]}).json()
    assert delta["results"] == [updated]
    assert client.get(feed, {"after": delta["cursor"]}).json() == {
        "cursor": delta["cursor"],
        "has_more": False,
        "results": [],
    }
    Membership.objects.filter(user=viewer, organization=org).delete()
    assert client.get(feed).status_code == 404


def test_changes_page(client, team):
    base = url(team[0])
    asset = client.post(base, data).json()
    actor = User.objects.get(username="lead")
    StatusEvent.objects.bulk_create(
        [
            StatusEvent(asset_id=asset["id"], actor=actor, status="working")
            for _ in range(100)
        ]
    )
    page = client.get(base + "changes/").json()
    assert page["has_more"] and page["results"] == [asset]
    last = client.get(base + "changes/", {"after": page["cursor"]}).json()
    assert not last["has_more"] and last["cursor"] > page["cursor"]
    assert last["results"] == [asset]


def test_inspection_history(client, team):
    from uuid import uuid4

    from .models import Inspection

    org, other, viewer = team
    asset = client.post(url(org), data).json()
    suffix = asset["id"] + "/inspections/"
    path = url(org) + suffix
    record = {
        "condition": "poor",
        "observed_at": "2025-01-01T12:00:00Z",
        "findings": "Cracked apron",
        "inspector": str(viewer.pk),
    }
    headers = {
        "HTTP_IDEMPOTENCY_KEY": str(uuid4()),
        "HTTP_X_DRAFT_OWNER": str(User.objects.get(username="lead").pk),
    }
    wrong = {**headers, "HTTP_X_DRAFT_OWNER": str(viewer.pk)}
    assert client.post(path, record, **wrong).status_code == 403
    assert not Inspection.objects.exists()
    result = client.post(path, record, **headers)
    assert result.status_code == 201
    assert client.post(path, record, **wrong).status_code == 403
    assert Inspection.objects.get().inspector.username == "lead"
    assert client.post(path, record, **headers)["Idempotency-Replayed"] == "true"
    assert (
        client.post(path, {**record, "condition": "fair"}, **headers).status_code == 409
    )
    for bad in [
        {"condition": "down"},
        {"observed_at": "2999-01-01T00:00:00Z"},
        {"findings": "  "},
        {"findings": "X" * 1001},
    ]:
        assert client.post(path, {**record, **bad}).status_code == 400
    assert (
        client.post(
            path, {**record, "observed_at": "2024-01-01T00:00:00Z", "condition": "good"}
        ).status_code
        == 201
    )
    assert client.get(url(org)).json()["results"] == [asset]
    assert StatusEvent.objects.count() == 1
    assert client.get(url(other) + suffix).status_code == 404
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    response = client.get(path)
    assert "no-store" in response["Cache-Control"]
    assert [r["condition"] for r in response.json()["results"]] == ["poor", "good"]
    assert client.post(path, record).status_code == 403
    assert client.post(url(other) + suffix, record).status_code == 404
    Membership.objects.filter(user=viewer, organization=org).delete()
    assert client.get(path).status_code == 404


def test_breakdown_reports(client, team):
    from uuid import uuid4

    from .models import Incident, Inspection

    org, other, viewer = team
    asset = client.post(url(org), data).json()
    suffix = asset["id"] + "/incidents/"
    path = url(org) + suffix
    body = {
        "category": "leak",
        "observed_at": "2025-02-01T12:00:00Z",
        "findings": "Split pipe",
        "reporter": str(viewer.pk),
    }
    headers = {
        "HTTP_IDEMPOTENCY_KEY": str(uuid4()),
        "HTTP_X_DRAFT_OWNER": str(User.objects.get(username="lead").pk),
    }
    wrong = {**headers, "HTTP_X_DRAFT_OWNER": str(viewer.pk)}
    assert client.post(path, body, **wrong).status_code == 403
    assert not Incident.objects.exists()
    first = client.post(path, body, **headers)
    assert first.status_code == 201
    assert "reporter" not in first.json()
    assert client.post(path, body, **wrong).status_code == 403
    assert Incident.objects.get().reporter.username == "lead"
    assert client.post(path, body, **headers)["Idempotency-Replayed"] == "true"
    assert (
        client.post(path, {**body, "category": "other"}, **headers).status_code == 409
    )
    for bad in [
        {"category": "unknown"},
        {"observed_at": "2999-02-01T00:00:00Z"},
        {"findings": " "},
        {"findings": "x" * 1001},
    ]:
        assert client.post(path, {**body, **bad}).status_code == 400
    assert (
        client.post(
            path,
            {**body, "observed_at": "2024-01-01T00:00:00Z", "category": "mechanical"},
        ).status_code
        == 201
    )
    assert not Inspection.objects.exists()
    assert client.get(url(org)).json()["results"] == [asset]
    assert client.get(url(other) + suffix).status_code == 404
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    response = client.get(path)
    assert "no-store" in response["Cache-Control"]
    assert [item["category"] for item in response.json()["results"]] == [
        "leak",
        "mechanical",
    ]
    assert client.post(path, body).status_code == 403
    assert client.post(url(other) + suffix, body).status_code == 404
    Membership.objects.filter(user=viewer, organization=org).delete()
    assert client.get(path).status_code == 404


def test_incident_progress(client, team):
    from uuid import uuid4

    from .models import Incident, IncidentUpdate

    org, other, viewer = team
    asset = client.post(url(org), data).json()
    base = url(org) + asset["id"] + "/incidents/"
    report = client.post(
        base,
        {
            "category": "leak",
            "findings": "Burst",
            "observed_at": "2025-01-01T00:00:00Z",
            "status": "resolved",
            "revision": 5,
        },
    ).json()
    assert (report["status"], report["revision"]) == ("reported", 0)
    path = base + str(report["id"]) + "/updates/"
    body = {"status": "in_progress", "expected_revision": 0, "note": "Valve isolated"}
    headers = {"HTTP_IDEMPOTENCY_KEY": str(uuid4())}
    for invalid in [{"status": "reported"}, {"note": " "}, {"expected_revision": "-1"}]:
        assert client.post(path, {**body, **invalid}).status_code == 400
    with (
        patch.object(IncidentUpdate.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        client.post(path, body)
    assert Incident.objects.get().revision == 0
    assert client.post(path, body, **headers).status_code == 201
    assert client.post(path, body).status_code == 409
    assert client.post(path, {**body, "expected_revision": 1}).status_code == 400
    resolved = {"status": "resolved", "note": "Pipe replaced", "expected_revision": 1}
    assert client.post(path, resolved, **headers).status_code == 409
    assert client.post(path, resolved).status_code == 201
    assert client.post(path, body, **headers)["Idempotency-Replayed"] == "true"
    assert client.get(base).json()["results"][0]["status"] == "resolved"
    assert (
        client.post(
            path, {**body, "expected_revision": 2, "note": "Leak returned"}
        ).status_code
        == 201
    )
    assert IncidentUpdate.objects.filter(actor__username="lead").count() == 3
    assert client.get(url(org)).json()["results"] == [asset]
    wrong = path.replace(asset["id"], str(uuid4()))
    assert client.get(wrong).status_code == 404
    assert client.post(wrong, body).status_code == 404
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    response = client.get(path)
    assert "no-store" in response["Cache-Control"]
    assert [e["note"] for e in response.json()["results"]] == [
        "Leak returned",
        "Pipe replaced",
        "Valve isolated",
    ]
    assert client.post(path, body).status_code == 403
    foreign = path.replace(url(org), url(other))
    assert client.get(foreign).status_code == 404
    assert client.post(foreign, body).status_code == 404
    Membership.objects.filter(organization=org, user=viewer).delete()
    assert client.get(path).status_code == 404


@pytest.mark.parametrize(
    ("resource", "classification"),
    [("inspections", {"condition": "fair"}), ("incidents", {"category": "leak"})],
)
def test_observation_evidence(client, team, resource, classification):
    from uuid import uuid4

    from django.core.files.uploadedfile import SimpleUploadedFile

    org, other, viewer = team
    asset = client.post(url(org), data).json()
    suffix = f"{asset['id']}/{resource}/"
    path = url(org) + suffix
    body = {
        **classification,
        "observed_at": "2025-01-01T00:00:00Z",
        "findings": "Meter check",
        "flow_lpm": "0",
        "pressure_kpa": "125.125",
        "evidence_ref": "LOG-42",
    }
    for bad in [
        {"flow_lpm": "-1"},
        {"flow_lpm": "NaN"},
        {"pressure_kpa": "1.1234"},
        {"pressure_kpa": "10000000"},
        {"evidence_ref": "https://example.com"},
        {"evidence_ref": "a" * 49},
    ]:
        assert client.post(path, {**body, **bad}).status_code == 400
    assert (
        client.post(
            path, {**body, "file": SimpleUploadedFile("test.txt", b"test")}
        ).status_code
        == 400
    )
    headers = {"HTTP_IDEMPOTENCY_KEY": str(uuid4())}
    first = client.post(path, body, content_type="application/json", **headers)
    assert first.status_code == 201
    assert first.json()["flow_lpm"] == "0.000"
    assert first.json()["pressure_kpa"] == "125.125"
    assert (
        client.post(path, {**body, "flow_lpm": "0.0"}, **headers)[
            "Idempotency-Replayed"
        ]
        == "true"
    )
    assert (
        client.post(path, {**body, "evidence_ref": "LOG-43"}, **headers).status_code
        == 409
    )
    client.force_login(viewer)
    assert client.get(path).json()["results"] == [first.json()]
    assert first.json()["evidence_ref"] == "LOG-42"
    assert client.post(path, body).status_code == 403
    assert client.get(url(other) + suffix).status_code == 404


def test_work_orders(client, team):
    from uuid import uuid4

    from .models import Incident, WorkOrder

    org, other, viewer = team
    asset = client.post(url(org), data).json()
    base = url(org) + asset["id"] + "/"
    path = base + "work-orders/"
    incident = client.post(
        base + "incidents/",
        {"category": "leak", "observed_at": "2025-01-01T00:00:00Z", "findings": "Leak"},
    ).json()
    body = {
        "priority": "urgent",
        "instructions": "Replace outlet seal",
        "incident_id": incident["id"],
        "created_by": str(viewer.pk),
    }
    headers = {"HTTP_IDEMPOTENCY_KEY": str(uuid4())}
    first = client.post(path, body, **headers)
    assert first.status_code == 201
    assert first.json()["incident_id"] == incident["id"]
    assert WorkOrder.objects.get().created_by.username == "lead"
    assert "created_by" not in first.json()
    assert client.post(path, body, **headers)["Idempotency-Replayed"] == "true"
    assert (
        client.post(path, {**body, "priority": "routine"}, **headers).status_code == 409
    )
    for bad in [
        {"priority": "invalid"},
        {"instructions": " "},
        {"instructions": "x" * 1001},
        {"incident_id": "0"},
    ]:
        assert client.post(path, {**body, **bad}).status_code == 400
    standalone = client.post(
        path, {"priority": "routine", "instructions": "Inspect pump"}
    )
    assert client.get(path, {"incident_id": incident["id"]}).json()["results"] == [
        first.json()
    ]
    assert client.get(path, {"incident_id": 0}).status_code == 400
    assert standalone.status_code == 201 and standalone.json()["incident_id"] is None
    assert client.get(url(org)).json()["results"] == [asset]
    assert Incident.objects.get().revision == 0
    reports = base + "incidents/"
    assert client.get(reports, {"incident_id": incident["id"]}).json()["results"] == [
        incident
    ]
    assert client.get(reports, {"incident_id": 0}).status_code == 400
    second = client.post(url(org), {**data, "code": "BH-02"}).json()
    assert (
        client.get(
            url(org) + second["id"] + "/incidents/", {"incident_id": incident["id"]}
        ).json()["results"]
        == []
    )
    assert (
        client.post(url(org) + second["id"] + "/work-orders/", body).status_code == 404
    )
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    response = client.get(path)
    assert "no-store" in response["Cache-Control"]
    assert response.json()["results"] == [standalone.json(), first.json()]
    assert client.post(path, body).status_code == 403
    foreign = url(other) + asset["id"] + "/work-orders/"
    assert client.get(foreign).status_code == 404
    assert client.post(foreign, body).status_code == 404
    foreign_asset = client.post(url(other), data).json()
    assert (
        client.post(
            url(other) + foreign_asset["id"] + "/work-orders/", body
        ).status_code
        == 404
    )
    Membership.objects.filter(organization=org, user=viewer).delete()
    assert client.get(path).status_code == 404
    assert WorkOrder.objects.count() == 2


def test_assignment_history(client, team):
    from uuid import uuid4

    from .models import Assignment, WorkOrder

    org, other, viewer = team
    manager = Membership.objects.get(organization=org, role="manager")
    member = Membership.objects.get(organization=org, user=viewer)
    foreign = Membership.objects.create(organization=other, user=viewer, role="manager")
    asset = client.post(url(org), data).json()
    orders = url(org) + asset["id"] + "/work-orders/"
    order = client.post(
        orders,
        {"priority": "urgent", "instructions": "Fix seal", "assignment_revision": 42},
    ).json()
    assert order["assignment"] == "unassigned" and order["assignment_revision"] == 0
    path = orders + str(order["id"]) + "/assignments/"
    body = {"expected_revision": 0, "membership_id": member.pk, "reason": "On call"}
    headers = {"HTTP_IDEMPOTENCY_KEY": str(uuid4())}
    assert client.post(path, {**body, "membership_id": foreign.pk}).status_code == 404
    assert client.post(path, {**body, "reason": " "}).status_code == 400
    assert client.post(path.replace(asset["id"], str(uuid4())), body).status_code == 404
    viewer.is_active = False
    viewer.save()
    roster = f"/api/v1/organizations/{org.pk}/memberships/?active_only=true"
    assert client.get(roster).json()["count"] == 1
    assert client.post(path, body).status_code == 404
    viewer.is_active = True
    viewer.save()
    with (
        patch.object(Assignment.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        client.post(path, body)
    assert WorkOrder.objects.get().assignment_revision == 0
    result = client.post(path, body, **headers)
    assert result.status_code == 201
    assert result.json()["recipient_id"] == str(viewer.pk)
    assert result.json()["actor_id"] == str(manager.user_id)
    assert client.post(path, body).status_code == 409
    assert client.post(path, {**body, "expected_revision": 1}).status_code == 400
    assert client.get(orders).json()["results"][0]["assignment"] == "assigned"
    client.force_login(viewer)
    mine = client.get(orders).json()["results"][0]
    assert mine["assignment"] == "mine" and "recipient_id" not in mine
    assert client.get(path).status_code == 404
    assert client.post(path, body).status_code == 403
    assert client.post(path.replace(url(org), url(other)), body).status_code == 404
    client.force_login(manager.user)
    reassigned = {**body, "membership_id": manager.pk, "expected_revision": 1}
    assert client.post(path, reassigned, **headers).status_code == 409
    assert client.post(path, reassigned).status_code == 201
    assert client.post(path, body, **headers)["Idempotency-Replayed"] == "true"
    assert client.get(orders).json()["results"][0]["assignment"] == "mine"
    assert (
        client.post(
            path,
            {**body, "membership_id": None, "expected_revision": 2},
            content_type="application/json",
        ).status_code
        == 201
    )
    assert client.post(path, {**body, "expected_revision": 3}).status_code == 201
    member.delete()
    Membership.objects.create(organization=org, user=viewer, role="viewer")
    assert client.get(orders).json()["results"][0]["assignment"] == "unassigned"
    history = client.get(path)
    assert "no-store" in history["Cache-Control"]
    assert [event["recipient_id"] for event in history.json()["results"]] == [
        str(viewer.pk),
        None,
        str(manager.user_id),
        str(viewer.pk),
    ]


def test_repair_timeline(client, team):
    from uuid import uuid4

    from .models import Incident, RepairUpdate, WorkOrder

    org, other, viewer = team
    asset = client.post(url(org), data).json()
    base = url(org) + asset["id"] + "/"
    incident = client.post(
        base + "incidents/",
        {"category": "leak", "observed_at": "2025-01-01T00:00:00Z", "findings": "Leak"},
    ).json()
    orders = base + "work-orders/"
    order = client.post(
        orders,
        {
            "priority": "urgent",
            "instructions": "Fix seal",
            "incident_id": incident["id"],
            "repair_status": "completed",
            "repair_revision": 4,
        },
    ).json()
    assert (order["repair_status"], order["repair_revision"]) == ("requested", 0)
    root = orders + str(order["id"]) + "/"
    path = root + "repairs/"
    member = Membership.objects.get(organization=org, user=viewer)
    body = {
        "expected_revision": 0,
        "expected_assignment_revision": 0,
        "status": "in_progress",
        "note": "Removed seal",
    }
    assert (
        client.post(
            root + "assignments/",
            {"membership_id": member.pk, "expected_revision": 0, "reason": "On site"},
        ).status_code
        == 201
    )
    assert client.post(path, body).status_code == 409
    body["expected_assignment_revision"] = 1
    for invalid in [{"status": "requested"}, {"note": "  "}, {"note": "a" * 1001}]:
        assert client.post(path, {**body, **invalid}).status_code == 400
    with (
        patch.object(RepairUpdate.objects, "create", side_effect=RuntimeError),
        pytest.raises(RuntimeError),
    ):
        client.post(path, body)
    assert WorkOrder.objects.get().repair_revision == 0
    headers = {"HTTP_IDEMPOTENCY_KEY": str(uuid4())}
    assert client.post(path, body, **headers).status_code == 201
    assert client.post(path, body).status_code == 409
    blocked = {
        **body,
        "status": "blocked",
        "note": "Waiting for part",
        "expected_revision": 1,
    }
    assert client.post(path, blocked, **headers).status_code == 409
    assert client.post(path, blocked).status_code == 201
    done = {
        **body,
        "status": "completed",
        "note": "Replaced seal",
        "expected_revision": 2,
    }
    assert client.post(path, done).status_code == 201
    assert client.post(path, body, **headers)["Idempotency-Replayed"] == "true"
    assert client.get(orders).json()["results"][0]["repair_status"] == "completed"
    assert client.post(path, {**done, "expected_revision": 3}).status_code == 400
    assert (
        client.post(
            path, {**body, "expected_revision": 3, "note": "Leak returned"}
        ).status_code
        == 201
    )
    assert (
        RepairUpdate.objects.filter(
            actor__username="lead", assignment_revision=1
        ).count()
        == 4
    )
    assert Incident.objects.get().revision == 0
    assert client.get(url(org)).json()["results"] == [asset]
    audit = client.get(path).json()["results"][0]
    assert audit["actor_id"] == str(RepairUpdate.objects.get(revision=4).actor_id)
    assert audit["assignment_revision"] == 1
    wrong = path.replace(asset["id"], str(uuid4()))
    assert client.get(wrong).status_code == 404
    assert client.post(wrong, body).status_code == 404
    Membership.objects.create(user=viewer, organization=other, role="manager")
    client.force_login(viewer)
    response = client.get(path)
    assert "no-store" in response["Cache-Control"]
    rows = response.json()["results"]
    assert [row["revision"] for row in rows] == [4, 3, 2, 1]
    assert "actor_id" not in rows[0] and "assignment_revision" not in rows[0]
    assert client.post(path, body).status_code == 403
    foreign = path.replace(url(org), url(other))
    assert client.get(foreign).status_code == 404
    assert client.post(foreign, body).status_code == 404
    member.delete()
    assert client.get(path).status_code == 404
    assert RepairUpdate.objects.count() == 4


def test_functionality_totals(client, team, monkeypatch):
    from .api import RegisterPage

    org, other, viewer = team
    base = url(org)
    monkeypatch.setattr(RegisterPage, "page_size", 1)
    assert sum(client.get(base).json()["status_counts"].values()) == 0
    for i, state in enumerate(["working", "limited", "unknown", "down", "working"]):
        assert (
            client.post(
                base, {**data, "code": f"BH-{i}", "status": state, "longitude": 35 + i}
            ).status_code
            == 201
        )
    client.force_login(viewer)
    totals = {"working": 2, "limited": 1, "unknown": 1, "down": 1}
    response = client.get(base, {"status": "working", "page": 2})
    assert "no-store" in response["Cache-Control"]
    body = response.json()
    assert body["status_counts"] == totals
    assert body["count"] == 2 and body["results"][0]["status"] == "working"
    scoped = client.get(base, {"bbox": "35,-2,36,0", "status": "down"}).json()
    assert scoped["count"] == 0
    assert scoped["status_counts"] == {**totals, "working": 1, "unknown": 0, "down": 0}
    assert client.get(base, {"status": "invalid"}).status_code == 400
    assert client.get(url(other), {"status": "working"}).status_code == 404


def test_incident_dashboard(client, team):
    from .models import Incident

    org, other, viewer = team
    base = url(org)
    a = client.post(base, data).json()
    b = client.post(
        base, {**data, "code": "BH-02", "status": "down", "longitude": 37.8}
    ).json()
    for asset, state in [
        (a, "reported"),
        (a, "reported"),
        (a, "resolved"),
        (b, "in_progress"),
    ]:
        Incident.objects.create(
            asset_id=asset["id"],
            reporter=viewer,
            status=state,
            category="leak",
            findings="Leak",
            observed_at="2026-01-01T12:00:00Z",
        )
    client.force_login(viewer)
    result = client.get(base, {"incident_status": "reported"}).json()
    assert result["incident_counts"] == {"reported": 2, "in_progress": 1, "resolved": 1}
    assert result["results"] == [a] and result["count"] == 1
    assert sum(result["status_counts"].values()) == 2
    empty = client.get(base, {"incident_status": "resolved", "status": "down"}).json()
    assert empty["count"] == 0 and empty["incident_counts"] == {
        "reported": 0,
        "in_progress": 1,
        "resolved": 0,
    }
    assert (
        client.get(base, {"bbox": "36,-2,37,0"}).json()["incident_counts"][
            "in_progress"
        ]
        == 0
    )
    reports = base + a["id"] + "/incidents/"
    assert client.get(reports, {"incident_status": "reported"}).json()["count"] == 2
    for path in [base, reports]:
        assert client.get(path, {"incident_status": "open"}).status_code == 400
    assert client.get(url(other), {"incident_status": "reported"}).status_code == 404


def test_maintenance_performance(client, team):
    from datetime import timedelta

    from .models import RepairUpdate, WorkOrder

    org, other, viewer = team
    base = url(org)
    asset = client.post(base, data).json()
    root = base + asset["id"] + "/"
    report = client.post(
        root + "incidents/",
        {"category": "leak", "findings": "Leak", "observed_at": "2025-01-01T00:00:00Z"},
    ).json()
    orders = root + "work-orders/"
    body = {"instructions": "Check seal", "priority": "routine"}
    first = client.post(orders, {**body, "incident_id": report["id"]}).json()
    second = client.post(orders, body).json()
    client.post(orders, body)

    def update(order, revision, state, hours):
        path = orders + str(order["id"]) + "/repairs/"
        assert (
            client.post(
                path,
                {
                    "expected_revision": revision,
                    "expected_assignment_revision": 0,
                    "status": state,
                    "note": "Field check",
                },
            ).status_code
            == 201
        )
        row = WorkOrder.objects.get(pk=order["id"])
        RepairUpdate.objects.filter(order=row, revision=revision + 1).update(
            recorded_at=row.created_at + timedelta(hours=hours)
        )

    update(first, 0, "completed", 1)
    update(first, 1, "in_progress", 2)
    assert client.get(base).json()["mean_completion_seconds"] is None
    update(first, 2, "completed", 6)
    update(second, 0, "completed", 4)
    client.force_login(viewer)
    result = client.get(base, {"repair_status": "completed"}).json()
    assert result["count"] == 1
    assert result["repair_counts"] == {
        "completed": 2,
        "requested": 1,
        "in_progress": 0,
        "blocked": 0,
    }
    assert result["mean_completion_seconds"] == 18000
    linked = {"incident_status": "reported", "repair_status": "completed"}
    assert client.get(base, linked).json()["mean_completion_seconds"] == 21600
    assert [o["id"] for o in client.get(orders, linked).json()["results"]] == [
        first["id"]
    ]
    assert client.get(base, {"repair_status": "blocked"}).json()["count"] == 0
    for params in [
        {"bbox": "0,0,1,1"},
        {"status": "down"},
        {"incident_status": "resolved"},
    ]:
        scoped = client.get(base, params).json()
        assert scoped["mean_completion_seconds"] is None
        assert sum(scoped["repair_counts"].values()) == 0
    for path in [base, orders]:
        assert client.get(path, {"repair_status": "invalid"}).status_code == 400
    assert client.get(url(other), linked).status_code == 404


def test_area_summaries(client, team, django_assert_num_queries):
    from types import SimpleNamespace

    from .boundaries import Boundaries, Summary

    org, other, viewer = team
    path = url(org) + "boundaries/"
    assert upload(client, path, area("A"), area("B")).status_code == 201
    for code, x, state in [
        ("edge", 35, "limited"),
        ("pump", 36, "working"),
        ("tank", 37, "unknown"),
        ("tap", 37, "down"),
        ("outside", 34, "working"),
    ]:
        assert (
            client.post(
                url(org), {**data, "code": code, "longitude": x, "status": state}
            ).status_code
            == 201
        )
    client.force_login(viewer)
    assert client.get(url(other) + "boundaries/").status_code == 404
    response = client.get(path)
    assert "no-store" in response["Cache-Control"]
    rows = response.json()["results"]
    assert len(rows) == 2
    expected = {"working": 1, "limited": 1, "down": 1, "unknown": 1}
    for row in rows:
        assert row["status_counts"] == expected
        assert (
            row["status_counts"]
            == client.get(url(org), {"unit": row["unit_id"]}).json()["status_counts"]
        )
    view = Boundaries(
        request=SimpleNamespace(user=viewer), kwargs={"organization_id": org.pk}
    )
    with django_assert_num_queries(2):
        assert len(Summary(view.get_queryset(), many=True).data) == 2
    Membership.objects.create(user=viewer, organization=other, role="manager")
    assert upload(client, url(other) + "boundaries/", area("A")).status_code == 201
    assert client.get(url(other) + "boundaries/").json()["results"][0][
        "status_counts"
    ] == dict.fromkeys(expected, 0)


def test_institutional_report(client, team):
    from datetime import UTC, datetime

    from .models import Incident, IncidentUpdate, Inspection, RepairUpdate, WorkOrder

    org, other, viewer = team
    base = url(org)
    path = base + "report/"
    dates = {"start": "2025-03-01", "end": "2025-03-01"}
    assert client.get(path).status_code == 400
    assert client.get(path, {**dates, "start": "2025-03-02"}).status_code == 400
    assert client.get(path, {**dates, "end": "9999-12-31"}).status_code == 400
    assert upload(client, base + "boundaries/", area()).status_code == 201
    unit = client.get(base + "boundaries/").json()["results"][0]["unit_id"]
    start = datetime(2025, 3, 1, tzinfo=UTC)
    for x in [35, 34]:
        client.post(base, {**data, "longitude": x, "code": f"W{x}"})
        asset = Asset.objects.get(code=f"W{x}")
        entry = Inspection.objects.create(
            asset=asset,
            inspector=viewer,
            observed_at=start,
            condition="fair",
            findings="Private note",
        )
        Inspection.objects.filter(pk=entry.pk).update(recorded_at=start)
        incident = Incident.objects.create(
            asset=asset,
            reporter=viewer,
            observed_at=start,
            category="leak",
            findings="Private note",
        )
        Incident.objects.filter(pk=incident.pk).update(
            recorded_at=start.replace(hour=23, minute=59)
        )
        order = WorkOrder.objects.create(
            asset=asset,
            created_by=viewer,
            instructions="Private note",
            priority="urgent",
        )
        WorkOrder.objects.filter(pk=order.pk).update(created_at=start.replace(day=2))
        for rev in [1, 2, 3]:
            IncidentUpdate.objects.create(
                incident=incident,
                revision=rev,
                actor=viewer,
                status="in_progress" if rev == 2 else "resolved",
                note="Private note",
            )
            RepairUpdate.objects.create(
                order=order,
                revision=rev,
                actor=viewer,
                assignment_revision=0,
                status="in_progress" if rev == 2 else "completed",
                note="Private note",
            )
    IncidentUpdate.objects.update(recorded_at=start)
    RepairUpdate.objects.update(recorded_at=start.replace(day=2, hour=1))
    client.force_login(viewer)
    response = client.get(path, dates)
    assert "no-store" in response["Cache-Control"]
    assert "Private note" not in response.content.decode()
    result = response.json()
    assert result["inspections"] == result["incidents"] == result["resolved"] == 2
    assert result["orders"] == result["completed"] == 0 and result["area"] is None
    scoped = client.get(path, {**dates, "end": "2025-03-02", "unit": unit}).json()
    assert scoped["unit"] == unit
    assert all(
        scoped[k] == 1
        for k in ["inspections", "incidents", "resolved", "orders", "completed"]
    )
    other_path = url(other) + "report/"
    assert client.get(other_path, dates).status_code == 404
    Membership.objects.create(organization=other, user=viewer, role="viewer")
    assert client.get(other_path, {**dates, "unit": unit}).status_code == 404
    assert client.get(other_path, dates).json()["incidents"] == 0


def test_register_exports(client, team, monkeypatch):
    import csv
    import json
    from io import StringIO

    from .api import RegisterPage

    org, other, viewer = team
    base = url(org)
    monkeypatch.setattr(RegisterPage, "page_size", 1)
    name = '=1+2,"Kisima"\nMaji'
    first = client.post(base, {**data, "name": name}).json()
    client.post(base, {**data, "code": "BH-2", "status": "limited"})
    assert upload(client, base + "boundaries/", area()).status_code == 201
    unit = client.get(base + "boundaries/").json()["results"][0]["unit_id"]
    root = base + first["id"] + "/"
    report = client.post(
        root + "incidents/",
        {
            "category": "leak",
            "findings": "Private note",
            "observed_at": "2025-03-01T00:00:00Z",
        },
    ).json()
    assert (
        client.post(
            root + "work-orders/",
            {
                "priority": "routine",
                "instructions": "Private note",
                "incident_id": report["id"],
            },
        ).status_code
        == 201
    )
    filters = {
        "unit": unit,
        "status": "working",
        "bbox": "36,-2,37,0",
        "incident_status": "reported",
        "repair_status": "requested",
    }

    def fetch(ext, params):
        response = client.get(
            base + "export/" + ext + "/",
            params,
            HTTP_ACCEPT="text/csv" if ext == "csv" else "application/geo+json",
        )
        assert response.status_code == 200
        assert "no-store" in response["Cache-Control"]
        assert (
            response["Content-Disposition"]
            == f'attachment; filename="majinexa-assets.{ext}"'
        )
        assert response["Content-Type"].startswith(
            "text/csv" if ext == "csv" else "application/geo+json"
        )
        content = b"".join(response.streaming_content).decode()
        assert "Private note" not in content
        return (
            list(csv.DictReader(StringIO(content)))
            if ext == "csv"
            else json.loads(content)["features"]
        )

    assert len(client.get(base).json()["results"]) == 1
    for ext in ["csv", "geojson"]:
        assert len(fetch(ext, {})) == 2
        assert fetch(ext, {"status": "down"}) == []
        assert (
            client.get(base + "export/" + ext + "/", {"bbox": "bad"}).status_code == 400
        )
        assert client.get(url(other) + "export/" + ext + "/").status_code == 404
    (row,) = fetch("csv", filters)
    (point,) = fetch("geojson", filters)
    assert row["id"] == point["id"] == first["id"]
    assert row["name"] == "'" + name and point["properties"]["name"] == name
    assert point["geometry"] == {
        "type": "Point",
        "coordinates": [data["longitude"], data["latitude"]],
    }
    assert set(row) == {
        "id",
        "code",
        "name",
        "kind",
        "status",
        "longitude",
        "latitude",
        "updated_at",
    }
    assert set(point["properties"]) == {"name", "kind", "code", "status", "updated_at"}
    client.force_login(viewer)
    Membership.objects.create(organization=other, user=viewer, role="manager")
    for ext in ["csv", "geojson"]:
        assert client.get(base + "export/" + ext + "/").status_code == 404
        assert (
            client.get(url(other) + "export/" + ext + "/", {"unit": unit}).status_code
            == 404
        )


def test_publication_controls(client, team):
    from datetime import timedelta
    from io import StringIO

    from django.core.management import call_command
    from django.core.management.base import CommandError
    from django.utils import timezone

    from .models import Publication

    org, other, viewer = team
    base = url(org)
    manager = User.objects.get(username="lead")
    client.post(base, data)
    Asset.objects.create(
        organization=other,
        location=Asset.objects.get().location,
        code="OTHER",
        status="working",
    )

    def operate(*args, scope=org):
        call_command("publication", str(scope.pk), *args, stdout=StringIO())

    operate("prepare", "--terms", "Synthetic only", "--attribution", "Test team")
    snapshot = Publication.objects.get()
    key = str(snapshot.pk)
    endpoint = base + "publications/" + key + "/"
    assert "publication_id" not in client.get(base).json()
    assert client.get(endpoint).status_code == 404
    approve = ("approve", key, "--decision", "private-reference", "--expires")
    with pytest.raises(CommandError):
        operate(*approve, "2000-01-01T00:00:00Z")
    expiry = timezone.now() + timedelta(hours=1)
    with pytest.raises(CommandError):
        operate(*approve, expiry.isoformat(), scope=other)
    operate(*approve, expiry.isoformat())
    Asset.objects.filter(organization=org).update(status="down")
    assert client.get(base + "?status=down").json()["publication_id"] == key
    response = client.get(endpoint)
    assert "no-store" in response["Cache-Control"]
    assert "attachment" in response["Content-Disposition"]
    assert set(response.json()) == {
        "id",
        "captured_at",
        "status_counts",
        "terms",
        "attribution",
    }
    assert response.json()["status_counts"] == {
        "working": 1,
        "limited": 0,
        "down": 0,
        "unknown": 0,
    }
    Membership.objects.create(user=manager, organization=other, role="manager")
    assert client.get(url(other) + "publications/" + key + "/").status_code == 404
    client.force_login(viewer)
    assert "publication_id" not in client.get(base).json()
    assert client.get(endpoint).status_code == 404
    client.logout()
    assert client.get(endpoint).status_code == 403
    client.force_login(manager)
    Membership.objects.filter(organization=org, user=manager).update(role="viewer")
    assert client.get(endpoint).status_code == 404
    Membership.objects.filter(organization=org, user=manager).update(role="manager")
    with patch("registry.api.timezone.now", return_value=expiry):
        assert client.get(endpoint).status_code == 404
    operate("withdraw", key, "--reason", "Correction")
    assert client.get(endpoint).status_code == 404
    assert "publication_id" not in client.get(base).json()
    with pytest.raises(CommandError):
        operate(*approve, expiry.isoformat())


@pytest.mark.django_db(transaction=True)
def test_portable_archive(client, team):
    import json
    from io import BytesIO
    from zipfile import ZipFile

    from accounts.models import AdministrativeUnit
    from django.contrib.gis.geos import MultiPolygon, Polygon
    from django.utils import timezone

    from .models import (
        Assignment,
        Boundary,
        Incident,
        IncidentUpdate,
        Inspection,
        RepairUpdate,
        WorkOrder,
    )

    org, other, viewer = team
    manager = User.objects.get(username="lead")
    endpoint = url(org) + "portable/"
    assert client.get(url(other) + "portable/").status_code == 404
    assert client.get(endpoint + "?status=down").status_code == 400
    client.post(url(org), data)
    asset = Asset.objects.get()
    foreign = Asset.objects.create(
        organization=other, location=asset.location, code="PRIVATE", status="down"
    )
    incident = Incident.objects.create(
        asset=asset, reporter=manager, observed_at=timezone.now(), category="leak"
    )
    IncidentUpdate.objects.create(
        incident=incident, actor=manager, revision=1, status="resolved", note="test"
    )
    Inspection.objects.create(
        asset=asset,
        inspector=manager,
        observed_at=timezone.now(),
        condition="fair",
        flow_lpm=0,
        findings="Maji\n✓",
    )
    order = WorkOrder.objects.create(
        asset=asset, incident=incident, created_by=manager, priority="urgent"
    )
    Assignment.objects.create(
        order=order,
        actor=manager,
        recipient_id=viewer.pk,
        revision=1,
        reason="private staff reason",
    )
    RepairUpdate.objects.create(
        order=order, actor=manager, assignment_revision=1, revision=1, status="blocked"
    )
    unit = AdministrativeUnit.objects.create(
        organization=org, created_by=manager, code="north"
    )
    Boundary.objects.create(
        unit=unit,
        imported_by=manager,
        geometry=MultiPolygon(Polygon.from_bbox((36, -2, 37, 0)), srid=4326),
    )
    response = client.get(endpoint, HTTP_ACCEPT="application/zip")
    assert "no-store" in response["Cache-Control"]
    assert response["Content-Type"] == "application/zip"
    with ZipFile(BytesIO(b"".join(response.streaming_content))) as archive:
        manifest = json.loads(archive.read("manifest.json"))
        assert manifest["organization_id"] == str(org.pk)
        assert manifest["version"] == 1
        assert len(manifest["counts"]) == 10
        rows = {}
        for name, count in manifest["counts"].items():
            lines = archive.read(name).splitlines()
            assert len(lines) == count == 1
            rows[name] = json.loads(lines[0])
        for excluded in (manager.pk, viewer.pk, foreign.pk, "private staff reason"):
            assert str(excluded) not in json.dumps(rows)
        assert rows["assets.jsonl"]["location"]["coordinates"] == [36.81, -1.29]
        assert rows["inspections.jsonl"]["flow_lpm"] == "0.000"
        assert rows["inspections.jsonl"]["pressure_kpa"] is None
        assert rows["inspections.jsonl"]["findings"] == "Maji\n✓"
        assert rows["work_orders.jsonl"]["incident_id"] == incident.pk
        assert rows["repair_updates.jsonl"]["order_id"] == order.pk
        assert rows["boundaries.jsonl"]["unit_id"] == str(unit.pk)
    unit.parent = AdministrativeUnit.objects.create(
        organization=other, created_by=manager, code="south"
    )
    unit.save()
    assert client.get(endpoint).status_code == 400
    Membership.objects.filter(user=manager).delete()
    assert client.get(endpoint).status_code == 404
    client.force_login(viewer)
    assert client.get(endpoint).status_code == 404
    client.logout()
    assert client.get(endpoint).status_code == 403


def test_live_role_changes_isolate_draft_replay_and_history(client, team):
    from uuid import uuid4

    from django.test import Client

    org, other, member = team
    manager = Membership.objects.get(organization=org, role="manager").user
    Membership.objects.create(organization=other, user=member, role="manager")
    root = f"/api/v1/organizations/{org.pk}/"
    roster = root + "memberships/"
    events = root + "membership-events/"
    grant = Membership.objects.get(organization=org, user=member)
    session = Client()
    session.force_login(member)

    def change_role(grant_id, role):
        response = client.patch(
            f"{roster}{grant_id}/", {"role": role}, content_type="application/json"
        )
        assert response.status_code == 200
        return response.json()["id"]

    promoted = change_role(grant.pk, "manager")
    assert change_role(promoted, "manager") == promoted
    headers = {
        "X-Draft-Owner": str(member.pk),
        "Idempotency-Key": str(uuid4()),
    }
    base = url(org)
    protected = [roster, events, base + "draft-key/", base + "export/csv/"]
    for path in protected:
        assert session.get(path).status_code == 200
    assert session.post(base, data, headers=headers).status_code == 201
    assert session.post(base, data, headers=headers)["Idempotency-Replayed"] == "true"

    demoted = change_role(promoted, "viewer")
    assert client.delete(f"{roster}{promoted}/").status_code == 404
    assert session.get(base).json()["count"] == 1

    def check_manager_access_removed():
        for path in protected:
            assert session.get(path).status_code == 404
        assert session.post(base, data, headers=headers).status_code == 403
        assert session.post(base, {**data, "code": "new"}).status_code == 403
        assert session.get(url(other) + "draft-key/").status_code == 200
        assert session.get(url(other)).json()["count"] == 0

    check_manager_access_removed()
    assert client.delete(f"{roster}{demoted}/").status_code == 204
    assert session.get(base).status_code == 404
    check_manager_access_removed()
    assert Asset.objects.count() == 1
    assert (
        session.get(f"/api/v1/organizations/{other.pk}/membership-events/").json()[
            "count"
        ]
        == 0
    )

    history = client.get(events).json()["results"]
    assert [(row["action"], row["role"]) for row in reversed(history)] == [
        ("revoke", "viewer"),
        ("grant", "manager"),
        ("revoke", "manager"),
        ("grant", "viewer"),
        ("revoke", "viewer"),
    ]
    for row in history:
        assert row["actor_id"] == str(manager.pk)
        assert row["recipient_id"] == str(member.pk)


@pytest.mark.parametrize("resource", ["registration", "inspections", "incidents"])
def test_delayed_draft_replay_keeps_original_receipt(client, team, resource):
    from datetime import UTC, datetime
    from uuid import uuid4

    from .models import WriteReceipt

    org, _, _ = team
    path = url(org)
    payload = data
    if resource != "registration":
        asset = client.post(path, data).json()
        path += f"{asset['id']}/{resource}/"
        classification = (
            {"condition": "poor"} if resource == "inspections" else {"category": "leak"}
        )
        payload = {
            **classification,
            "findings": "Leak",
            "observed_at": "2024-01-01T12:00:00Z",
        }
    headers = {
        "Idempotency-Key": str(uuid4()),
        "X-Draft-Owner": str(User.objects.get(username="lead").pk),
    }
    first = client.post(path, payload, headers=headers)
    assert first.status_code == 201
    original = datetime(2024, 1, 2, tzinfo=UTC)
    WriteReceipt.objects.filter(key=headers["Idempotency-Key"]).update(
        created_at=original
    )
    replay = client.post(path, payload, headers=headers)
    assert replay.status_code == 201
    assert replay["Idempotency-Replayed"] == "true"
    assert replay.json() == first.json()
    assert client.get(path).json()["count"] == 1
    assert WriteReceipt.objects.get().created_at == original
