// UNO Q — Wi-Fi relay.
// Same REST + WebSocket surface the studio frontend already speaks (see
// server/index.js and server/serial-bridge.js), but backed by a plain TCP
// connection to the UNO Q's on-board matrix service instead of USB serial.
//
// On real hardware, the counterpart is firmware/uno_q_matrix_wifi — a sketch
// for the MCU (Zephyr) side that opens a TCP listener via Arduino's
// Bridge/BridgeTCPServer, which is proxied through the Linux side's Wi-Fi.
// That's the only way to reach the on-board matrix without a USB cable: the
// matrix is wired to the MCU, not the Linux SoC, and the two only talk to
// each other over Arduino's RPC Bridge.
//
// The device target (host/port) is runtime-configurable via GET/POST
// /api/config, so the studio's Settings panel can point this relay at a
// board's IP without restarting it or editing .env files.
// Author: Amal Babu
import express from 'express';
import http from 'node:http';
import net from 'node:net';
import { WebSocketServer } from 'ws';

const PORT = process.env.PORT || 8080;
const RECONNECT_MS = 2000;

const app = express();
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const state = {
  name: 'UNO Q',
  ip: '',
  firmware: 'unknown',
  ssid: 'wifi',
  rssi: 0,
  battery: 0,
  temperature: 0,
  memoryUsed: 0,
  cpu: 0,
  storage: 0,
  latency: 0,
  uptime: 0,
  current: null,
  playlist: [],
  logs: [],
  deviceConnected: false,
};

let deviceHost = process.env.DEVICE_HOST || '';
let devicePort = Number(process.env.DEVICE_PORT || 8090);

const log = (msg) => {
  const line = `${new Date().toISOString()} ${msg}`;
  state.logs.unshift(line);
  state.logs = state.logs.slice(0, 200);
  console.log(line);
};

let socket;
let writable = false;
let reconnectTimer;
let rxBuffer = '';
let manuallyClosed = false;

function closeSocket() {
  clearTimeout(reconnectTimer);
  if (socket) {
    socket.removeAllListeners();
    socket.destroy();
    socket = undefined;
  }
  writable = false;
  state.deviceConnected = false;
}

function connectDevice() {
  clearTimeout(reconnectTimer);
  if (!deviceHost) {
    log('no device host configured — waiting for Settings → connect');
    return;
  }

  manuallyClosed = false;
  log(`connecting to ${deviceHost}:${devicePort}`);
  socket = new net.Socket();
  rxBuffer = '';

  socket.connect(devicePort, deviceHost, () => {
    writable = true;
    state.deviceConnected = true;
    state.ip = `${deviceHost}:${devicePort}`;
    log(`device link up (${deviceHost}:${devicePort})`);
    broadcast({ type: 'status', ...state });
  });

  socket.on('data', (chunk) => {
    rxBuffer += chunk.toString('utf8');
    let idx;
    while ((idx = rxBuffer.indexOf('\n')) >= 0) {
      const line = rxBuffer.slice(0, idx).trim();
      rxBuffer = rxBuffer.slice(idx + 1);
      if (!line) continue;
      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch {
        log(`rx (raw) ${line}`);
        continue;
      }
      if (parsed && typeof parsed === 'object') {
        if (parsed.type === 'status' || parsed.type === 'device') Object.assign(state, parsed);
        log(`rx ${line}`);
        broadcast(parsed);
      }
    }
  });

  socket.on('close', () => {
    writable = false;
    state.deviceConnected = false;
    broadcast({ type: 'status', ...state });
    if (!manuallyClosed) {
      log(`device link closed — retrying in ${RECONNECT_MS}ms`);
      reconnectTimer = setTimeout(connectDevice, RECONNECT_MS);
    }
  });

  socket.on('error', (err) => {
    log(`device socket error: ${err.message}`);
  });
}

function writeLine(obj) {
  const line = JSON.stringify(obj) + '\n';
  if (writable && socket?.writable) {
    socket.write(line);
    log(`tx ${line.trim()}`);
    return true;
  }
  log(`tx dropped (device offline): ${line.trim()}`);
  return false;
}

// ---- REST API — identical surface to the mock device / serial bridge ----
app.post('/api/display', (req, res) => {
  state.current = req.body;
  res.json({ ok: writeLine({ type: 'display', ...req.body }) });
});
app.post('/api/playlist', (req, res) => {
  state.playlist = req.body ?? [];
  res.json({ ok: writeLine({ type: 'playlist', items: state.playlist }) });
});
app.post('/api/brightness', (req, res) => {
  res.json({ ok: writeLine({ type: 'brightness', brightness: req.body?.brightness }) });
});
app.post('/api/effect', (req, res) => {
  res.json({ ok: writeLine({ type: 'effect', ...req.body }) });
});
app.get('/api/status', (_req, res) => res.json(state));
app.get('/api/device', (_req, res) => res.json(state));
app.get('/api/logs', (_req, res) => res.json({ logs: state.logs }));
app.post('/api/ota', (req, res) => {
  res.json({ ok: writeLine({ type: 'ota', url: req.body?.url }) });
});

// ---- Runtime target configuration (the "Wi-Fi option" the studio calls) ----
app.get('/api/config', (_req, res) => {
  res.json({ host: deviceHost, port: devicePort, connected: state.deviceConnected });
});
app.post('/api/config', (req, res) => {
  const { host, port } = req.body ?? {};
  if (typeof host !== 'string' || !host.trim()) {
    return res.status(400).json({ ok: false, error: 'host is required' });
  }
  deviceHost = host.trim();
  devicePort = Number(port) > 0 ? Number(port) : 8090;
  log(`target changed → ${deviceHost}:${devicePort}`);
  closeSocket();
  connectDevice();
  res.json({ ok: true, host: deviceHost, port: devicePort });
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(payload) {
  const data = JSON.stringify(payload);
  wss.clients.forEach((c) => c.readyState === 1 && c.send(data));
}

wss.on('connection', (ws) => {
  log('studio client connected');
  ws.send(JSON.stringify({ type: 'device', ...state }));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (msg.type === 'ping') {
      ws.send(JSON.stringify({ type: 'pong', ts: msg.ts }));
    }
    writeLine(msg);
  });

  ws.on('close', () => log('studio client disconnected'));
});

server.listen(PORT, () => {
  log(`UNO Q Wi-Fi relay on http://localhost:${PORT}`);
  connectDevice();
});
