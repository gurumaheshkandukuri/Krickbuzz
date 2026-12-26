# Krikbuzz Live

A real-time, mobile-first cricket match centre featuring WebSocket ball-by-ball streaming with zero-gap reconnect replay, live over predictions and leaderboard scoring, rate-limited & moderated fan chat, non-blocking AI commentary, grounded AI match Q&A, and offline-capable PWA packaging.

---

## Live Deployments

- **Frontend (Vercel):** https://krikbuzz-live-ebon.vercel.app
- **Backend HTTP API (Render):** https://krikbuzz-api-d35c.onrender.com
- **Backend WebSocket (Render):** `wss://krikbuzz-api-d35c.onrender.com/ws`
- **Health Check:** https://krikbuzz-api-d35c.onrender.com/api/health

> Deep architectural details, sequence/replay flow diagrams, AI grounding pipeline, and the 100k-fan Redis Pub/Sub scaling plan live in [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Tech Stack

| Layer | Technology | Hosting |
| --- | --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS 4, Framer Motion, Radix Dialog, `d3-scale`, `lucide-react`, `vite-plugin-pwa` (Workbox SW + `public/manifest.json`) | Vercel |
| **Backend & WS Hub** | Node.js, Express 4, native `ws` 8, `cors`, `dotenv`, `bcryptjs`, `jsonwebtoken`, built-in `demo` match simulator | Render |
| **Database** | PostgreSQL (`pg` 8) with automatic in-memory fallback when `DATABASE_URL` is unset or unreachable | Supabase PostgreSQL |
| **AI Layer** | Groq Chat Completions API (default model: `llama-3.1-8b-instant`) with deterministic local fallbacks for commentary, moderation, Q&A, and innings summaries | Groq |

---

## Local Setup

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
# Optional when DATABASE_URL is configured (schema + demo match + admin seed also run on boot):
npm run seed
npm start
```
The server starts on `PORT` (default `4000`) and launches the always-live `demo` match simulator (default `SIMULATOR_INTERVAL_MS=3000`, emitting a `ball_status: "in_air"` pre-delivery event ~1s before each ball).

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
# If server runs on port 4000, set VITE_PROXY_TARGET=http://localhost:4000 in client/.env
npm run dev
```

### 3. Tests, Verification & Production Build
```bash
# Backend unit/integration suite (auth, scoreboard, 50-client WS fan-out, replay, predictions, chat, AI)
cd server
npm test

# Live deployment contract & 50-client WebSocket load verification
node scripts/verifyAll.js

# Frontend production bundle + PWA precache generation
cd ../client
npm run build
```

---

## Environment Variables (Names Only)

Never commit `.env` files or secret values.

### Backend (`server/`)
| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP and WebSocket listen port |
| `DATABASE_URL` | PostgreSQL connection string (omitted/unreachable triggers in-memory fallback) |
| `JWT_SECRET` | Signing key for Bearer JWT authentication tokens |
| `GROQ_API_KEY` | API key for Groq Chat Completions (optional; deterministic fallback used if unset) |
| `GROQ_MODEL` | Optional Groq model override |
| `CORS_ORIGIN` | Allowed comma-separated frontend origins |
| `ADMIN_EMAIL` | Seeded admin account email |
| `ADMIN_PASSWORD` | Seeded admin account password |
| `ADMIN_NAME` | Seeded admin account display name |
| `SIMULATOR_INTERVAL_MS` | Optional interval override for the always-live `demo` simulator |
| `VERIFY_API_URL` | Optional HTTP target override for `server/scripts/verifyAll.js` |
| `VERIFY_WS_URL` | Optional WebSocket target override for `server/scripts/verifyAll.js` |

### Frontend (`client/`)
| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Base URL for backend HTTP API calls in production builds |
| `VITE_WS_URL` | Base URL for backend WebSocket connections in production builds |
| `VITE_PROXY_TARGET` | Local Vite dev-server proxy target for `/api` and `/ws` |

---

## API & WebSocket Contract Summary

### HTTP Endpoints
| Endpoint | Auth | Contract |
| --- | --- | --- |
| `GET /api/health` | Public | `200` `{ "status": "ok" }` |
| `POST /api/auth/signup` | Public | `{ email, password, name }` → `201` `{ token, user }` (server always forces `role: "fan"`, ignoring any client-supplied role) |
| `POST /api/auth/login` | Public | `{ email, password }` → `200` `{ token, user }` (Bearer JWT) |
| `GET /api/matches` | Public | `200` `{ matches: [...] }` enriched with computed `scoreboard` (`runs`, `wickets`, `legalBalls`, `overs`, `runRate`, `currentInnings`, `lastSeq`) |
| `GET /api/matches/:id/balls?since=<seq>` | Public | `200` `{ balls: [...] }` strictly ordered `seq > since` (`ASC`) |
| `POST /api/matches/:id/simulate` | Admin | `201` `{ ball, scoreboard }`; returns `401` if unauthenticated, `403` for `fan` |
| `POST /api/matches/:id/predictions` | Bearer | `{ innings, over, bucket }` (`0-5`, `6-10`, `11+`) → `201` `{ prediction }`; invalid input → `400`; started/locked over or duplicate user/over → `409`; auto-scored `10` (exact) / `3` (adjacent) / `0` |
| `GET /api/matches/:id/leaderboard` | Public | `200` `{ leaderboard: [...] }` |
| `GET /api/matches/:id/chat` | Public | `200` `{ messages: [...] }` (last 50 messages in chronological order) |
| `POST /api/matches/:id/chat` | Bearer | `{ text }` (≤ 500 chars) → `201`; rate-limited to `5` msgs / `10s` (`429`); blocked by local blocklist + AI moderation (`422`) |
| `POST /api/matches/:id/ask` | Public | `{ question }` (≤ 300 chars) → `200` `{ "answer": "..." }` grounded strictly in stored match stats |

### WebSocket Channel (`WS /ws?matchId=<id>&since=<seq>`)
Replays missed `ball` events (`seq > since`) in strict ascending `seq` order while buffering concurrent live events and deduplicating before flushing, then streams live updates:
- `type: "ball_status"` — `{ status: "in_air" }` pre-delivery telemetry event (~1s before simulated ball; does not increment `seq`).
- `type: "ball"` — `{ type: "ball", seq, innings, over, ballInOver, runs, extras, extraType, isWicket, batsman, bowler, scoreboard, ... }` strictly increasing integer `seq`.
- `type: "commentary"` — async 1-line commentary update attached to a `seq` after `ball` fan-out.
- `type: "chat"` — newly persisted, moderated fan chat message.
- `type: "leaderboard"` — updated rankings broadcast when an over completes and predictions are scored.
- `type: "innings_summary"` — async 3-highlight grounded summary broadcast when an innings concludes.

---

## Deployment Blueprint

- **PostgreSQL (Supabase):** Apply [server/db/schema.sql](server/db/schema.sql) and configure `DATABASE_URL` (schema creation, `demo` match, and admin seeding also run idempotently during server startup via `initDatabase()`).
- **Backend (Render):** Defined in [render.yaml](render.yaml) (`rootDir: server`, `healthCheckPath: /api/health`).
- **Frontend (Vercel):** Deployed from `client/` with SPA rewrites in [client/vercel.json](client/vercel.json) and brand assets/manifest in `client/public/`.
