import json
from pathlib import Path

import pytest
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

from app.core.config import get_settings
from app.main import create_app


@pytest.mark.parametrize("code", ["ozon", "wb"])
def test_import_retry_correction_and_rollback(
    migrated: Config, tmp_path: Path, monkeypatch: pytest.MonkeyPatch, code: str
) -> None:
    original = get_settings().mock_api_dir / f"{code}.json"
    data = json.loads(original.read_text())
    path = tmp_path / original.name
    path.write_text(json.dumps(data))
    monkeypatch.setenv("EXPIM_MOCK_API_DIR", str(tmp_path))
    get_settings.cache_clear()
    url = f"/api/v1/integrations/{code}/sync"
    with TestClient(create_app()) as client:
        assert client.post(url).json() == {"received": 1, "inserted": 1, "updated": 0, "skipped": 0}
        assert client.post(url).json()["skipped"] == 1
        data[0]["unit_price"] = 1800
        path.write_text(json.dumps(data))
        assert client.post(url).json()["updated"] == 1
        assert client.get("/api/v1/sales/4").json()["revenue"] == 1800
        data[0]["qty"] = 100
        path.write_text(json.dumps(data))
        assert client.post(url).status_code == 422
        assert client.get("/api/v1/sales/4").json()["qty"] == 1
        engine = create_engine(get_settings().database_url)
        with engine.connect() as db:
            assert db.scalar(text("SELECT count(*) FROM raw_api_events")) == 2
        engine.dispose()
