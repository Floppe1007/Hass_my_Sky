from __future__ import annotations
import json
import mimetypes
from pathlib import Path
from datetime import datetime, timedelta, timezone

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant

from .storage import ChoreStorage


class FamilienkalenderConfigView(HomeAssistantView):
    url = "/api/familienkalender/config"
    name = "api:familienkalender:config"
    requires_auth = False

    def __init__(self, entry) -> None:
        self._entry = entry

    async def get(self, request: web.Request) -> web.Response:
        data = {
            "persons": self._entry.data.get("persons", []),
            "weather_entity": self._entry.data.get("weather_entity", ""),
        }
        return web.Response(content_type="application/json", body=json.dumps(data).encode())


class FamilienkalenderCalendarView(HomeAssistantView):
    url = "/api/familienkalender/calendar/{entity_id}"
    name = "api:familienkalender:calendar"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass

    async def get(self, request: web.Request, entity_id: str) -> web.Response:
        start = datetime.now(timezone.utc)
        end = start + timedelta(days=7)

        try:
            component = self._hass.data.get("calendar")
            if component is None:
                return web.Response(content_type="application/json", body=b"[]")
            entity = component.get_entity(entity_id)
            if entity is None:
                return web.Response(content_type="application/json", body=b"[]")
            events = await entity.async_get_events(self._hass, start, end)
            result = [
                {
                    "summary": e.summary,
                    "start": {"dateTime": e.start.isoformat()},
                    "end": {"dateTime": e.end.isoformat()},
                }
                for e in events
            ]
            return web.Response(content_type="application/json", body=json.dumps(result).encode())
        except Exception:
            return web.Response(content_type="application/json", body=b"[]")


class FamilienkalenderWeatherView(HomeAssistantView):
    url = "/api/familienkalender/weather"
    name = "api:familienkalender:weather"
    requires_auth = False

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self._hass = hass
        self._entry = entry

    async def get(self, request: web.Request) -> web.Response:
        entity_id = self._entry.data.get("weather_entity", "")
        state = self._hass.states.get(entity_id)
        if state is None:
            return web.Response(status=404)
        data = {
            "temperature": state.attributes.get("temperature"),
            "condition": state.state,
        }
        return web.Response(content_type="application/json", body=json.dumps(data).encode())


class FamilienkalenderChoresView(HomeAssistantView):
    url = "/api/familienkalender/chores"
    name = "api:familienkalender:chores"
    requires_auth = False

    def __init__(self, storage: ChoreStorage) -> None:
        self._storage = storage

    async def get(self, request: web.Request) -> web.Response:
        return web.Response(
            content_type="application/json",
            body=json.dumps(self._storage.get_all()).encode(),
        )

    async def post(self, request: web.Request) -> web.Response:
        body = await request.json()
        chore = await self._storage.async_add(
            person_id=body["person_id"],
            title=body["title"],
        )
        return web.Response(
            status=201,
            content_type="application/json",
            body=json.dumps(chore).encode(),
        )


class FamilienkalenderChoreDetailView(HomeAssistantView):
    url = "/api/familienkalender/chores/{chore_id}"
    name = "api:familienkalender:chore_detail"
    requires_auth = False

    def __init__(self, storage: ChoreStorage) -> None:
        self._storage = storage

    async def patch(self, request: web.Request, chore_id: str) -> web.Response:
        chore = await self._storage.async_toggle(chore_id)
        if chore is None:
            return web.Response(status=404)
        return web.Response(content_type="application/json", body=json.dumps(chore).encode())

    async def delete(self, request: web.Request, chore_id: str) -> web.Response:
        ok = await self._storage.async_delete(chore_id)
        if not ok:
            return web.Response(status=404)
        return web.Response(status=204)


class FamilienkalenderMediaView(HomeAssistantView):
    url = "/api/familienkalender/media"
    name = "api:familienkalender:media"
    requires_auth = False

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self._hass = hass
        self._entry = entry

    async def get(self, request: web.Request) -> web.Response:
        folder = self._entry.data.get("media_folder", "")
        base = self._hass.config.media_dirs.get("local", "")
        media_path = Path(base) / folder
        if not media_path.exists():
            return web.Response(content_type="application/json", body=b"[]")
        files = sorted(
            f.name
            for f in media_path.iterdir()
            if f.suffix.lower() in {".jpg", ".jpeg", ".png"}
        )
        return web.Response(content_type="application/json", body=json.dumps(files).encode())


class FamilienkalenderMediaFileView(HomeAssistantView):
    url = "/api/familienkalender/media/{filename}"
    name = "api:familienkalender:media_file"
    requires_auth = False

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self._hass = hass
        self._entry = entry

    async def get(self, request: web.Request, filename: str) -> web.Response:
        folder = self._entry.data.get("media_folder", "")
        base = self._hass.config.media_dirs.get("local", "")
        media_path = Path(base) / folder / filename
        if not media_path.exists() or media_path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
            return web.Response(status=404)
        content_type, _ = mimetypes.guess_type(str(media_path))
        return web.FileResponse(
            media_path,
            headers={"Content-Type": content_type or "image/jpeg"},
        )
