from fastapi.testclient import TestClient

from app.main import create_app


def test_backend_starts_and_answers(tmp_path):
    with TestClient(create_app(tmp_path / "test.db")) as client:
        response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
