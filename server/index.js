require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const authRoutes = require('./routes/auth');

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

app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.on('error', (err) => {
    console.error('[ws] Socket error:', err);
  });
});

const PORT = Number(process.env.PORT) || 4000;

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[server] Krikbuzz Live API listening on port ${PORT}`);
  });
}

module.exports = { app, server, wss };
