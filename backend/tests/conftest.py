import pytest
from fastapi.testclient import TestClient
from app.main import application


@pytest.fixture
def client():
    with TestClient(application) as test_client:
        yield test_client
