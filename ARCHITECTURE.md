# Krikbuzz Live — Architecture

This document describes the system architecture, WebSocket sequence and reconnect replay protocol, AI anti-hallucination pipeline, and horizontal scale-out design to 100,000 concurrent fans.

---

## 1. High-Level Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (Vercel)"]
    UI["React 19 + Vite 6 PWA<br/>(Tailwind 4, Framer Motion, Workbox SW)"]
    Hook["useMatchSocket.js<br/>(seq tracking + localStorage snapshot)"]
    UI <--> Hook
  end

  subgraph Server["Backend (Render)"]
    API["Express 4 REST API<br/>(/api/auth, /matches, /predictions, /chat, /ask)"]
    WS["ws 8 Hub<br/>(server/ws/hub.js)"]
    Sim["Demo Match Simulator<br/>(server/services/simulator.js)"]
    Store["matchStore.js + scoreboard.js<br/>(deterministic state derivation)"]
    Mod["moderation.js<br/>(blocklist + Groq)"]
    AI["ai.js + groq.js<br/>(async commentary, Q&A, summary)"]
    Pred["predictionService.js<br/>(lock + 10/3/0 auto-scoring)"]
  end

  subgraph Data["Persistence & External"]
    PG[("PostgreSQL (Supabase)<br/>Fallback: in-memory Maps")]
    Groq["Groq API<br/>(llama-3.1-8b-instant)"]
  end

  UI -- "HTTPS REST + Bearer JWT" --> API
  Hook <-- "WSS /ws?matchId=demo&since=<seq>" --> WS
  Sim -- "ball_status (in_air)" --> WS
  Sim -- "appendBall()" --> Store
  Sim -- "broadcastBall()" --> WS
  Sim -- "setImmediate()" --> AI
  Sim -- "scoreOverIfCompleted()" --> Pred
  API --> Store
  API --> Pred
  API --> Mod
  API --> AI
  Store <--> PG
  Mod -. "optional timeout=3s" .-> Groq
  AI -. "optional timeout=3.5-4s" .-> Groq
  AI -- "commentary / innings_summary" --> WS
  Pred -- "leaderboard" --> WS
```

### Key Responsibilities
- **React/Vite PWA (`client/`):** Renders the live broadcast scoreboard, ball-by-ball commentary, D3 charts, scorecard, squads, fixtures, over prediction widget, fan chat, and Ask AI tab. Caches the app shell and static brand assets via Workbox (`vite-plugin-pwa` with `manifest: false` pointing to [client/public/manifest.json](client/public/manifest.json)) and persists the latest match snapshot in `localStorage` (`krikbuzz_snapshot_<matchId>`).
- **Express + `ws` (`server/index.js`):** Serves REST endpoints and mounts a native `WebSocketServer` on path `/ws` sharing the same HTTP server (`http.createServer(app)`). CORS is configured from `CORS_ORIGIN`.
- **PostgreSQL + Automatic In-Memory Fallback (`server/db/pool.js`, `server/services/matchStore.js`):**
  - On startup, `initDatabase()` verifies connectivity (`SELECT 1`), applies [server/db/schema.sql](server/db/schema.sql), and idempotently seeds the `demo` match and admin user.
  - If `DATABASE_URL` is unset or PostgreSQL is unreachable, `dbAvailable` flips to `false` and the store transparently uses process-local `Map` structures (`memoryMatches`, `memoryBalls`, `memoryLastSeq`, plus fallback maps in `chat.js` and `predictionService.js`).
- **Always-Live Demo Simulator (`server/services/simulator.js`):**
  - Runs on `setInterval` (default `3000ms` via `SIMULATOR_INTERVAL_MS`).
  - When `intervalMs >= 1500`, broadcasts `{ type: "ball_status", status: "in_air" }` first, waits `1000ms`, and then executes `simulateBall('demo')`.
  - When an innings ends (`10` wickets or `total_overs * 6` legal balls), Innings 1 transitions to Innings 2; completing Innings 2 clears prior `balls` rows via `resetMatchBallsKeepSeq()` while preserving the monotonic `seq` counter so connected clients never regress or collide.
- **Groq LLM Integration (`server/services/groq.js`):** Uses native `fetch` against `https://api.groq.com/openai/v1/chat/completions` with `AbortSignal.timeout`. Any missing key, HTTP error, or timeout returns `null`, triggering deterministic fallbacks with zero downtime.

