# UNO Q Studio

A premium IoT dashboard for controlling a **UNO Q Wi-Fi LED display**. Built to
feel like a blend of Figma, Home Assistant, Nothing OS and Apple Home — a
glassmorphic, dark-first, 60 FPS studio for authoring, previewing and pushing
LED messages in real time.

**Designed & built by Amal Babu.**

---

## Highlights

- 🎛 **Live LED preview** — a canvas matrix engine that renders your exact text
  with 21 animated effects (scroll, blink, fade, rainbow, fire, matrix rain,
  typewriter, and more), each with its own live thumbnail.
- ✍️ **Multilingual editor** — full Unicode, emoji, Malayalam and RTL support,
  with word/char counts, estimated runtime, templates, find & replace, and
  undo/redo history.
- 🔠 **Fonts & layout** — 11 font styles plus letter/word spacing, alignment,
  padding, rotation, mirror and flip.
- ⚙️ **Scroll & blink engines** — every timing parameter from the spec: speed,
  FPS, acceleration, delays, per-word/sentence pauses, loop count, infinite,
  reverse, smooth, continuous, wrap.
- 📃 **Playlist manager** — drag-to-reorder, multi-select, duplicate, delete,
  and JSON import/export.
- 🗓 **Scheduler** — daily / weekly / monthly / date rules with priorities and
  conflict detection.
- 🛰 **Device manager** — connect, restart, OTA, ping, and live telemetry
  (CPU, memory, temperature, storage, RSSI, latency, uptime).
- 🔌 **Resilient comms** — WebSocket transport with auto-reconnect, 5s
  heartbeat, and an offline send-queue; REST fallback for every command.
- 📴 **Offline-first PWA** — installable, service-worker cached, works without a
  network.

---

## Tech Stack

| Layer     | Choice                                                        |
| --------- | ------------------------------------------------------------- |
| Frontend  | React 18 · Vite · TypeScript · Tailwind CSS · Framer Motion   |
| State     | Zustand (persisted) · React Query                             |
| Icons     | Lucide                                                        |
| Transport | Native WebSocket + REST fallback (MQTT-ready)                 |
| Backend   | Node.js · Express · `ws` (mock device server)                |

---

## Getting Started

```bash
npm install         # install dependencies
npm run dev         # start the studio at http://localhost:5173
```

Optionally run the mock device so the WebSocket/REST layer is live:

```bash
npm run server      # mock UNO Q device at http://localhost:8080
```

Without a device or the mock server, the studio runs against a built-in
telemetry simulator so every panel is still alive.

### Connecting a real Arduino UNO Q

The UNO Q's on-board 8×13 LED matrix is wired to the **STM32U585 MCU**, not
the Linux SoC — and the two only talk to each other over Arduino's
**Bridge** RPC layer (`Arduino_RouterBridge`). Two things fall out of that:

- `Serial` on this board is **not** a raw UART you can push arbitrary bytes
  into — it's aliased to `Monitor`, tunnelled through Bridge for debug
  logging. A plain "write JSON to `/dev/ttyACM0`" approach silently collides
  with that RPC framing and never reaches a sketch, which is why commands
  can appear to do nothing even with a sketch flashed and the board
  connected over USB.
- The only way to reach the matrix is a sketch that uses Bridge's
  `BridgeTCPServer` to open a real TCP socket, proxied through the Linux
  side's Wi-Fi. That socket is reachable from any device on the LAN — no
  USB cable required once it's flashed.

**1. Flash the firmware** — `firmware/uno_q_matrix_wifi/` (Arduino sketch,
compile-checked with `arduino-cli`, MIT-licensed, authored by Amal Babu).
It listens on TCP `:8090` and speaks the same JSON-line protocol as the
rest of this project.

```bash
arduino-cli core install arduino:zephyr
arduino-cli lib install ArduinoGraphics Arduino_RouterBridge
arduino-cli compile --fqbn arduino:zephyr:unoq firmware/uno_q_matrix_wifi
arduino-cli upload -p /dev/ttyACM0 --fqbn arduino:zephyr:unoq firmware/uno_q_matrix_wifi
```

Only `text`, `effect` (static/scroll_left/scroll_right/scroll_up/
scroll_down/blink — anything else falls back to scroll_left), `speed` and
`loop` are rendered on real hardware. `brightness`/`color` are accepted but
not renderable: the matrix is single-color and `ArduinoGraphics` text is
strictly on/off, with no per-pixel grayscale in text mode. The bundled
`Font_5x7` is ASCII-only, so Malayalam / non-Latin Unicode / emoji render
fine in the on-screen preview but won't render on the physical matrix.

**2. Run the Wi-Fi relay** instead of the mock/USB servers:

```bash
npm run bridge:wifi     # relay at http://localhost:8080, connects out over TCP
```

**3. Point it at the board** — open the studio → **Device** panel → **Wi-Fi
Connection** card → enter the UNO Q's IP and port `8090` → **Connect over
Wi-Fi**. This calls `GET`/`POST /api/config` on the relay at runtime, so you
never have to restart it or edit `.env` to switch boards.

Alternatively, run `npm run bridge` for the USB serial bridge (talks to
whatever's on `/dev/ttyACM0`) — useful for other Arduino boards where
`Serial` really is a raw UART, but **not** for driving this board's matrix,
for the reason above.

---

## Project Structure

```text
src/
  components/   editor, preview, sidebar, controls, scheduler,
                playlist, device, console, topbar, ui
  hooks/        device connection, theme
  services/     websocket/, api/, protocol
  store/        Zustand studio store
  types/        shared domain types
  utils/        defaults, helpers
server/         mock device, USB serial bridge, Wi-Fi relay (Express + ws)
firmware/       uno_q_matrix_wifi — Arduino sketch for the on-board matrix
```

---

## JSON Protocol

Messages are sent to the device as compact JSON packets:

```json
{
  "type": "display",
  "text": "HELLO",
  "effect": "scroll_left",
  "font": "pixel",
  "speed": 30,
  "brightness": 180,
  "color": "#00FFFF",
  "loop": 5,
  "pauseWord": 500,
  "pauseSentence": 1200,
  "smooth": true,
  "reverse": false
}
```

## REST API

`POST /display` · `POST /playlist` · `POST /brightness` · `POST /effect`
`GET /status` · `GET /device` · `GET /logs` · `POST /ota`

The Wi-Fi relay additionally exposes `GET /config` / `POST /config` to read
or change which device IP/port it's connected to, at runtime.

---

## Keyboard Shortcuts

| Action        | Shortcut            |
| ------------- | ------------------- |
| Undo          | `Ctrl/Cmd + Z`      |
| Redo          | `Ctrl/Cmd + Y`      |
| New message   | `Ctrl/Cmd + N`      |

---

## Roadmap

MQTT broker · OTA channels · Cloud sync · Pixel/icon editor · Animation
timeline · Drawing mode · Home Assistant / ESPHome / Node-RED integrations.

---

© 2026 Amal Babu — released under the MIT License.
