# Familienkalender HA Integration — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a HACS-installable Home Assistant custom integration that displays a MySkylight-style family calendar (landscape tablet, 2–3 persons, family columns layout) as an iframe panel in HA's sidebar.

**Architecture:** Python `custom_components/familienkalender/` handles config flow, chores storage (HA Store), and HTTP API views (require_auth=False) that proxy HA calendar/weather data. A Next.js static export in `frontend/` is served by the integration at `/familienkalender/` and embedded as an iframe panel.

**Tech Stack:** Python 3.11+, Home Assistant 2023.0+, Next.js 16, TypeScript, Tailwind CSS, shadcn/ui, pytest, pytest-asyncio, Jest, React Testing Library

**Spec:** `docs/superpowers/specs/2026-05-17-familienkalender-ha-design.md`

---

## File Map

| File | Responsibility |
|---|---|
| `hacs.json` | HACS integration metadata |
| `custom_components/familienkalender/manifest.json` | HA integration manifest |
| `custom_components/familienkalender/const.py` | Domain constant + config keys |
| `custom_components/familienkalender/storage.py` | Chores CRUD via HA Store |
| `custom_components/familienkalender/api.py` | All aiohttp HTTP views |
| `custom_components/familienkalender/config_flow.py` | HA UI setup wizard |
| `custom_components/familienkalender/__init__.py` | Entry setup: panel + static path + views |
| `custom_components/familienkalender/frontend/` | Built Next.js output (committed) |
| `tests/conftest.py` | Pytest fixtures (mock hass, mock store) |
| `tests/test_storage.py` | Storage unit tests |
| `tests/test_api.py` | API view unit tests |
| `frontend/src/lib/types.ts` | Shared TypeScript types |
| `frontend/src/lib/ha-api.ts` | All fetch calls to /api/familienkalender/* |
| `frontend/src/components/WeatherBar.tsx` | Clock + date + weather display |
| `frontend/src/components/EventCard.tsx` | Single calendar event |
| `frontend/src/components/ChoreItem.tsx` | Chore row: tap to toggle, long-press to delete |
| `frontend/src/components/FamilyColumn.tsx` | One person's column: events + chores + add |
| `frontend/src/components/PhotoBackground.tsx` | Rotating photo backdrop |
| `frontend/src/app/page.tsx` | Root layout: WeatherBar + columns + background |
| `frontend/next.config.ts` | Static export + basePath |

---

### Task 1: Repository setup

**Files:**
- Create: `hacs.json`
- Create: `.gitignore`
- Create: `custom_components/familienkalender/frontend/.gitkeep`
- Create: `tests/__init__.py`

- [ ] **Step 1: Copy starter kit into frontend/**

```bash
cp -r /home/florianheuser/Downloads/ai-coding-starter-kit-main/ai-coding-starter-kit-main /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
```

- [ ] **Step 2: Create directory structure**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
mkdir -p custom_components/familienkalender/frontend
mkdir -p tests
touch custom_components/familienkalender/frontend/.gitkeep
touch tests/__init__.py
```

- [ ] **Step 3: Create hacs.json**

```json
{
  "name": "Familienkalender",
  "homeassistant": "2023.0.0"
}
```
Save to `hacs.json`.

- [ ] **Step 4: Create .gitignore**

```
__pycache__/
*.pyc
.pytest_cache/
frontend/node_modules/
frontend/.next/
frontend/out/
.env.local
.superpowers/
```
Save to `.gitignore`.

- [ ] **Step 5: Init git and commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git init
git add hacs.json .gitignore custom_components/ tests/ docs/
git commit -m "chore: initial repo structure"
```

---

### Task 2: Python constants and manifest

**Files:**
- Create: `custom_components/familienkalender/const.py`
- Create: `custom_components/familienkalender/manifest.json`
- Create: `custom_components/familienkalender/__init__.py` (stub)

- [ ] **Step 1: Create const.py**

```python
DOMAIN = "familienkalender"
CONF_PERSONS = "persons"
CONF_WEATHER_ENTITY = "weather_entity"
CONF_MEDIA_FOLDER = "media_folder"
```
Save to `custom_components/familienkalender/const.py`.

- [ ] **Step 2: Create manifest.json**

```json
{
  "domain": "familienkalender",
  "name": "Familienkalender",
  "version": "1.0.0",
  "config_flow": true,
  "documentation": "https://github.com/YOUR_REPO",
  "requirements": [],
  "dependencies": ["frontend"],
  "codeowners": [],
  "iot_class": "local_polling"
}
```
Save to `custom_components/familienkalender/manifest.json`.

- [ ] **Step 3: Create stub __init__.py**

```python
from __future__ import annotations
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from .const import DOMAIN


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True
```
Save to `custom_components/familienkalender/__init__.py`.

- [ ] **Step 4: Commit**

```bash
git add custom_components/familienkalender/
git commit -m "feat: add manifest, const, stub __init__"
```

---

### Task 3: Chores storage layer (TDD)

**Files:**
- Create: `custom_components/familienkalender/storage.py`
- Create: `tests/conftest.py`
- Create: `tests/test_storage.py`

- [ ] **Step 1: Install test dependencies**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
pip install pytest pytest-asyncio homeassistant --quiet 2>/dev/null || pip install pytest pytest-asyncio --quiet
```

- [ ] **Step 2: Create conftest.py**

```python
import pytest
from unittest.mock import AsyncMock, MagicMock, patch


@pytest.fixture
def mock_hass():
    hass = MagicMock()
    hass.config.media_dirs = {"local": "/tmp/test_media"}
    hass.states = MagicMock()
    return hass


@pytest.fixture
def patched_store():
    with patch("custom_components.familienkalender.storage.Store") as MockStore:
        instance = MockStore.return_value
        instance.async_load = AsyncMock(return_value=None)
        instance.async_save = AsyncMock()
        yield instance
```
Save to `tests/conftest.py`.

- [ ] **Step 3: Write failing tests**

```python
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
```
Save to `tests/test_storage.py`.

- [ ] **Step 4: Run tests — expect FAIL**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
python -m pytest tests/test_storage.py -v 2>&1 | head -20
```
Expected: `ModuleNotFoundError` or `ImportError` for `ChoreStorage`.

- [ ] **Step 5: Implement storage.py**

```python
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
```
Save to `custom_components/familienkalender/storage.py`.

- [ ] **Step 6: Run tests — expect PASS**

```bash
python -m pytest tests/test_storage.py -v
```
Expected: 5 passed.

- [ ] **Step 7: Commit**

```bash
git add custom_components/familienkalender/storage.py tests/
git commit -m "feat: chore storage layer with tests"
```

---

### Task 4: API views — config, weather, chores (TDD)

**Files:**
- Create: `custom_components/familienkalender/api.py`
- Create: `tests/test_api.py`

- [ ] **Step 1: Write failing tests for config + weather + chores views**

```python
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
```
Save to `tests/test_api.py`.

- [ ] **Step 2: Run — expect FAIL**

```bash
python -m pytest tests/test_api.py -v 2>&1 | head -20
```
Expected: `ImportError` for api module.

- [ ] **Step 3: Implement api.py**

```python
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
        return web.Response(content_type="application/json", body=json.dumps(data))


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
                return web.Response(content_type="application/json", body="[]")
            entity = component.get_entity(entity_id)
            if entity is None:
                return web.Response(content_type="application/json", body="[]")
            events = await entity.async_get_events(self._hass, start, end)
            result = [
                {
                    "summary": e.summary,
                    "start": {"dateTime": e.start.isoformat()},
                    "end": {"dateTime": e.end.isoformat()},
                }
                for e in events
            ]
            return web.Response(content_type="application/json", body=json.dumps(result))
        except Exception:
            return web.Response(content_type="application/json", body="[]")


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
        return web.Response(content_type="application/json", body=json.dumps(data))


class FamilienkalenderChoresView(HomeAssistantView):
    url = "/api/familienkalender/chores"
    name = "api:familienkalender:chores"
    requires_auth = False

    def __init__(self, storage: ChoreStorage) -> None:
        self._storage = storage

    async def get(self, request: web.Request) -> web.Response:
        return web.Response(
            content_type="application/json",
            body=json.dumps(self._storage.get_all()),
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
            body=json.dumps(chore),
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
        return web.Response(content_type="application/json", body=json.dumps(chore))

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
            return web.Response(content_type="application/json", body="[]")
        files = sorted(
            f.name
            for f in media_path.iterdir()
            if f.suffix.lower() in {".jpg", ".jpeg", ".png"}
        )
        return web.Response(content_type="application/json", body=json.dumps(files))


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
```
Save to `custom_components/familienkalender/api.py`.

- [ ] **Step 4: Run tests — expect PASS**

```bash
python -m pytest tests/ -v
```
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add custom_components/familienkalender/api.py tests/test_api.py
git commit -m "feat: API views for config, weather, chores, media"
```

---

### Task 5: Config flow and final __init__.py

**Files:**
- Create: `custom_components/familienkalender/config_flow.py`
- Modify: `custom_components/familienkalender/__init__.py`

- [ ] **Step 1: Create config_flow.py**

```python
from __future__ import annotations
import voluptuous as vol
from homeassistant import config_entries
from .const import DOMAIN

_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"]


class FamilienkalenderConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    def __init__(self) -> None:
        self._persons: list[dict] = []
        self._num_persons = 2
        self._current_person = 0

    async def async_step_user(self, user_input=None):
        if user_input is not None:
            self._num_persons = user_input["num_persons"]
            return await self.async_step_person()
        return self.async_show_form(
            step_id="user",
            data_schema=vol.Schema({vol.Required("num_persons", default=2): vol.In([2, 3])}),
        )

    async def async_step_person(self, user_input=None):
        if user_input is not None:
            self._persons.append({
                "id": user_input["name"].lower().replace(" ", "_"),
                "name": user_input["name"],
                "color": user_input["color"],
                "avatar": user_input["avatar"],
                "calendar_entity": user_input["calendar_entity"],
            })
            self._current_person += 1
            if self._current_person < self._num_persons:
                return await self.async_step_person()
            return await self.async_step_finish()
        return self.async_show_form(
            step_id="person",
            data_schema=vol.Schema({
                vol.Required("name"): str,
                vol.Required("color", default=_COLORS[self._current_person % len(_COLORS)]): str,
                vol.Required("avatar", default="👤"): str,
                vol.Required("calendar_entity"): str,
            }),
            description_placeholders={"person_num": str(self._current_person + 1)},
        )

    async def async_step_finish(self, user_input=None):
        if user_input is not None:
            return self.async_create_entry(
                title="Familienkalender",
                data={
                    "persons": self._persons,
                    "weather_entity": user_input["weather_entity"],
                    "media_folder": user_input["media_folder"],
                },
            )
        return self.async_show_form(
            step_id="finish",
            data_schema=vol.Schema({
                vol.Required("weather_entity", default="weather.home"): str,
                vol.Required("media_folder", default="familienfotos"): str,
            }),
        )
```
Save to `custom_components/familienkalender/config_flow.py`.

- [ ] **Step 2: Replace __init__.py with full implementation**

```python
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
    hass.http.register_view(FamilienkalendarCalendarView(hass))
    hass.http.register_view(FamilienkalenderWeatherView(hass, entry))
    hass.http.register_view(FamilienkalenderChoresView(storage))
    hass.http.register_view(FamilienkalenderChoreDetailView(storage))
    hass.http.register_view(FamilienkalenderMediaView(hass, entry))
    hass.http.register_view(FamilienkalenderMediaFileView(hass, entry))

    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data[DOMAIN].pop(entry.entry_id)
    return True
```
Save to `custom_components/familienkalender/__init__.py`.

- [ ] **Step 3: Run all tests — expect PASS**

```bash
python -m pytest tests/ -v
```

- [ ] **Step 4: Commit**

```bash
git add custom_components/familienkalender/
git commit -m "feat: config flow + complete integration setup"
```

---

### Task 6: Frontend project setup

**Files:**
- Modify: `frontend/next.config.ts`
- Create: `frontend/src/lib/types.ts`
- Modify: `frontend/src/app/globals.css`

- [ ] **Step 1: Install frontend dependencies**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm install
```
Expected: no errors.

- [ ] **Step 2: Replace next.config.ts**

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/familienkalender",
  assetPrefix: "/familienkalender",
  images: { unoptimized: true },
};

export default nextConfig;
```
Save to `frontend/next.config.ts`.

- [ ] **Step 3: Create types.ts**

```typescript
export interface Person {
  id: string;
  name: string;
  color: string;       // hex, e.g. "#3b82f6"
  avatar: string;      // emoji, e.g. "👩"
  calendar_entity: string;
}

export interface CalendarEvent {
  summary: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  personId: string;
}

export interface Chore {
  id: string;
  person_id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

export interface WeatherState {
  temperature: number | null;
  condition: string;
}

export interface AppConfig {
  persons: Person[];
  weather_entity: string;
}
```
Save to `frontend/src/lib/types.ts`.

- [ ] **Step 4: Update globals.css to set full-screen no-scroll body**

Add at the top of `frontend/src/app/globals.css` (after existing @tailwind lines):

```css
html, body {
  height: 100%;
  overflow: hidden;
}
```

- [ ] **Step 5: Verify build runs**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm run build 2>&1 | tail -10
```
Expected: build succeeds (may warn about missing pages — that's fine at this stage).

- [ ] **Step 6: Commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add frontend/
git commit -m "feat: frontend project setup with types and next.config"
```

---

### Task 7: ha-api.ts client (TDD)

**Files:**
- Create: `frontend/src/lib/ha-api.ts`
- Create: `frontend/src/lib/__tests__/ha-api.test.ts`

- [ ] **Step 1: Install Jest + React Testing Library**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom ts-jest @types/jest
```

- [ ] **Step 2: Add jest.config.ts**

```typescript
import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
};

export default config;
```
Save to `frontend/jest.config.ts`.

> Note: `@testing-library/jest-dom` matchers are imported directly in each test file — no global setup file needed.

- [ ] **Step 3: Add test script to package.json**

In `frontend/package.json`, add to `"scripts"`:
```json
"test": "jest",
"test:watch": "jest --watch"
```

- [ ] **Step 4: Write failing tests**

```typescript
// frontend/src/lib/__tests__/ha-api.test.ts
import { fetchConfig, fetchWeather, fetchChores, addChore, toggleChore, deleteChore } from "../ha-api";

const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeEach(() => mockFetch.mockReset());

test("fetchConfig returns parsed config", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ persons: [], weather_entity: "weather.home" }),
  });
  const config = await fetchConfig();
  expect(config.weather_entity).toBe("weather.home");
  expect(mockFetch).toHaveBeenCalledWith("/api/familienkalender/config");
});

test("fetchWeather returns temperature and condition", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ temperature: 22, condition: "sunny" }),
  });
  const weather = await fetchWeather();
  expect(weather.temperature).toBe(22);
  expect(weather.condition).toBe("sunny");
});

test("fetchChores returns array", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => [{ id: "1", title: "Test", completed: false, person_id: "mama", created_at: "" }],
  });
  const chores = await fetchChores();
  expect(chores).toHaveLength(1);
});

test("addChore posts correct body", async () => {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({ id: "new", person_id: "mama", title: "Neu", completed: false, created_at: "" }),
  });
  await addChore("mama", "Neu");
  const [url, opts] = mockFetch.mock.calls[0];
  expect(url).toBe("/api/familienkalender/chores");
  expect(JSON.parse(opts.body)).toEqual({ person_id: "mama", title: "Neu" });
});

test("toggleChore sends PATCH", async () => {
  mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ id: "1", completed: true }) });
  await toggleChore("1");
  expect(mockFetch).toHaveBeenCalledWith("/api/familienkalender/chores/1", { method: "PATCH" });
});

test("deleteChore sends DELETE", async () => {
  mockFetch.mockResolvedValueOnce({ ok: true });
  await deleteChore("1");
  expect(mockFetch).toHaveBeenCalledWith("/api/familienkalender/chores/1", { method: "DELETE" });
});

test("fetchConfig throws on non-ok response", async () => {
  mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });
  await expect(fetchConfig()).rejects.toThrow();
});
```
Save to `frontend/src/lib/__tests__/ha-api.test.ts`.

- [ ] **Step 5: Run — expect FAIL**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm test -- --testPathPattern=ha-api 2>&1 | tail -15
```
Expected: `Cannot find module '../ha-api'`.

- [ ] **Step 6: Implement ha-api.ts**

```typescript
import type { AppConfig, CalendarEvent, Chore, WeatherState } from "./types";

export async function fetchConfig(): Promise<AppConfig> {
  const res = await fetch("/api/familienkalender/config");
  if (!res.ok) throw new Error("Failed to fetch config");
  return res.json();
}

export async function fetchCalendar(entityId: string): Promise<CalendarEvent[]> {
  const res = await fetch(`/api/familienkalender/calendar/${entityId}`);
  if (!res.ok) return [];
  const events: Omit<CalendarEvent, "personId">[] = await res.json();
  return events.map((e) => ({ ...e, personId: entityId }));
}

export async function fetchWeather(): Promise<WeatherState> {
  const res = await fetch("/api/familienkalender/weather");
  if (!res.ok) throw new Error("Failed to fetch weather");
  return res.json();
}

export async function fetchChores(): Promise<Chore[]> {
  const res = await fetch("/api/familienkalender/chores");
  if (!res.ok) throw new Error("Failed to fetch chores");
  return res.json();
}

export async function addChore(personId: string, title: string): Promise<Chore> {
  const res = await fetch("/api/familienkalender/chores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ person_id: personId, title }),
  });
  if (!res.ok) throw new Error("Failed to add chore");
  return res.json();
}

export async function toggleChore(id: string): Promise<Chore> {
  const res = await fetch(`/api/familienkalender/chores/${id}`, { method: "PATCH" });
  if (!res.ok) throw new Error("Failed to toggle chore");
  return res.json();
}

export async function deleteChore(id: string): Promise<void> {
  const res = await fetch(`/api/familienkalender/chores/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete chore");
}

export async function fetchMediaList(): Promise<string[]> {
  const res = await fetch("/api/familienkalender/media");
  if (!res.ok) return [];
  return res.json();
}
```
Save to `frontend/src/lib/ha-api.ts`.

- [ ] **Step 7: Run tests — expect PASS**

```bash
npm test -- --testPathPattern=ha-api
```
Expected: 7 passed.

- [ ] **Step 8: Commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add frontend/src/lib/ frontend/jest.config.ts frontend/package.json
git commit -m "feat: ha-api client with jest tests"
```

---

### Task 8: WeatherBar component (TDD)

**Files:**
- Create: `frontend/src/components/WeatherBar.tsx`
- Create: `frontend/src/components/__tests__/WeatherBar.test.tsx`

- [ ] **Step 1: Write failing test**

```tsx
// frontend/src/components/__tests__/WeatherBar.test.tsx
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { WeatherBar } from "../WeatherBar";

const weather = { temperature: 22, condition: "sunny" };

test("renders temperature", () => {
  render(<WeatherBar weather={weather} />);
  expect(screen.getByText(/22/)).toBeInTheDocument();
});

test("renders condition", () => {
  render(<WeatherBar weather={weather} />);
  expect(screen.getByText(/sunny/i)).toBeInTheDocument();
});

test("renders current time", () => {
  render(<WeatherBar weather={weather} />);
  // time element exists — format HH:MM
  const timeEl = document.querySelector("[data-testid='clock']");
  expect(timeEl).not.toBeNull();
  expect(timeEl!.textContent).toMatch(/\d{2}:\d{2}/);
});

test("renders null temperature gracefully", () => {
  render(<WeatherBar weather={{ temperature: null, condition: "unknown" }} />);
  expect(screen.getByText(/—/)).toBeInTheDocument();
});
```
Save to `frontend/src/components/__tests__/WeatherBar.test.tsx`.

- [ ] **Step 2: Run — expect FAIL**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm test -- --testPathPattern=WeatherBar 2>&1 | tail -10
```

- [ ] **Step 3: Implement WeatherBar.tsx**

```tsx
"use client";

import { useEffect, useState } from "react";
import type { WeatherState } from "@/lib/types";

const CONDITION_ICONS: Record<string, string> = {
  sunny: "☀️", clear: "☀️", partlycloudy: "⛅", cloudy: "☁️",
  rainy: "🌧️", pouring: "🌧️", snowy: "❄️", windy: "💨",
  lightning: "⛈️", fog: "🌫️",
};

interface Props {
  weather: Pick<WeatherState, "temperature" | "condition"> | null;
}

export function WeatherBar({ weather }: Props) {
  const [time, setTime] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const hh = time.getHours().toString().padStart(2, "0");
  const mm = time.getMinutes().toString().padStart(2, "0");
  const dateStr = time.toLocaleDateString("de-DE", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const icon = weather ? (CONDITION_ICONS[weather.condition] ?? "🌡️") : "";
  const temp = weather?.temperature != null ? `${weather.temperature}°C` : "—";

  return (
    <div className="flex items-center justify-between px-6 py-3 bg-white/90 backdrop-blur border-b border-gray-100">
      <div className="flex items-baseline gap-4">
        <span data-testid="clock" className="text-4xl font-black text-gray-900 tabular-nums">
          {hh}:{mm}
        </span>
        <span className="text-sm text-gray-500">{dateStr}</span>
      </div>
      {weather && (
        <div className="flex items-center gap-2 text-gray-700">
          <span className="text-2xl">{icon}</span>
          <span className="text-lg font-semibold">{temp}</span>
          <span className="text-sm text-gray-400 capitalize">{weather.condition}</span>
        </div>
      )}
    </div>
  );
}
```
Save to `frontend/src/components/WeatherBar.tsx`.

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test -- --testPathPattern=WeatherBar
```
Expected: 4 passed.

- [ ] **Step 5: Commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add frontend/src/components/
git commit -m "feat: WeatherBar component"
```

---

### Task 9: EventCard and ChoreItem (TDD)

**Files:**
- Create: `frontend/src/components/EventCard.tsx`
- Create: `frontend/src/components/ChoreItem.tsx`
- Create: `frontend/src/components/__tests__/EventCard.test.tsx`
- Create: `frontend/src/components/__tests__/ChoreItem.test.tsx`

- [ ] **Step 1: Write EventCard test**

```tsx
// frontend/src/components/__tests__/EventCard.test.tsx
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { EventCard } from "../EventCard";

const event = {
  summary: "Zahnarzt",
  start: { dateTime: "2026-05-18T10:00:00" },
  end: { dateTime: "2026-05-18T11:00:00" },
  personId: "calendar.mama",
};

test("renders event title", () => {
  render(<EventCard event={event} color="#3b82f6" />);
  expect(screen.getByText("Zahnarzt")).toBeInTheDocument();
});

test("renders formatted start time", () => {
  render(<EventCard event={event} color="#3b82f6" />);
  expect(screen.getByText(/10:00/)).toBeInTheDocument();
});

test("renders all-day event without time", () => {
  const allDay = { ...event, start: { date: "2026-05-18" }, end: { date: "2026-05-19" } };
  render(<EventCard event={allDay} color="#3b82f6" />);
  expect(screen.getByText(/ganztägig/i)).toBeInTheDocument();
});
```
Save to `frontend/src/components/__tests__/EventCard.test.tsx`.

- [ ] **Step 2: Write ChoreItem test**

```tsx
// frontend/src/components/__tests__/ChoreItem.test.tsx
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { ChoreItem } from "../ChoreItem";

const chore = { id: "1", person_id: "mama", title: "Wäsche", completed: false, created_at: "" };

test("renders chore title", () => {
  render(<ChoreItem chore={chore} onToggle={jest.fn()} onDelete={jest.fn()} />);
  expect(screen.getByText("Wäsche")).toBeInTheDocument();
});

test("calls onToggle when clicked", () => {
  const onToggle = jest.fn();
  render(<ChoreItem chore={chore} onToggle={onToggle} onDelete={jest.fn()} />);
  fireEvent.click(screen.getByRole("checkbox"));
  expect(onToggle).toHaveBeenCalledWith("1");
});

test("shows completed state with strikethrough", () => {
  const done = { ...chore, completed: true };
  render(<ChoreItem chore={done} onToggle={jest.fn()} onDelete={jest.fn()} />);
  const title = screen.getByText("Wäsche");
  expect(title.className).toContain("line-through");
});
```
Save to `frontend/src/components/__tests__/ChoreItem.test.tsx`.

- [ ] **Step 3: Run — expect FAIL**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm test -- --testPathPattern="EventCard|ChoreItem" 2>&1 | tail -10
```

- [ ] **Step 4: Implement EventCard.tsx**

```tsx
import type { CalendarEvent } from "@/lib/types";

interface Props {
  event: CalendarEvent;
  color: string;
}

function formatTime(dt?: string, date?: string): string {
  if (date && !dt) return "ganztägig";
  if (!dt) return "";
  return new Date(dt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

export function EventCard({ event, color }: Props) {
  const time = formatTime(event.start.dateTime, event.start.date);
  return (
    <div className="flex gap-2 py-1">
      <div className="w-1 rounded-full flex-shrink-0 mt-1" style={{ backgroundColor: color }} />
      <div>
        <div className="text-sm font-semibold text-gray-800 leading-tight">{event.summary}</div>
        <div className="text-xs text-gray-400">{time}</div>
      </div>
    </div>
  );
}
```
Save to `frontend/src/components/EventCard.tsx`.

- [ ] **Step 5: Implement ChoreItem.tsx**

```tsx
"use client";

import { useRef } from "react";
import type { Chore } from "@/lib/types";

interface Props {
  chore: Chore;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ChoreItem({ chore, onToggle, onDelete }: Props) {
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePointerDown = () => {
    pressTimer.current = setTimeout(() => onDelete(chore.id), 600);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
  };

  return (
    <div className="flex items-center gap-2 py-0.5">
      <input
        type="checkbox"
        role="checkbox"
        checked={chore.completed}
        onChange={() => onToggle(chore.id)}
        className="w-4 h-4 rounded cursor-pointer accent-current"
      />
      <span
        className={`text-sm ${chore.completed ? "line-through text-gray-400" : "text-gray-700"}`}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {chore.title}
      </span>
    </div>
  );
}
```
Save to `frontend/src/components/ChoreItem.tsx`.

- [ ] **Step 6: Run tests — expect PASS**

```bash
npm test -- --testPathPattern="EventCard|ChoreItem"
```
Expected: 6 passed.

- [ ] **Step 7: Commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add frontend/src/components/
git commit -m "feat: EventCard and ChoreItem components"
```

---

### Task 10: FamilyColumn component (TDD)

**Files:**
- Create: `frontend/src/components/FamilyColumn.tsx`
- Create: `frontend/src/components/__tests__/FamilyColumn.test.tsx`

- [ ] **Step 1: Write failing test**

```tsx
// frontend/src/components/__tests__/FamilyColumn.test.tsx
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { FamilyColumn } from "../FamilyColumn";

const person = { id: "mama", name: "Mama", color: "#3b82f6", avatar: "👩", calendar_entity: "calendar.mama" };
const events = [
  { summary: "Zahnarzt", start: { dateTime: "2026-05-18T10:00:00" }, end: { dateTime: "2026-05-18T11:00:00" }, personId: "calendar.mama" },
];
const chores = [
  { id: "c1", person_id: "mama", title: "Wäsche", completed: false, created_at: "" },
];

test("renders person name and avatar", () => {
  render(<FamilyColumn person={person} events={events} chores={chores} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={jest.fn()} />);
  expect(screen.getByText("Mama")).toBeInTheDocument();
  expect(screen.getByText("👩")).toBeInTheDocument();
});

test("renders event title", () => {
  render(<FamilyColumn person={person} events={events} chores={chores} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={jest.fn()} />);
  expect(screen.getByText("Zahnarzt")).toBeInTheDocument();
});

test("renders chore title", () => {
  render(<FamilyColumn person={person} events={events} chores={chores} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={jest.fn()} />);
  expect(screen.getByText("Wäsche")).toBeInTheDocument();
});

test("calls onAddChore when submitted", () => {
  const onAdd = jest.fn();
  render(<FamilyColumn person={person} events={events} chores={[]} onToggleChore={jest.fn()} onDeleteChore={jest.fn()} onAddChore={onAdd} />);
  fireEvent.click(screen.getByText("+"));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Neue Aufgabe" } });
  fireEvent.submit(input.closest("form")!);
  expect(onAdd).toHaveBeenCalledWith("mama", "Neue Aufgabe");
});
```
Save to `frontend/src/components/__tests__/FamilyColumn.test.tsx`.

- [ ] **Step 2: Run — expect FAIL**

```bash
npm test -- --testPathPattern=FamilyColumn 2>&1 | tail -10
```

- [ ] **Step 3: Implement FamilyColumn.tsx**

```tsx
"use client";

import { useState } from "react";
import type { CalendarEvent, Chore, Person } from "@/lib/types";
import { EventCard } from "./EventCard";
import { ChoreItem } from "./ChoreItem";

interface Props {
  person: Person;
  events: CalendarEvent[];
  chores: Chore[];
  onToggleChore: (id: string) => void;
  onDeleteChore: (id: string) => void;
  onAddChore: (personId: string, title: string) => void;
}

export function FamilyColumn({ person, events, chores, onToggleChore, onDeleteChore, onAddChore }: Props) {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (trimmed) {
      onAddChore(person.id, trimmed);
      setNewTitle("");
      setAdding(false);
    }
  };

  return (
    <div
      className="flex flex-col gap-2 rounded-xl p-4 overflow-y-auto"
      style={{ backgroundColor: `${person.color}15`, borderTop: `3px solid ${person.color}` }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <span className="text-xl">{person.avatar}</span>
        <span className="font-bold text-sm uppercase tracking-wide" style={{ color: person.color }}>
          {person.name}
        </span>
      </div>

      {/* Events */}
      <div className="flex flex-col gap-0.5">
        {events.length === 0 && (
          <p className="text-xs text-gray-400 italic">Keine Termine heute</p>
        )}
        {events.map((e, i) => (
          <EventCard key={i} event={e} color={person.color} />
        ))}
      </div>

      {/* Chores */}
      <div className="mt-2 border-t border-current/10 pt-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Aufgaben</p>
        {chores.map((c) => (
          <ChoreItem key={c.id} chore={c} onToggle={onToggleChore} onDelete={onDeleteChore} />
        ))}

        {adding ? (
          <form onSubmit={handleSubmit} className="mt-1 flex gap-1">
            <input
              autoFocus
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="flex-1 text-sm border rounded px-2 py-0.5 outline-none"
              placeholder="Neue Aufgabe..."
            />
          </form>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="mt-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            + Aufgabe hinzufügen
          </button>
        )}
      </div>
    </div>
  );
}
```
Save to `frontend/src/components/FamilyColumn.tsx`.

- [ ] **Step 4: Run tests — expect PASS**

```bash
npm test -- --testPathPattern=FamilyColumn
```

- [ ] **Step 5: Commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add frontend/src/components/
git commit -m "feat: FamilyColumn component"
```

