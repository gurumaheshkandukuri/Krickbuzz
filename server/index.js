require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const authRoutes = require('./routes/auth');
const matchRoutes = require('./routes/matches');
const predictionRoutes = require('./routes/predictions');
const chatRoutes = require('./routes/chat');
const askRoutes = require('./routes/ask');
const { attachWebSocketHub } = require('./ws/hub');
const { startSimulator } = require('./services/simulator');

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
  })
);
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
  server.listen(PORT, () => {
    console.log(`[server] Krikbuzz Live API listening on port ${PORT}`);
    const intervalMs = Number(process.env.SIMULATOR_INTERVAL_MS) || 3000;
    startSimulator({ matchId: 'demo', intervalMs });
  });
}

module.exports = { app, server, wss };
