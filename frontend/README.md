# ResQMap frontend

React 19, Vite, Axios, React Router and Leaflet. Run from this directory with Node.js 22 and npm. See `../ResQMap_Final_Setup_Guide.md` for database and backend setup.

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm test
npm run build
npm run dev
```

Keep the default browser address `http://localhost:5173` and backend `http://127.0.0.1:8000`. Both development and preview proxy `/api` to the backend. Access tokens stay in memory; refresh cookies are HttpOnly. Never place credentials in VITE variables. Public lists are real API data; the map and admin views currently retrieve all matching pages before applying local filters. Tile and font services require internet access. The production build and browser workflows still need verification because npm registry access was blocked in the release environment.
