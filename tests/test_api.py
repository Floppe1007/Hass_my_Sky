import json
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from aiohttp.test_utils import make_mocked_request


def make_entry(persons=None, weather_entity="weather.home", media_folder="fotos"):
    entry = MagicMock()
    entry.data = {
        "persons": persons or [
            {"id": "mama", "name": "Mama", "color": "#3b82f6",
             "avatar": "👩", "calendar_entity": "calendar.mama"}
        ],
        "weather_entity": weather_entity,
        "media_folder": media_folder,
    }
    return entry


@pytest.mark.asyncio
async def test_config_view_returns_persons_and_weather(mock_hass, patched_store):
    from custom_components.familienkalender.api import FamilienkalenderConfigView
    entry = make_entry()
    view = FamilienkalenderConfigView(entry)
    request = make_mocked_request("GET", "/api/familienkalender/config")
    response = await view.get(request)
    data = json.loads(response.body)
    assert data["weather_entity"] == "weather.home"
    assert data["persons"][0]["id"] == "mama"


@pytest.mark.asyncio
async def test_weather_view_returns_temperature_and_condition(mock_hass, patched_store):
    from custom_components.familienkalender.api import FamilienkalenderWeatherView
    state = MagicMock()
    state.state = "sunny"
    state.attributes = {"temperature": 22}
    mock_hass.states.get.return_value = state
    entry = make_entry()
    view = FamilienkalenderWeatherView(mock_hass, entry)
    request = make_mocked_request("GET", "/api/familienkalender/weather")
    response = await view.get(request)
    data = json.loads(response.body)
    assert data["temperature"] == 22
    assert data["condition"] == "sunny"


@pytest.mark.asyncio
async def test_chores_get_returns_list(mock_hass, patched_store):
    from custom_components.familienkalender.storage import ChoreStorage
    from custom_components.familienkalender.api import FamilienkalenderChoresView
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    await storage.async_add("mama", "Test")
    view = FamilienkalenderChoresView(storage)
    request = make_mocked_request("GET", "/api/familienkalender/chores")
    response = await view.get(request)
    data = json.loads(response.body)
    assert len(data) == 1
    assert data[0]["title"] == "Test"


@pytest.mark.asyncio
async def test_chore_detail_patch_toggles(mock_hass, patched_store):
    from custom_components.familienkalender.storage import ChoreStorage
    from custom_components.familienkalender.api import FamilienkalenderChoreDetailView
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    chore = await storage.async_add("papa", "Müll")
    view = FamilienkalenderChoreDetailView(storage)
    request = make_mocked_request("PATCH", f"/api/familienkalender/chores/{chore['id']}")
    response = await view.patch(request, chore["id"])
    data = json.loads(response.body)
    assert data["completed"] is True


@pytest.mark.asyncio
async def test_chore_detail_delete_returns_204(mock_hass, patched_store):
    from custom_components.familienkalender.storage import ChoreStorage
    from custom_components.familienkalender.api import FamilienkalenderChoreDetailView
    storage = ChoreStorage(mock_hass)
    await storage.async_load()
    chore = await storage.async_add("emma", "Zimmer")
    view = FamilienkalenderChoreDetailView(storage)
    request = make_mocked_request("DELETE", f"/api/familienkalender/chores/{chore['id']}")
    response = await view.delete(request, chore["id"])
    assert response.status == 204