---

### Task 11: PhotoBackground and main page

**Files:**
- Create: `frontend/src/components/PhotoBackground.tsx`
- Modify: `frontend/src/app/page.tsx`

- [ ] **Step 1: Implement PhotoBackground.tsx**

```tsx
"use client";

import { useEffect, useState } from "react";
import { fetchMediaList } from "@/lib/ha-api";

const ROTATE_MS = 5 * 60 * 1000; // 5 minutes

export function PhotoBackground() {
  const [files, setFiles] = useState<string[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    fetchMediaList().then(setFiles).catch(() => {});
  }, []);

  useEffect(() => {
    if (files.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % files.length), ROTATE_MS);
    return () => clearInterval(id);
  }, [files]);

  if (files.length === 0) return null;

  const src = `/api/familienkalender/media/${encodeURIComponent(files[index])}`;

  return (
    <div
      className="pointer-events-none fixed inset-0 bg-cover bg-center transition-opacity duration-1000"
      style={{ backgroundImage: `url(${src})`, opacity: 0.12 }}
      aria-hidden
    />
  );
}
```
Save to `frontend/src/components/PhotoBackground.tsx`.

- [ ] **Step 2: Implement page.tsx**

```tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import type { AppConfig, CalendarEvent, Chore, WeatherState } from "@/lib/types";
import {
  fetchConfig, fetchCalendar, fetchWeather,
  fetchChores, addChore, toggleChore, deleteChore,
} from "@/lib/ha-api";
import { WeatherBar } from "@/components/WeatherBar";
import { FamilyColumn } from "@/components/FamilyColumn";
import { PhotoBackground } from "@/components/PhotoBackground";

const POLL_MS = 60_000;
const CHORE_POLL_MS = 30_000;

export default function Home() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [eventsByPerson, setEventsByPerson] = useState<Record<string, CalendarEvent[]>>({});
  const [weather, setWeather] = useState<WeatherState | null>(null);
  const [chores, setChores] = useState<Chore[]>([]);

  // Load config once
  useEffect(() => {
    fetchConfig().then(setConfig).catch(console.error);
  }, []);

  // Poll calendar + weather
  const refreshStates = useCallback(async () => {
    if (!config) return;
    try {
      const [weatherData, ...eventArrays] = await Promise.all([
        fetchWeather(),
        ...config.persons.map((p) => fetchCalendar(p.calendar_entity)),
      ]);
      setWeather(weatherData);
      const map: Record<string, CalendarEvent[]> = {};
      config.persons.forEach((p, i) => { map[p.id] = eventArrays[i]; });
      setEventsByPerson(map);
    } catch (e) {
      console.error(e);
    }
  }, [config]);

  useEffect(() => {
    refreshStates();
    const id = setInterval(refreshStates, POLL_MS);
    return () => clearInterval(id);
  }, [refreshStates]);

  // Poll chores
  const refreshChores = useCallback(async () => {
    try { setChores(await fetchChores()); } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    refreshChores();
    const id = setInterval(refreshChores, CHORE_POLL_MS);
    return () => clearInterval(id);
  }, [refreshChores]);

  const handleToggle = async (id: string) => {
    const updated = await toggleChore(id);
    setChores((prev) => prev.map((c) => (c.id === id ? updated : c)));
  };

  const handleDelete = async (id: string) => {
    await deleteChore(id);
    setChores((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAdd = async (personId: string, title: string) => {
    const chore = await addChore(personId, title);
    setChores((prev) => [...prev, chore]);
  };

  if (!config) {
    return (
      <div className="flex h-screen items-center justify-center text-gray-400 text-lg">
        Verbinde mit Home Assistant…
      </div>
    );
  }

  return (
    <div className="relative h-screen flex flex-col overflow-hidden bg-gray-50">
      <PhotoBackground />
      <WeatherBar weather={weather} />
      <div
        className="flex-1 grid gap-4 p-4 overflow-hidden"
        style={{ gridTemplateColumns: `repeat(${config.persons.length}, 1fr)` }}
      >
        {config.persons.map((person) => (
          <FamilyColumn
            key={person.id}
            person={person}
            events={eventsByPerson[person.id] ?? []}
            chores={chores.filter((c) => c.person_id === person.id)}
            onToggleChore={handleToggle}
            onDeleteChore={handleDelete}
            onAddChore={handleAdd}
          />
        ))}
      </div>
    </div>
  );
}
```
Save to `frontend/src/app/page.tsx`.

