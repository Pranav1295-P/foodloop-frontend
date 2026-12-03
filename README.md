# FoodLoop frontend

Surplus food, shared before it spoils. React 19 + Vite client for food providers, receivers (NGOs) and administrators.

## Run

Needs Node 22 or newer.

```bash
npm ci
npm run dev
```

Opens on http://localhost:5173 and talks to the API at `http://localhost:5000/api`. To use another API, copy `.env.example` to `.env.local` and change `VITE_API_BASE_URL`.

### Run without the backend

A mock API with sample data is included. In one terminal:

```bash
npm run mock-api
```

In another:

```bash
npm run dev:mock
```

| Role | Email | Password |
| --- | --- | --- |
| Food provider | donor@foodloop.test | demo-password |
| Receiver (NGO) | ngo@foodloop.test | demo-password |
| Administrator | admin@foodloop.test | demo-password |

These accounts exist only inside the mock API.

## Test

```bash
npm run lint
npm run build
npm test
```

`npm test` builds the app, starts the mock API and drives 28 user flows in a real browser (Chrome, Edge or Brave; set `CHROME_PATH` for another). It records every API call, redirect and storage change and compares them with `tests/baseline-trace.json`, captured from the frontend before the redesign. Any difference fails the run. GitHub Actions runs the same three commands on every push.

## Structure

| Path | Contents |
| --- | --- |
| `src/styles` | Design tokens, base, components, motion |
| `src/components/motion` | Cursor, smooth scroll, reveals, tilt, counters, particle field |
| `src/components/ui` | Modal, Select, Tabs, SearchBox, Dropzone, CompareSlider and more |
| `src/components/charts` | Gauge and split bar |
| `src/pages` | One file per route; `pages/home` holds the landing sections |
| `src/services/api.js` | API client (unchanged by the redesign) |
| `tests` | Mock API, browser flows, recorded baseline |

Custom cursor, tilt and smooth scrolling run only with a mouse and turn off under `prefers-reduced-motion`. Touch devices keep native behaviour.
