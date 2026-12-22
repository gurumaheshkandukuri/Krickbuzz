# Krikbuzz Live — Architecture & Quality Constraints

## 1. Zero-Cost Tech Stack
- **Frontend (Mobile-First):** React + Vite + Tailwind CSS (Vercel free tier)
- **Backend:** Node.js + Express + native `ws` (Render free tier)
- **Database:** Supabase PostgreSQL (`pg` driver)
- **LLM Provider:** Groq API (`GROQ_API_KEY`, free tier) with a deterministic fallback when no API key is configured so tests and local runs never break.
- **Realtime Scale-Out (G1):** Redis pub/sub (Upstash free tier / local Redis) when scaling across multiple WebSocket instances.

## 2. Design Tokens — CREX-Inspired Dark Neumorphism (Soft UI)
- **Canvas Background:** `#111927` (CREX deep navy-slate)
- **Neumorphic Surface:** `#162032`
- **Raised Shadow (cards, scoreboard, buttons):** `7px 7px 16px rgba(6, 10, 18, 0.72), -5px -5px 14px rgba(38, 56, 86, 0.35)`
- **Soft Raised Shadow (pills, ball badges, chips):** `4px 4px 9px rgba(6, 10, 18, 0.65), -3px -3px 8px rgba(38, 56, 86, 0.30)`
- **Inset / Pressed Shadow (inputs, active tabs, "This Over" track):** `inset 4px 4px 9px rgba(6, 10, 18, 0.75), inset -3px -3px 8px rgba(38, 56, 86, 0.28)`
- **Hairline Border:** `1px solid rgba(255, 255, 255, 0.04)` (no harsh wireframe borders)
- **Border Radius:** `18px–22px` cards, `14px` buttons/inputs, `9999px` badges/pills
- **Semantic Accents:**
  - Primary / Secondary Text: `#F1F5F9` / `#8FA0B8`
  - Live / Active / Success: `#00D67D`
  - Primary Brand Accent: `#1DA1F2`
  - Wicket (`W`): `#FF4D4F`
  - Four (`4`): `#00C2FF`
  - Six (`6`): `#FFB020`
- **Typography:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` for all scores, overs, run rates, sequence numbers, and timers.

## 3. Required API & WebSocket Contract
- `GET /api/health` → `{ "status": "ok" }`
- `POST /api/auth/signup` `{ email, password, name }` → `{ "token": "...", "user": { id, email, name, role } }` (Server always forces `role: "fan"`).
- `POST /api/auth/login` `{ email, password }` → `{ "token": "...", "user": { id, email, name, role } }` (Bearer token auth).
- `GET /api/matches` → list of matches with live state.
- `GET /api/matches/:id/balls?since=<seq>` → `{ "balls": [...] }` every ball with `seq > since`, ordered by `seq ASC`.
- `WS /ws?matchId=<id>&since=<seq>` → replays missed balls (`seq > since`) in order before streaming live balls. Every ball message is JSON with `"type": "ball"` and an increasing integer `"seq"`.
- `POST /api/matches/:id/predictions` `{ innings, over, bucket }` (`"0-5"`, `"6-10"`, `"11+"`) → locked when the over starts, max 1 prediction per fan per over, scored after over completion (`10` exact, `3` adjacent bucket, `0` otherwise).
- `GET /api/matches/:id/leaderboard` → ranked fan scores for the match.
- `POST /api/matches/:id/chat` `{ text }` → realtime broadcast per match; rate-limited to `5` messages per `10` seconds per user; AI-moderated (returns HTTP `422` on abuse).
- `POST /api/matches/:id/ask` `{ question }` → `{ "answer": "..." }` strictly grounded in stored match data; never invents numbers; refuses unanswerable questions.
- `POST /api/matches/:id/simulate` → **admin only** (`403` for `fan`).

## 4. Core Requirements & Guardrails
- **M1 (Auth & Roles):** Passwords hashed with `bcryptjs`; JWT Bearer tokens; `fan` and `admin` roles enforced server-side.
- **M2 (Live Feed):** Every ball persisted with monotonic `seq`; scoreboard computes runs, wickets, overs (legal balls only: excludes wides/no-balls from ball count), and run rate accurately to the ball.
- **M3 (Realtime):** WebSocket fan-out `< 1s`; reconnect replay delivers every missed ball in order before live balls.
- **M4 (Predictions):** Server-side locking once an over begins; `UNIQUE (user_id, match_id, innings, over_num)` enforced at DB level.
- **M5 (Fan Chat):** Per-user sliding-window rate limit (5 msgs / 10s) + AI moderation (`422` on abuse).
- **M6 (AI):**
  - 1-line commentary per ball generated asynchronously from ball data only — **never blocks** the live feed or WebSocket fan-out.
  - "Ask the match" answers strictly from stored DB aggregates/rows, never hallucinates stats.
- **M7 (Product Quality):** Mobile-first responsive UI, explicit loading/empty/error states, keyboard navigation, and screen-reader basics.