- [ ] **Step 3: Delete default layout children wrapper if present**

In `frontend/src/app/layout.tsx`, ensure `<body>` has no padding/margin classes that would offset the full-screen layout. Replace body className with:
```tsx
<body className="antialiased">
```

- [ ] **Step 4: Run full test suite**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm test
```
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add frontend/src/
git commit -m "feat: PhotoBackground + main page layout"
```

---

### Task 12: Build pipeline — wire frontend into integration

**Files:**
- Modify: `custom_components/familienkalender/frontend/` (populated from build)

- [ ] **Step 1: Build Next.js static export**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky/frontend
npm run build 2>&1 | tail -20
```
Expected: build succeeds, `out/` directory created.

- [ ] **Step 2: Copy build output into integration**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
rm -rf custom_components/familienkalender/frontend/*
cp -r frontend/out/. custom_components/familienkalender/frontend/
```

- [ ] **Step 3: Verify key file exists**

```bash
ls custom_components/familienkalender/frontend/index.html
```
Expected: file listed.

- [ ] **Step 4: Add build script to README**

Create `README.md` at repo root:

```markdown
# Familienkalender

MySkylight-style family calendar panel for Home Assistant.

## Installation (HACS)

1. HACS → Integrations → ⊕ → enter this repo URL
2. Restart HA
3. Settings → Integrations → Add → Familienkalender
4. Follow setup wizard

## Development

```bash
cd frontend
npm install
npm run dev        # local dev server
npm run build      # build static files
cp -r out/. ../custom_components/familienkalender/frontend/
```

## Tech Stack

Python (HA integration) + Next.js 16 (static export) + Tailwind CSS + shadcn/ui
```

- [ ] **Step 5: Final commit**

```bash
cd /home/florianheuser/Downloads/Claude_Code/Familienkalender_my_sky
git add custom_components/familienkalender/frontend/ README.md
git commit -m "chore: initial frontend build + README"
```

- [ ] **Step 6: Create initial git tag**

```bash
git tag v0.1.0
```

---

## Fix in __init__.py (typo caught in self-review)

In Task 5 Step 2, `FamilienkalendarCalendarView` (typo: Kalendar) must be `FamilienkalenderCalendarView`. Correct spelling is used in `api.py`. Ensure the import in `__init__.py` reads:

```python
from .api import (
    ...
    FamilienkalenderCalendarView,
    ...
)
```

and the registration call:

```python
hass.http.register_view(FamilienkalenderCalendarView(hass))
```
