# घर खर्च – Household expense tracker (MERN, mobile-first)

React (Vite) + Express + MongoDB Atlas. Tracks money received and spending per month, with editing of any past or current month.

## Setup

1. **Install everything**
   ```bash
   npm run install:all
   ```
2. **Configure the database**
   ```bash
   cp server/.env.example server/.env
   ```
   Open `server/.env` and replace `<db_password>` with your Atlas database-user password
   (URL-encode special characters such as `@` → `%40`). Never commit `.env`.
   In Atlas, open *Network Access* and allow your IP address, or the app can't connect.
3. **Import your Jul–Nov 2026 data (one time)**
   ```bash
   npm run seed
   ```
   Use `npm run seed -- --force` to wipe the database and re-import.
4. **Run it**
   ```bash
   npm run dev
   ```
   Open http://localhost:5173. To try it on your phone, use the "Network" address Vite prints
   (phone and computer on the same Wi-Fi).

## Production
```bash
npm run build
NODE_ENV=production npm start   # serves the API and the built app on port 5000
```

## What it does
- Month chips; **+ Month** adds an empty month, **Edit month** renames or deletes one.
- **Money in** and **All spending** lists (spending sorted by amount, largest first).
- Tap any row to edit it, including **add or subtract from the amount** with a live total.
- **Months** tab: received vs spent per month.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/months` | months with `received` and `spent` totals |
| POST | `/api/months` | `{ name }` add a month |
| PATCH / DELETE | `/api/months/:id` | rename / delete (also deletes its entries) |
| GET / POST | `/api/months/:id/entries` | list / add `{ type: "in"\|"out", name, amount }` |
| PATCH / DELETE | `/api/entries/:id` | edit `{ name, amount }` / delete |

## Layout
```
server/  src/{index,routes,models,seed}.js, data/seed.json
client/  src/{App,Sheets}.jsx, api.js, styles.css
```
