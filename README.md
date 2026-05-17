# Familienkalender

MySkylight-style family calendar panel for Home Assistant.

## Installation (HACS)

1. HACS → Integrations → ⊕ → `https://github.com/Floppe1007/Hass_my_Sky`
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
