require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const { initDatabase } = require('./db/pool');
const authRoutes = require('./routes/auth');
const matchRoutes = require('./routes/matches');
const predictionRoutes = require('./routes/predictions');
const chatRoutes = require('./routes/chat');
const askRoutes = require('./routes/ask');
const { attachWebSocketHub } = require('./ws/hub');
const { startSimulator } = require('./services/simulator');

const app = express();

const rawOrigins = (process.env.CORS_ORIGIN || '*')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || rawOrigins.includes('*')) {
      return callback(null, true);
    }
    const normalized = origin.replace(/\/+$/, '');
    if (rawOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/matches', predictionRoutes);
app.use('/api/matches', chatRoutes);
app.use('/api/matches', askRoutes);

app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
attachWebSocketHub(wss);

const PORT = Number(process.env.PORT) || 4000;

if (require.main === module) {
  initDatabase()
    .catch(() => false)
    .finally(() => {
      server.listen(PORT, () => {
        console.log(`[server] Krikbuzz Live API listening on port ${PORT}`);
        const intervalMs = Number(process.env.SIMULATOR_INTERVAL_MS) || 3000;
        startSimulator({ matchId: 'demo', intervalMs });
      });
    });
}

module.exports = { app, server, wss };
