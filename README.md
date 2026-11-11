# Smart Pet Care — Admin Website

React (Vite) + Ant Design admin site for the Smart Pet Care app. It only talks to the
Express backend's `/admin` routes (`smart_pet_care_backend/src/routes/admin.routes.js`);
it never reads PostgreSQL or Firestore directly, and the mobile app needs no changes.

## Pages

| No. | Page | What it does |
| --- | --- | --- |
| A1 | Login | Firebase email + password. Non-admins are signed out. Session ends when the tab closes. |
| A2 | Dashboard | Totals, 4 charts for a date range, CSV / print (PDF) for each. |
| A3 | Users | Search / filter, 360° view, edit, suspend / reactivate (with reason + history), password-reset / verification email, delete. |
| A4 | Pets | Search, detail, edit, vaccinations add / edit / delete, delete pet. |
| A5 | Sitters | Subscription status, rating, edit profile text, hide from list, delete reviews. |
| A7 | Vets & pet hotels | TomTom places: search, map, verify, hide (no create / edit). |
| A8 | Community | Lost pets and adoptions: view, map, edit, hide, delete (+ single photos). Applications read only. |
| A9 | Marketplace | Listings: edit, hide, delete. Sellers + ratings (delete). Categories: add, rename, reorder. |
| A10 | PetBot AI | FAQs CRUD + reorder + on/off, AI on/off + fallback message, daily limit, suggested count, usage. |
| A11 | App settings | Turn app sections on / off with a message, maintenance mode. |

English / 中文 / Melayu and light / dark mode are in the top bar. Maps switch between
TomTom (default) and OpenStreetMap.

## Setup

1. Backend : run the new schema once (adds `app_settings`, `user_status_logs`, `hidden` and
   `suspended` columns ; safe to run again)

   ```bash
   cd ../smart_pet_care_backend
   npm run db:init
   npm run dev
   ```

2. Make an admin (the account must have signed in to the mobile app once) & Remove an admin

   ```bash
   npm run make-admin -- you@example.com
   ```
   

   ```bash
   npm run make-admin -- 22082341@imail.sunway.edu.my --remove
   ```

4. Website

   ```bash
   cp .env.example .env   # then fill in the Firebase web config + backend URL
   npm install
   npm run dev            # http://localhost:5173
   ```

`npm run build` writes the static site to `dist/`.

## Environment

| Variable | Meaning |
| --- | --- |
| `VITE_API_BASE_URL` | Backend address, e.g. `http://localhost:8000` |
| `VITE_FIREBASE_*` | Firebase console > Project settings > Your apps > Web app |
| `VITE_TOMTOM_API_KEY` | TomTom map key ; empty = only OpenStreetMap is offered |

## How the switches reach the app

- **Hidden** listings / lost posts / adoption animals / sitters disappear from browse, search and
  detail for everyone except the owner.
- **Suspended** users: the Firebase account is disabled and every API call answers
  `403 Your account has been suspended: <reason>` straight away.
- **Section off / maintenance**: the backend answers `503` with the admin's message, which the
  app already shows as an error. `/admin` is never blocked.
- **AI settings** (daily limit, suggested count, on/off + fallback) are read by `/chat`.