---

## 2. Exact Sequence & Reconnect Replay Flow

Sources: [server/ws/hub.js](server/ws/hub.js), [server/services/matchStore.js](server/services/matchStore.js), [client/src/hooks/useMatchSocket.js](client/src/hooks/useMatchSocket.js).

### Monotonic `seq` Allocation
- **PostgreSQL mode:** Inside a transaction (`BEGIN` … `COMMIT`), `appendBall()` computes `nextSeq = Math.max(SELECT COALESCE(MAX(seq), 0), memoryLastSeq.get(matchId)) + 1` and inserts into `balls` constrained by `UNIQUE (match_id, seq)`. Keeping `memoryLastSeq` alongside the DB max prevents `seq` reuse even after `resetMatchBallsKeepSeq()` resets a completed 2-innings demo loop.
- **In-memory mode:** Increments `memoryLastSeq.get(matchId)` sequentially starting from `1`.

### Server-Side Zero-Gap, Zero-Duplicate Replay (`server/ws/hub.js`)

```mermaid
sequenceDiagram
  participant C as Client (useMatchSocket.js)
  participant H as WS Hub (server/ws/hub.js)
  participant DB as matchStore (Postgres / Memory)
  participant S as Simulator (broadcastBall)

  C->>H: Connect /ws?matchId=demo&since=42
  Note over H: Create clientState:<br/>replaying=true, lastSentSeq=42, buffer=[]
  H->>DB: Promise.all(getMatchById, getBallsSince(demo, 42))

  par Concurrent live ball arrives during replay query
    S->>H: broadcastBall(seq=44, scoreboard)
    Note over H: client.replaying === true<br/>Push payload to client.buffer
  and Replay query resolves
    DB-->>H: missedBalls = [seq=43, seq=44]
  end

  loop For each ball in missedBalls (ascending seq)
    Note over H: Compute running scoreboard from priorPrefix + replayed balls
    H->>C: send({ type: "ball", seq: 43, scoreboard }) (lastSentSeq=43)
    H->>C: send({ type: "ball", seq: 44, scoreboard }) (lastSentSeq=44)
  end

  loop Flush client.buffer
    Note over H: Non-ball events sent immediately.<br/>Ball seq=44 <= lastSentSeq(44) -> DROPPED!
  end

  Note over H: buffer = [], replaying = false
  S->>H: broadcastBall(seq=45, scoreboard)
  H->>C: send({ type: "ball", seq: 45, scoreboard }) (lastSentSeq=45)
```

- **Why non-ball events never break `seq` ordering:** `ball_status` (`in_air`), `commentary`, `chat`, `leaderboard`, and `innings_summary` payloads do not alter `clientState.lastSentSeq` on the server or `lastSeqRef.current` on the client. During replay flush, non-ball events are forwarded while `type: "ball"` frames are strictly gated by `payload.seq > clientState.lastSentSeq`.
- **Running scoreboard during replay:** When `since > 0`, the hub also fetches `seq <= since` (`priorPrefix`) and recomputes the scoreboard incrementally for each replayed ball so reconnecting clients see accurate historical score progressions.

### Client-Side Tracking & Reconnection (`client/src/hooks/useMatchSocket.js`)
1. Tracks the highest processed delivery in both `lastSeqRef.current` and React state `lastSeq`, initialized from `initialSeq` (from the initial REST hydration).
2. Connects to `/ws?matchId=<id>&since=<lastSeqRef.current>`.
3. On incoming `message`:
   - `type === "ball_status"` updates transient `ballStatus` (`"in_air"` / `"idle"`).
   - `type === "ball"` resets `ballStatus` to `"idle"`, drops any frame where `msg.seq <= lastSeqRef.current` (client-side deduplication), advances `lastSeqRef.current`, computes end-to-end latency delta if `msg.createdAt` is within 30s, and invokes `onBall`.
   - `commentary`, `chat`, `leaderboard`, and `innings_summary` dispatch straight to their callbacks without mutating `lastSeqRef`.
