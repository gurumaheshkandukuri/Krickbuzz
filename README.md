# Krikbuzz Live

A real-time, mobile-first cricket match centre with WebSocket ball-by-ball streaming, reconnect replay, over predictions, moderated fan chat, non-blocking AI commentary, and grounded AI match Q&A.

---

## Architecture Overview

| Layer | Stack | Hosting (Zero-Cost) |
| --- | --- | --- |
| **Frontend** | React + Vite + Tailwind CSS + `vite-plugin-pwa` (Offline Scorecard PWA) | Vercel (Free Tier) |
| **Backend & WS Hub** | Node.js + Express + native `ws` + always-live ball simulator | Render (Free Tier) |
| **Database** | PostgreSQL (`pg`) with automatic in-memory fallback for local tests | Supabase PostgreSQL (Free Tier) |
| **AI (Commentary, Moderation, Q&A, Summary)** | Groq API (`llama-3.1-8b-instant`) with deterministic fallback | Groq Free Tier |

---

## Required API & WebSocket Contract

| Endpoint / Channel | Auth | Behavior |
| --- | --- | --- |
| `GET /api/health` | Public | Returns `{ "status": "ok" }` |
| `POST /api/auth/signup` | Public | `{ email, password, name }` → `{ token, user }` (server always forces `role: "fan"`) |
| `POST /api/auth/login` | Public | `{ email, password }` → `{ token, user }` (Bearer JWT) |
| `GET /api/matches` | Public | Returns matches with live computed `scoreboard` (`runs`, `wickets`, `overs`, `runRate`, `lastSeq`) |
| `GET /api/matches/:id/balls?since=<seq>` | Public | Returns `{ "balls": [...] }` with `seq > since` ordered by `seq ASC` |
| `WS /ws?matchId=<id>&since=<seq>` | Public | Replays missed balls (`seq > since`) in order before live stream; emits `{ type: "ball", seq, ... }`, `commentary`, `chat`, `leaderboard`, `innings_summary` |
| `POST /api/matches/:id/predictions` | Bearer | `{ innings, over, bucket }` (`0-5`, `6-10`, `11+`); locked once over starts (`409`); max 1 per user/over (`409`); scored `10` / `3` / `0` |
| `GET /api/matches/:id/leaderboard` | Public | Returns ranked `{ userId, name, points, correctPredictions, totalPredictions }` |
| `GET /api/matches/:id/chat` | Public | Returns last 50 chat messages |
| `POST /api/matches/:id/chat` | Bearer | `{ text }`; rate-limited (`5` msgs / `10s` → `429`); AI-moderated (`422` on abuse) |
| `POST /api/matches/:id/ask` | Public | `{ question }` → `{ "answer": "..." }` strictly grounded in stored match stats |
| `POST /api/matches/:id/simulate` | Admin | Admin-only (`403` for `fan`); triggers next delivery and broadcasts immediately |

---

## Local Development

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
# Optional if DATABASE_URL is configured in .env:
npm run seed
npm start
```
The always-live `demo` match simulator automatically emits a delivery every 3 seconds.

### 2. Frontend (`client/`)
```bash
cd client
cp .env.example .env
npm install
# If server runs on port 4000, set VITE_PROXY_TARGET=http://localhost:4000 in client/.env
npm run dev
```

### 3. Tests & Production Build
```bash
# Backend contract, 50-client WS fan-out, reconnect replay, predictions, chat & AI tests
cd server
npm test

# Frontend production + PWA service worker build
cd ../client
npm run build
```

---

## Zero-Cost Deployment (Render + Vercel + Supabase)

1. **Supabase:** Create a project and run [server/db/schema.sql](server/db/schema.sql) in the SQL Editor, then copy the Postgres connection string (`DATABASE_URL`).
2. **Render (Backend):** Connect this repository using [render.yaml](render.yaml). Set `DATABASE_URL`, `GROQ_API_KEY`, `CORS_ORIGIN` (your Vercel URL), and `ADMIN_PASSWORD`. Run `npm run seed` once via Render Shell to seed `demo` and the admin account.
3. **Keep-Alive Ping:** Add a free `cron-job.org` monitor pinging `https://<your-render-service>.onrender.com/api/health` every 10 minutes to prevent free-tier cold sleep during evaluation.
4. **Vercel (Frontend):** Import the `client/` directory (SPA rewrites configured in [client/vercel.json](client/vercel.json)). Set `VITE_API_URL=https://<your-render-service>.onrender.com` and `VITE_WS_URL=wss://<your-render-service>.onrender.com`.

---

## Walkthrough Architecture Notes

1. **How a reconnecting fan gets missed balls without gaps or duplicates:**
   - Every delivery is persisted with a strictly increasing integer `seq`. The client tracks `lastSeq` and reconnects to `/ws?matchId=demo&since=<lastSeq>`.
   - On connection, [server/ws/hub.js](server/ws/hub.js) sets `replaying = true` and buffers any concurrent live `broadcastBall` events while fetching `seq > since` in ascending order. Once replay finishes, it flushes the buffer and deduplicates any message with `seq <= lastSentSeq`.

2. **How AI hallucination is prevented in "Ask the Match" (`M6b`):**
   - [server/services/ai.js](server/services/ai.js) computes all match totals (`runs`, `wickets`, `overs`, `runRate`, `batsmanStats`, `bowlerStats`, `fours`, `sixes`) deterministically in Node.js from stored `balls` rows first.
   - Only that computed JSON summary is passed to Groq with a strict instruction to never invent numbers or players and to explicitly refuse unanswerable questions (e.g., future tournaments or off-match trivia).

3. **What breaks first at 100,000 concurrent fans (and how to scale):**
   - **First bottleneck:** A single Node.js WebSocket event loop broadcasting 100k frames synchronously, plus a thundering herd of `SELECT * FROM balls WHERE seq > $2` queries on PostgreSQL during a simultaneous reconnect spike.
   - **Scale-out fix:** Horizontally shard WS connections across multiple stateless nodes behind a load balancer using **Redis Pub/Sub (`G1`)** for ball fan-out, and serve `since=<seq>` replays from an in-memory/Redis ring buffer of recent balls instead of hitting Postgres per socket.
