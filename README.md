# QueueBoard — Queue Management System

A full-stack queue management app. A manager logs in, creates named queues, adds
people as tokens, reorders and calls them for service, and views wait-time /
queue-length analytics on a dashboard.

## Tech stack

- **Frontend**: React (Vite) + Tailwind CSS + React Router + Recharts + Axios
- **Backend**: Node.js + Express
- **Database**: SQLite (via `better-sqlite3`) — a single file, no separate DB server to install
- **Auth**: JWT-based manager login

## Features (mapped to the brief)

| # | Requirement | Where it lives |
|---|---|---|
| 1 | Manager login, create queues | `/login` page, `POST /api/queues` |
| 2 | Each queue has a name | `queues.name` column |
| 3 | Add tokens to a queue | "Add a token" panel on the queue page, `POST /api/queues/:id/tokens` |
| 4 | Display waiting list | Queue page "Waiting" list |
| 5 | Move tokens up/down | ↑ / ↓ buttons per token, `PATCH /api/tokens/:id/move` |
| 6 | Assign top token for service (one click) | "Call #N" button, `POST /api/tokens/:id/serve` |
| 7 | Cancel a token | "Cancel" link per token, `DELETE /api/tokens/:id` |
| 8 | Dashboard with wait time / queue length analytics | `/dashboard` page, `GET /api/analytics` |

A token also has a **"Mark completed"** action once it's being served — this isn't
explicitly in the brief, but it's what makes the wait-time and service-time
analytics on the dashboard meaningful (otherwise there's no end timestamp to
measure against).

## Project structure

```
queue-app/
├── backend/
│   ├── db/init.js         # SQLite schema + connection
│   ├── middleware/auth.js # JWT verification
│   ├── routes/
│   │   ├── auth.js        # register / login
│   │   ├── queues.js      # create / list / delete queues
│   │   ├── tokens.js      # add / move / serve / complete / cancel tokens
│   │   └── analytics.js   # dashboard aggregate queries
│   └── server.js
└── frontend/
    └── src/
        ├── api/client.js        # axios instance with auth header + 401 handling
        ├── context/AuthContext.jsx
        ├── components/Header.jsx
        └── pages/
            ├── Login.jsx
            ├── QueuesList.jsx
            ├── QueueDetail.jsx   # the core waiting-list + "now serving" UI
            └── Dashboard.jsx     # charts and per-queue table
```

## Running locally

Requires Node.js 18+.

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env    # optional — edit JWT_SECRET for production use
npm start
```

Runs on `http://localhost:4000`. The SQLite file (`db/queue_app.db`) is created
automatically on first run.

**2. Frontend**

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173` and proxies `/api/*` requests to the backend
(see `vite.config.js`), so no CORS configuration is needed in dev.

Open `http://localhost:5173`, create a manager account, and start creating queues.

**Single-command demo (optional):** build the frontend once and the backend
will serve it directly, so the whole app runs from one process:

```bash
cd frontend && npm install && npm run build
cd ../backend && npm install && npm start   # serves the built app at :4000
```

## API reference

All routes except `/api/auth/*` require an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create a manager account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/queues` | List the manager's queues |
| POST | `/api/queues` | Create a queue `{ name }` |
| GET | `/api/queues/:id` | Get one queue |
| DELETE | `/api/queues/:id` | Delete a queue and its tokens |
| GET | `/api/queues/:id/tokens` | List tokens in a queue |
| POST | `/api/queues/:id/tokens` | Add a token `{ person_name }` |
| PATCH | `/api/tokens/:id/move` | Reorder `{ direction: "up" \| "down" }` |
| POST | `/api/tokens/:id/serve` | Call this token for service |
| POST | `/api/tokens/:id/complete` | Mark the currently-serving token done |
| DELETE | `/api/tokens/:id` | Cancel a token |
| GET | `/api/analytics` | Dashboard summary, per-queue stats, 14-day trend |

## Design notes

The queue-page "Now Serving" panel is styled like a physical service-counter
display (dark board, amber monospace digits) since that's the real-world object
this app is standing in for — it's the one element meant to be immediately
recognizable at a glance from across a room, the same way a real one would be.

## Pushing to GitHub

```bash
cd queue-app
git add -A
git commit -m "Initial commit: full-stack queue management app"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```
