import runpy
from pathlib import Path
from shutil import copyfile

import pytest
from django.core.exceptions import ImproperlyConfigured


def test_root_dotenv(tmp_path, monkeypatch):
    settings = tmp_path / "backend" / "config" / "settings.py"
    settings.parent.mkdir(parents=True)
    copyfile(Path(__file__).parent / "config" / "settings.py", settings)
    monkeypatch.chdir(settings.parent.parent)
    monkeypatch.delenv("DB_PORT", raising=False)
    monkeypatch.setenv("POSTGRES_PASSWORD", "exported")
    monkeypatch.delenv("DJANGO_SECRET_KEY", raising=False)
    with pytest.raises(ImproperlyConfigured, match="DJANGO_SECRET_KEY"):
        runpy.run_path(str(settings))
    (tmp_path / ".env").write_text(
        "DJANGO_SECRET_KEY='local test'\nPOSTGRES_PASSWORD=file\nDB_PORT=55437\n"
    )
    config = runpy.run_path(str(settings))
    assert config["SECRET_KEY"] == "local test"
    assert config["DATABASES"]["default"]["PASSWORD"] == "exported"
    assert config["DATABASES"]["default"]["PORT"] == "55437"
    (tmp_path / ".env").unlink()
    monkeypatch.setenv("DJANGO_SECRET_KEY", "environment only")
    assert runpy.run_path(str(settings))["SECRET_KEY"] == "environment only"