4. On unexpected `close` (or `error`, which closes the socket), schedules reconnect with linear backoff capped at 4s: `delay = Math.min(4000, 600 * attempt)`.
5. Includes a built-in **Simulate Reconnect** flow (`simulateReconnect()`) that records `heldSeq`, intentionally closes the socket for `3200ms` (`connectionState = "simulated-offline"`), reconnects with `?since=<heldSeq>`, counts caught-up live deliveries over a `900ms` burst window, and surfaces a catch-up summary notice.

---

## 3. AI Anti-Hallucination Pipeline

Source: [server/services/ai.js](server/services/ai.js), [server/services/groq.js](server/services/groq.js), [server/services/moderation.js](server/services/moderation.js).

```mermaid
flowchart TD
  Q["User Question<br/>POST /api/matches/:id/ask"] --> Fetch["Load stored balls<br/>getAllBalls(matchId)"]
  Fetch --> Compute["computeGroundedMatchStats()<br/>Deterministic JS aggregation:<br/>scoreboard, batsmanStats, bowlerStats,<br/>fours, sixes, totalExtras, recentBalls"]
  Compute --> KeyCheck{"GROQ_API_KEY<br/>configured?"}
  KeyCheck -- "Yes" --> Groq["callGroq(temperature: 0, maxTokens: 180, timeoutMs: 4000)<br/>System prompt enforces strict JSON grounding<br/>& explicit refusal on missing/future facts"]
  Groq --> Valid{"Non-empty<br/>response?"}
  Valid -- "Yes" --> Resp["Return { answer }"]
  Valid -- "No (timeout / error)" --> Det["answerDeterministically(stats, question)<br/>Rule-based answers from stats JSON,<br/>refusal for unknown/future queries"]
  KeyCheck -- "No" --> Det
  Det --> Resp
```

### Guardrails Across All Four AI Flows
1. **Ask the Match (`answerMatchQuestion`):**
   - **Compute before prompt:** All numerical aggregations (`runs`, `wickets`, `overs`, `runRate`, `batsmanStats`, `bowlerStats`, `fours`, `sixes`, `totalExtras`, `topScorer`, `topBowler`, `recentBalls`) are computed deterministically in Node.js from persisted `balls` rows *before* invoking the LLM.
   - **Zero creativity:** Calls Groq with `temperature: 0` and a system prompt forbidding invented numbers, players, or outcomes and requiring explicit refusal for unanswerable questions (future tournaments, weather, off-match trivia).
   - **Deterministic fallback:** If Groq is unavailable, `answerDeterministically()` answers supported stat lookups directly from `stats` and returns a standardized refusal string for out-of-scope questions.
2. **Live Ball Commentary (`generateBallCommentaryAsync`):**
   - **Non-blocking:** Scheduled inside `setImmediate()` *after* `broadcastBall()` completes, so LLM latency never delays live score delivery.
   - **Minimal context:** Passes only the single ball's JSON (`over`, `ballInOver`, `batsman`, `bowler`, `runs`, `extras`, `extraType`, `isWicket`, `wicketType`) at `temperature: 0.4`, `timeoutMs: 3500`. Updates DB via `updateBallCommentary()` and emits a separate `{ type: "commentary", seq, commentary }` event. Falls back to `buildDeterministicCommentary()`.
3. **Innings Summary (`generateInningsSummaryAsync`):**
   - Fires via `setImmediate()` when an innings ends; passes only `computeGroundedMatchStats()` JSON with `temperature: 0.2`, `timeoutMs: 4000`, validates a parsed JSON array of 3 non-empty strings, and falls back to `buildDeterministicInningsSummary()`.
4. **Chat Moderation (`moderateChatMessage`):**
   - Runs a synchronous regex blocklist (`checkDeterministicBlocklist`) first for zero-latency blocking (`422`), followed by Groq JSON classification (`{"abusive": true|false}`) at `temperature: 0`, `timeoutMs: 3000`.

---

## 4. Scaling to 100,000 Concurrent Fans (Redis Pub/Sub Blueprint)

