# Design: Familienkalender Home Assistant Integration

**Datum:** 2026-05-17  
**Status:** Approved  
**Stack:** Next.js 16 (Static Export) + Python HA Custom Integration  
**HACS-Typ:** Custom Integration  

---

## Ziel

Eine Home-Assistant-Integration im Stil von MySkylight: Ein Familienkalender-Display für ein querformatiges Tablet (10–13"), installierbar via HACS. Zeigt Kalender-Events, Wetter, Aufgaben und Fotos pro Familienmitglied (2–3 Personen) in farbcodierten Spalten.

---

## Repository-Struktur

```
familienkalender/
├── hacs.json
├── custom_components/
│   └── familienkalender/
│       ├── manifest.json
│       ├── __init__.py
│       ├── config_flow.py
│       ├── api.py
│       ├── storage.py
│       ├── const.py
│       └── frontend/            ← Gebaute Next.js Static Files (committed)
│           ├── index.html
│           └── _next/
└── frontend/                    ← Next.js Quellcode (ai-coding-starter-kit)
    ├── src/
    │   ├── app/
    │   │   └── page.tsx
    │   ├── components/
    │   │   ├── FamilyColumn.tsx
    │   │   ├── EventCard.tsx
    │   │   ├── ChoreItem.tsx
    │   │   ├── WeatherBar.tsx
    │   │   └── PhotoBackground.tsx
    │   └── lib/
    │       ├── ha-api.ts
    │       └── types.ts
    ├── next.config.ts
    └── package.json
```

---

## Python Integration

### `manifest.json`

```json
{
  "domain": "familienkalender",
  "name": "Familienkalender",
  "version": "1.0.0",
  "config_flow": true,
  "documentation": "https://github.com/...",
  "requirements": [],
  "dependencies": ["frontend"],
  "codeowners": [],
  "iot_class": "local_polling"
}
```

### `hacs.json`

```json
{
  "name": "Familienkalender",
  "homeassistant": "2023.0.0"
}
```

### Config Flow (`config_flow.py`)

Schritt-für-Schritt-Setup in der HA-UI:

1. **Anzahl Familienmitglieder** — 2 oder 3
2. **Pro Person** — Name, Farbe (Hex), Emoji/Avatar, Kalender-Entity (`calendar.mama`)
3. **Wetter-Entity** — z.B. `weather.home`
4. **Medienordner** — relativer Pfad unter `/media/`, z.B. `familienfotos/`

### `__init__.py` — Setup

```python
async def async_setup_entry(hass, entry):
    frontend_dir = Path(__file__).parent / "frontend"
    # 1. Statische Frontend-Dateien registrieren
    hass.http.register_static_path(
        "/familienkalender",
        str(frontend_dir),
        cache_headers=True
    )
    # 2. Sidebar-Panel registrieren (iframe)
    hass.components.frontend.async_register_built_in_panel(
        "iframe",
        "Familienkalender",
        sidebar_icon="mdi:calendar-heart",
        sidebar_title="Familienkalender",
        config={"url": "/familienkalender/index.html"}
    )
    # 3. API Views registrieren
    hass.http.register_view(FamilienkalenderConfigView(entry))
    hass.http.register_view(FamilienkalenderStatesView(hass, entry))
    hass.http.register_view(FamilienkalenderChoresView(hass, entry))
    hass.http.register_view(FamilienkalenderMediaView(hass, entry))
```

### `api.py` — Endpoints

| Endpoint | Methode | Beschreibung |
|---|---|---|
| `/api/familienkalender/config` | GET | Familie, Farben, Entity-Zuordnungen aus Config Entry |
| `/api/familienkalender/calendar/{entity_id}` | GET | Proxy: HA `/api/calendars/{entity_id}?start=X&end=Y` → Terminliste (7 Tage) |
| `/api/familienkalender/weather` | GET | Proxy: HA `/api/states/{weather_entity}` → Temperatur + Condition |
| `/api/familienkalender/chores` | GET | Alle Chores aus Storage |
| `/api/familienkalender/chores` | POST | Neue Aufgabe anlegen |
| `/api/familienkalender/chores/{id}` | PATCH | `completed` togglen |
| `/api/familienkalender/chores/{id}` | DELETE | Aufgabe löschen |
| `/api/familienkalender/media` | GET | Liste aller JPG/PNG-Dateien im konfigurierten Medienordner |
| `/api/familienkalender/media/{file}` | GET | Einzelnes Foto als Binary-Response |

Alle Views: `require_auth=False` — Panel ist nur innerhalb von HA's authentifizierter UI erreichbar (lokales Netzwerk).

### `storage.py` — Chore-Schema

```json
{
  "id": "uuid-v4",
  "person_id": "mama",
  "title": "Wäsche machen",
  "completed": false,
  "created_at": "2026-05-17T10:00:00"
}
```

Gespeichert via `homeassistant.helpers.storage.Store` in `.storage/familienkalender`.

---

## Next.js Frontend

### Layout (Querformat, 10–13")

```
┌─────────────────────────────────────────────────────────┐
│  🕐 14:32   Samstag, 18. Mai 2026         ☀️ 22°C Sunny │  WeatherBar
├──────────────────┬─────────────────┬────────────────────┤
│  👩 MAMA         │  👨 PAPA        │  👧 EMMA           │
│  ─────────────   │  ───────────    │  ───────────────   │  FamilyColumn × 2-3
│  Zahnarzt 10:00  │  Homeoffice     │  Schule 08:00      │
│  Yoga 19:00      │  Sport 18:00    │  Ballett 15:00     │
│                  │                 │                    │
│  AUFGABEN        │  AUFGABEN       │  AUFGABEN          │
│  ✓ Einkaufen     │  ○ Müll raus    │  ✓ Hausaufgaben    │  ChoreItem
│  ○ Wäsche        │  ○ Auto tanken  │  ○ Zimmer aufräumen│
│  [+ Aufgabe]     │  [+ Aufgabe]    │  [+ Aufgabe]       │
└──────────────────┴─────────────────┴────────────────────┘
        PhotoBackground: Slideshow, opacity ~15%
```

### Komponenten

**`WeatherBar`** — Uhrzeit (groß), Datum, Wetter-Icon + Temperatur. Aktualisiert sich sekündlich (Zeit) bzw. mit States-Poll (Wetter).

**`FamilyColumn`** — Eine Spalte pro Familienmitglied. Empfängt `person`-Config, `events`-Liste, `chores`-Liste. Zeigt Events chronologisch, darunter Aufgaben-Liste + Add-Button. Farbakzente aus der Person-Config.

**`EventCard`** — Einzelner Kalender-Termin. Zeigt Zeit + Titel, farbcodierter linker Rand.

**`ChoreItem`** — Aufgabe mit Checkbox. Tippen → `PATCH` toggle. Long-Press (500ms) → Lösch-Bestätigung → `DELETE`.

**`PhotoBackground`** — `<div>` mit `background-image`, `opacity: 0.15`, `transition: opacity 1s`. Wechselt alle 5min zum nächsten Foto aus der Media-Liste.

### Datenfluss

```
App mount
  → GET /api/familienkalender/config                      (einmalig)
  → GET /api/familienkalender/calendar/{entity_id}        (poll 60s, pro Person)
  → GET /api/familienkalender/weather                     (poll 60s)
  → GET /api/familienkalender/chores                      (poll 30s)
  → GET /api/familienkalender/media                       (einmalig, Rotation intern)

Chore-Interaktion
  → PATCH /api/familienkalender/chores/{id} (optimistic update)
  → DELETE /api/familienkalender/chores/{id}
  → POST /api/familienkalender/chores
```

### State Management

Kein externes State-Management. React `useState` + `useEffect` pro Feature:
- `useConfig()` — Config einmalig laden
- `useStates(interval)` — Polling mit `setInterval`
- `useChores()` — Chores laden + CRUD-Handler zurückgeben

### `next.config.ts`

```ts
const nextConfig = {
  output: 'export',
  basePath: '/familienkalender',
  assetPrefix: '/familienkalender',
}
```

Build-Output nach `../custom_components/familienkalender/frontend/`.

---

## Build & HACS-Workflow

### Entwickler (Build-Update)

```bash
cd frontend
npm run build
cp -r out/* ../custom_components/familienkalender/frontend/
git add custom_components/familienkalender/frontend/
git commit -m "chore: update frontend build"
git push
git tag v1.0.0 && git push --tags
```

### Nutzer (Installation)

1. HACS → Integrationen → `+` → Repo-URL eintragen
2. Installieren → HA neu starten
3. Einstellungen → Integrationen → „Familienkalender" → Setup
4. Config Flow durchlaufen (Familie, Entities, Medienordner)
5. Sidebar-Panel erscheint automatisch → Tablet-URL öffnen

---

## Typen (`lib/types.ts`)

```ts
interface Person {
  id: string;
  name: string;
  color: string;       // Hex, z.B. "#3b82f6"
  avatar: string;      // Emoji, z.B. "👩"
  calendarEntity: string;
}

interface CalendarEvent {
  title: string;
  start: string;       // ISO 8601
  end: string;
  personId: string;
}

interface Chore {
  id: string;
  personId: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

interface WeatherState {
  temperature: number;
  condition: string;   // "sunny", "cloudy", etc.
}

interface AppConfig {
  persons: Person[];
  weatherEntity: string;
}
```

---

## MVP-Grenzen

- Kalender **read-only** — Termine nur anzeigen, nicht erstellen
- Chores ohne Wiederholungs-Logik — manuelles Abhaken jeden Tag
- Fotos: nur JPG/PNG aus HA Media-Ordner, kein Cloud-Sync
- Kein Dark Mode im ersten Release
- Keine Push-Notifications

---

## Offene Fragen (Post-MVP)

- Automatisches Chore-Reset täglich (z.B. via HA Automation)?
- Mehrsprachigkeit (DE/EN)?
- Swipe-Gesten für Foto-Navigation?
