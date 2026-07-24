// UNO Q — mock device server (REST + WebSocket).
// Simulates the on-device firmware so the studio can be developed without
// hardware. Swap this for the real ESP8266/ESP32 endpoint in production.
// Author: Amal Babu
import express from 'express';
import http from 'node:http';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8080;
const app = express();
app.use(express.json());

// CORS for local development.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const state = {
  name: 'UNO Q',
  ip: '192.168.4.1',
  firmware: 'v1.0.0',
  ssid: 'UNO-Q-AP',
  rssi: -52,
  battery: 87,
  temperature: 41,
  memoryUsed: 38,
  cpu: 22,
  storage: 12,
  latency: 8,
  uptime: 0,
  current: null,
  playlist: [],
  logs: [],
};

const log = (msg) => {
  const line = `${new Date().toISOString()} ${msg}`;
  state.logs.unshift(line);
  state.logs = state.logs.slice(0, 100);
  console.log(line);
};

// ---- REST API (matches the SRS §20 surface) ----
app.post('/api/display', (req, res) => {
  state.current = req.body;
  log(`display "${req.body?.text ?? ''}"`);
  res.json({ ok: true });
});
app.post('/api/playlist', (req, res) => {
  state.playlist = req.body ?? [];
  log(`playlist ${state.playlist.length} items`);
  res.json({ ok: true });
});
app.post('/api/brightness', (req, res) => {
  log(`brightness ${req.body?.brightness}`);
  res.json({ ok: true });
});
app.post('/api/effect', (req, res) => {
  log(`effect ${req.body?.effect}`);
  res.json({ ok: true });
});
app.get('/api/status', (_req, res) => res.json(state));
app.get('/api/device', (_req, res) => res.json(state));
app.get('/api/logs', (_req, res) => res.json({ logs: state.logs }));
app.post('/api/ota', (req, res) => {
  log(`OTA ${req.body?.url}`);
  res.json({ ok: true });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  log('client connected');
  ws.send(JSON.stringify({ type: 'device', ...state }));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    switch (msg.type) {
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong', ts: msg.ts }));
        break;
      case 'display':
        state.current = msg;
        log(`ws display "${msg.text}"`);
        ws.send(JSON.stringify({ type: 'ack', of: 'display' }));
        break;
      case 'restart':
        log('restart requested');
        state.uptime = 0;
        break;
      case 'ota':
        log(`OTA ${msg.url}`);
        break;
      default:
        break;
    }
  });

  ws.on('close', () => log('client disconnected'));
});

// Broadcast drifting telemetry every 2s.
setInterval(() => {
  state.uptime += 2;
  state.cpu = clamp(state.cpu + rand(8), 5, 95);
  state.temperature = clamp(state.temperature + rand(2), 30, 65);
  state.rssi = clamp(state.rssi + rand(4), -90, -40);
  const payload = JSON.stringify({ type: 'status', ...state });
  wss.clients.forEach((c) => c.readyState === 1 && c.send(payload));
}, 2000);

const rand = (spread) => Math.round((Math.random() - 0.5) * spread);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

server.listen(PORT, () => log(`UNO Q mock device on http://localhost:${PORT}`));