### What Breaks First on the Current Single-Node Design
1. **Single-process WS broadcast loop:** One Node.js event loop calling `ws.send()` synchronously across 100,000 open sockets blocks event-loop ticks, pushes delivery tail latency past `1s`, and hits OS file-descriptor / RSS memory limits (~1–2 GB just for socket buffers and JSON payloads).
2. **Reconnect thundering herd on PostgreSQL:** After a brief network blip or match wicket spike, tens of thousands of clients reconnecting simultaneously with `?since=<seq>` each trigger `getBallsSince(matchId, since)` + `getBallsSince(matchId, 0)` (in `hub.js` for `priorPrefix`) directly against Postgres, saturating connection pools.
3. **Process-local state:** `clientsByMatch` (WS rooms), `userMessageTimestamps` (chat rate-limiter), and `memoryLastSeq` only live inside one Node process. Running multiple replicas without shared coordination splits fan-out and breaks per-user rate limits.

### Target Scale-Out Architecture

```mermaid
flowchart LR
  Fans["100,000 Concurrent Fans<br/>(Web + Mobile PWA)"] --> LB["L7 Load Balancer<br/>(TLS + WS Sticky Upgrade)"]

  LB --> WS1["WS Gateway Node 1<br/>(~25k sockets)"]
  LB --> WS2["WS Gateway Node 2<br/>(~25k sockets)"]
  LB --> WS3["WS Gateway Node 3<br/>(~25k sockets)"]
  LB --> WS4["WS Gateway Node 4<br/>(~25k sockets)"]

  Writer["Match Writer / Simulator Service<br/>(Single Leader)"] -->|1. Commit ball w/ seq| PG[("PostgreSQL Primary<br/>+ Read Replicas")]
  Writer -->|2. LPUSH/ZADD ring buffer| Redis[("Redis Cluster<br/>Pub/Sub + Replay Ring Buffer<br/>+ Rate Limit Counters")]
  Writer -->|3. PUBLISH match:demo| Redis

  Redis -->|SUBSCRIBE match:demo| WS1
  Redis -->|SUBSCRIBE match:demo| WS2
  Redis -->|SUBSCRIBE match:demo| WS3
  Redis -->|SUBSCRIBE match:demo| WS4

  WS1 -. "Replay since=<seq> from cache" .-> Redis
```

### Concrete Changes Required
1. **Redis Pub/Sub for Fan-Out:** Decouple match ingestion from socket delivery. The single writer commits a ball with a monotonic Postgres `BIGSERIAL`/sequence-backed `seq` and publishes the pre-serialized JSON frame once to channel `match:<id>`. Every stateless WS gateway node subscribes and fans out only to its local sockets (~20–25k per node across 4–5 nodes), avoiding cross-node duplicate serialization.
2. **Redis Replay Ring Buffer (Eliminate Postgres Reconnect Storms):** Store the latest `N` serialized `{ ball, scoreboard }` frames per match in a Redis Sorted Set (`ZADD match:<id>:balls <seq> <json>`) or Stream (`XADD`). Serve `since=<seq>` replays directly from Redis (`ZRANGEBYSCORE` / `XRANGE`), keeping PostgreSQL as the durable source of truth and only touching Postgres if a client falls behind the buffer window.
3. **Coalesced Scoreboard Snapshots:** Cache the precomputed scoreboard per `(matchId, seq)` on write so `hub.js` no longer queries `allPriorBalls` and runs `computeScoreboard()` per reconnecting client inside an `O(B)` loop.
4. **Distributed Rate Limiting & Backpressure:** Move chat sliding-window counters from the in-memory `Map` in `server/routes/chat.js` to Redis atomic counters/Lua scripts, enforce `maxPayload` and slow-consumer `bufferedAmount` checks on WS sockets, and add slight client reconnect jitter to flatten post-wicket reconnection spikes.
5. **Pre-Serialized Frames & Horizontal Scaling:** Serialize each `ball` frame once per match event, tune Linux `ulimit -n` and kernel TCP socket buffers on gateway pods, and autoscale WS nodes behind an L7 load balancer on active socket count and event-loop lag.
