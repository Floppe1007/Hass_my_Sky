import pytest
from unittest.mock import MagicMock
from custom_components.familienkalender.storage import ChoreStorage


@pytest.mark.asyncio
async def test_add_chore_returns_correct_shape(mock_hass, patched_store):
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    chore = await storage.async_add("mama", "Wäsche machen")
    assert chore["person_id"] == "mama"
    assert chore["title"] == "Wäsche machen"
    assert chore["completed"] is False
    assert "id" in chore
    assert "created_at" in chore


@pytest.mark.asyncio
async def test_toggle_chore_flips_completed(mock_hass, patched_store):
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    chore = await storage.async_add("papa", "Müll raus")
    toggled = await storage.async_toggle(chore["id"])
    assert toggled["completed"] is True
    toggled_back = await storage.async_toggle(chore["id"])
    assert toggled_back["completed"] is False


@pytest.mark.asyncio
async def test_delete_chore_removes_it(mock_hass, patched_store):
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    chore = await storage.async_add("emma", "Zimmer aufräumen")
    assert len(storage.get_all()) == 1
    ok = await storage.async_delete(chore["id"])
    assert ok is True
    assert storage.get_all() == []


@pytest.mark.asyncio
async def test_toggle_nonexistent_returns_none(mock_hass, patched_store):
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    result = await storage.async_toggle("nonexistent-id")
    assert result is None


@pytest.mark.asyncio
async def test_get_all_returns_all_chores(mock_hass, patched_store):
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    await storage.async_add("mama", "A")
    await storage.async_add("papa", "B")
    assert len(storage.get_all()) == 2
