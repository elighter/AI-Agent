import pytest
from httpx import ASGITransport, AsyncClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
async def setup_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.mark.asyncio
async def test_health():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}


@pytest.mark.asyncio
async def test_create_and_get_user():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.post("/api/users", json={
            "name": "Test User",
            "role": "IT Manager",
            "english_level": "intermediate",
        })
        assert resp.status_code == 200
        user = resp.json()
        assert user["name"] == "Test User"
        assert user["role"] == "IT Manager"

        resp2 = await client.get(f"/api/users/{user['id']}")
        assert resp2.status_code == 200
        assert resp2.json()["name"] == "Test User"


@pytest.mark.asyncio
async def test_create_meeting():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        user_resp = await client.post("/api/users", json={"name": "Test User"})
        user_id = user_resp.json()["id"]

        resp = await client.post("/api/meetings", json={
            "user_id": user_id,
            "title": "Weekly IT Sync",
            "meeting_type": "international_it_group",
            "agenda": [{"topic": "Infrastructure update", "duration": 10}],
        })
        assert resp.status_code == 200
        meeting = resp.json()
        assert meeting["title"] == "Weekly IT Sync"


@pytest.mark.asyncio
async def test_mock_templates():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        resp = await client.get("/api/mock/templates")
        assert resp.status_code == 200
        templates = resp.json()
        assert len(templates) == 4
        keys = [t["key"] for t in templates]
        assert "international_it_group" in keys
        assert "daily_standup" in keys


@pytest.mark.asyncio
async def test_create_mock_session():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        user_resp = await client.post("/api/users", json={"name": "Test User"})
        user_id = user_resp.json()["id"]

        resp = await client.post("/api/mock/sessions", json={
            "user_id": user_id,
            "template": "daily_standup",
            "difficulty": "easy",
            "title": "Test Standup",
        })
        assert resp.status_code == 200
        session = resp.json()
        assert session["template"] == "daily_standup"
        assert session["difficulty"] == "easy"
        assert session["status"] == "pending"
