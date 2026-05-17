from __future__ import annotations
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import DOMAIN
from .storage import ChoreStorage
from .api import (
    FamilienkalenderConfigView,
    FamilienkalenderCalendarView,
    FamilienkalenderWeatherView,
    FamilienkalenderChoresView,
    FamilienkalenderChoreDetailView,
    FamilienkalenderMediaView,
    FamilienkalenderMediaFileView,
)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    frontend_dir = Path(__file__).parent / "frontend"

    hass.http.register_static_path(
        "/familienkalender",
        str(frontend_dir),
        cache_headers=True,
    )

    hass.components.frontend.async_register_built_in_panel(
        "iframe",
        "Familienkalender",
        sidebar_icon="mdi:calendar-heart",
        sidebar_title="Familienkalender",
        config={"url": "/familienkalender/index.html"},
        require_admin=False,
    )

    storage = ChoreStorage(hass)
    await storage.async_load()
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = storage

    hass.http.register_view(FamilienkalenderConfigView(entry))
    hass.http.register_view(FamilienkalenderCalendarView(hass))
    hass.http.register_view(FamilienkalenderWeatherView(hass, entry))
    hass.http.register_view(FamilienkalenderChoresView(storage))
    hass.http.register_view(FamilienkalenderChoreDetailView(storage))
    hass.http.register_view(FamilienkalenderMediaView(hass, entry))
    hass.http.register_view(FamilienkalenderMediaFileView(hass, entry))

    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data[DOMAIN].pop(entry.entry_id)
    return True
