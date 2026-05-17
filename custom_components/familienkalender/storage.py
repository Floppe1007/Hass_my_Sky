from __future__ import annotations
import uuid
from datetime import datetime, timezone
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

STORAGE_KEY = "familienkalender_chores"
STORAGE_VERSION = 1


class ChoreStorage:
    def __init__(self, hass: HomeAssistant) -> None:
        self._store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._data: dict[str, dict] = {}

    async def async_load(self) -> None:
        data = await self._store.async_load()
        self._data = data or {}

    def get_all(self) -> list[dict]:
        return list(self._data.values())

    async def async_add(self, person_id: str, title: str) -> dict:
        chore = {
            "id": str(uuid.uuid4()),
            "person_id": person_id,
            "title": title,
            "completed": False,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self._data[chore["id"]] = chore
        await self._store.async_save(self._data)
        return chore

    async def async_toggle(self, chore_id: str) -> dict | None:
        if chore_id not in self._data:
            return None
        self._data[chore_id]["completed"] = not self._data[chore_id]["completed"]
        await self._store.async_save(self._data)
        return self._data[chore_id]

    async def async_delete(self, chore_id: str) -> bool:
        if chore_id not in self._data:
            return False
        del self._data[chore_id]
        await self._store.async_save(self._data)
        return True
