import pytest
from accounts.models import User


@pytest.mark.django_db
def test_reference_requires_session(client):
    paths = ["/api/docs/", "/api/redoc/", "/api/schema/"]
    for path in paths[:2]:
        response = client.get(path)
        assert response.status_code == 302
        assert response.url == "/?next=" + path
        assert "no-store" in response["Cache-Control"]
    assert client.get(paths[2]).status_code == 403
    client.force_login(User.objects.create_user(username="reader"))
    for path in paths:
        response = client.get(path)
        assert response.status_code == 200
        assert "no-store" in response["Cache-Control"]
        if path == "/api/schema/":
            assert response.content.startswith(b"openapi:")
            assert "filename=" in response["Content-Disposition"]
        else:
            assert b"/api/schema/" in response.content
            assert b"/api/static/drf_spectacular_sidecar/" in response.content
            assert b"fonts.googleapis" not in response.content
    schema = client.get("/api/schema/?format=json").json()
    assert "/api/v1/organizations/" in schema["paths"]
    assert (
        schema["paths"]["/api/v1/organizations/"]["get"]["operationId"]
        == "organizations_list"
    )
    assert all(p.startswith("/api/v1/") for p in schema["paths"])
    assert client.post("/api/docs/").status_code == 405
    client.logout()
    assert client.get("/api/schema/?format=json").status_code == 403


@pytest.mark.parametrize(
    "asset",
    [
        "swagger-ui-dist/swagger-ui.css",
        "swagger-ui-dist/swagger-ui-bundle.js",
        "swagger-ui-dist/swagger-ui-standalone-preset.js",
        "swagger-ui-dist/favicon-32x32.png",
        "redoc/bundles/redoc.standalone.js",
    ],
)
def test_packaged_viewer_files(client, asset):
    response = client.get("/api/static/drf_spectacular_sidecar/" + asset)
    assert response.status_code == 200
    assert int(response["Content-Length"]) > 0
    assert sum(map(len, response.streaming_content)) == int(response["Content-Length"])
