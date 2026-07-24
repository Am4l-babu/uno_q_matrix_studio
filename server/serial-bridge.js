// UNO Q — USB serial bridge.
// Exposes the exact same REST + WebSocket surface as server/index.js (the
// mock device) but backs it with a real UNO Q connected over USB serial
// instead of fabricated telemetry. The studio frontend needs no changes to
// switch between the two — just run this instead of `npm run server`.
//
// Wire format: newline-delimited JSON in both directions. Outgoing display/
// brightness/effect/ota/ping commands are written as one JSON line each.
// Any JSON line read back from the board is broadcast to WebSocket clients;
// non-JSON lines (plain firmware log output) are captured as log entries so
// they're still visible in the Studio's Status Console.
// Author: Amal Babu
import express from 'express';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';

const PORT = process.env.PORT || 8080;
const SERIAL_PATH = process.env.SERIAL_PORT || '/dev/ttyACM0';
const BAUD = Number(process.env.SERIAL_BAUD || 115200);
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
  ip: SERIAL_PATH,
  firmware: 'unknown',
  ssid: 'usb-serial',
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
  serialConnected: false,
};

const log = (msg) => {
  const line = `${new Date().toISOString()} ${msg}`;
  state.logs.unshift(line);
  state.logs = state.logs.slice(0, 200);
  console.log(line);
};

let port;
let parser;
let writable = false;

function openSerial() {
  log(`opening ${SERIAL_PATH} @ ${BAUD} baud`);
  port = new SerialPort({ path: SERIAL_PATH, baudRate: BAUD }, (err) => {
    if (err) {
      writable = false;
      state.serialConnected = false;
      log(`serial open failed: ${err.message} — retrying in ${RECONNECT_MS}ms`);
      setTimeout(openSerial, RECONNECT_MS);
    }
  });

  parser = port.pipe(new ReadlineParser({ delimiter: '\n' }));

  port.on('open', () => {
    writable = true;
    state.serialConnected = true;
    log(`serial link up on ${SERIAL_PATH}`);
    broadcast({ type: 'status', ...state });
  });

  port.on('close', () => {
    writable = false;
    state.serialConnected = false;
    log('serial link closed — will retry');
    broadcast({ type: 'status', ...state });
    setTimeout(openSerial, RECONNECT_MS);
  });

  port.on('error', (err) => {
    log(`serial error: ${err.message}`);
  });

  parser.on('data', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      log(`rx (raw) ${trimmed}`);
      return;
    }
    if (parsed && typeof parsed === 'object') {
      if (parsed.type === 'status' || parsed.type === 'device') {
        Object.assign(state, parsed);
      }
      log(`rx ${trimmed}`);
      broadcast(parsed);
    }
  });
}

function writeLine(obj) {
  const line = JSON.stringify(obj) + '\n';
  if (writable && port?.writable) {
    port.write(line);
    log(`tx ${line.trim()}`);
    return true;
  }
  log(`tx dropped (serial offline): ${line.trim()}`);
  return false;
}

// ---- REST API — identical surface to the mock device ----
app.post('/api/display', (req, res) => {
  state.current = req.body;
  const ok = writeLine({ type: 'display', ...req.body });
  res.json({ ok });
});
app.post('/api/playlist', (req, res) => {
  state.playlist = req.body ?? [];
  const ok = writeLine({ type: 'playlist', items: state.playlist });
  res.json({ ok });
});
app.post('/api/brightness', (req, res) => {
  const ok = writeLine({ type: 'brightness', brightness: req.body?.brightness });
  res.json({ ok });
});
app.post('/api/effect', (req, res) => {
  const ok = writeLine({ type: 'effect', ...req.body });
  res.json({ ok });
});
app.get('/api/status', (_req, res) => res.json(state));
app.get('/api/device', (_req, res) => res.json(state));
app.get('/api/logs', (_req, res) => res.json({ logs: state.logs }));
app.post('/api/ota', (req, res) => {
  const ok = writeLine({ type: 'ota', url: req.body?.url });
  res.json({ ok });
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
      // Answer immediately for a responsive UI latency reading even if the
      // board itself doesn't echo pings.
      ws.send(JSON.stringify({ type: 'pong', ts: msg.ts }));
    }
    writeLine(msg);
  });

  ws.on('close', () => log('studio client disconnected'));
});

server.listen(PORT, () => {
  log(`UNO Q serial bridge on http://localhost:${PORT} (device: ${SERIAL_PATH})`);
  openSerial();
});
