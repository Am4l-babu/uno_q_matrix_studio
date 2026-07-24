/*
 * UNO Q Studio — on-board matrix firmware (Wi-Fi transport)
 *
 * Runs on the STM32U585 (MCU / Zephyr side) of the Arduino UNO Q and drives
 * the built-in 8x13 monochrome LED matrix (Arduino_LED_Matrix / ArduinoGraphics).
 *
 * Why this exists: on UNO Q, `Serial` is NOT a raw UART you can read/write
 * freely — it's aliased to `Monitor`, which is tunnelled through the
 * Arduino_RouterBridge RPC channel to the Linux side for debug logging.
 * Writing our own JSON protocol into it (as an external USB-serial link)
 * collides with that RPC framing, which is why plain serial commands never
 * reached the matrix. The correct path is Arduino_RouterBridge's
 * BridgeTCPServer, which opens a real TCP listening socket proxied through
 * the Linux side's Wi-Fi/network stack — reachable from any device on the
 * LAN, no USB cable required.
 *
 * Wire protocol: newline-delimited JSON, the same shape the UNO Q Studio
 * webapp already sends (see src/services/protocol.ts toDisplayPacket()).
 * Only the fields meaningful on this specific hardware are honored:
 *   - text, effect (static/scroll_left/scroll_right/scroll_up/scroll_down/
 *     blink — anything else falls back to scroll_left), speed, loop.
 *   - brightness/color are accepted but NOT rendered: the matrix is a
 *     single-color 8x13 array and ArduinoGraphics text is strictly on/off
 *     (no per-pixel grayscale in text mode), so there is nothing to map
 *     brightness/color onto without a from-scratch bitmap renderer.
 *   - The bundled Font_5x7 is ASCII-only. Malayalam / non-Latin Unicode /
 *     emoji will not render on the physical matrix even though the studio's
 *     on-screen preview supports them — that's a hardware+font limitation,
 *     not a protocol one.
 *
 * NOT YET FLASHED: written and compile-checked with `arduino-cli compile`,
 * but the board was disconnected while this was authored, so it has not
 * been uploaded or run on real hardware. Verify on your bench before
 * trusting it in front of anyone.
 *
 * Author: Amal Babu
 */

#include <Arduino_RouterBridge.h>
#include <ArduinoGraphics.h>
#include <Arduino_LED_Matrix.h>

// TCP port the matrix listens on. Chosen to avoid clashing with the
// Linux-side Router's own services. Update server/wifi-bridge.js's
// DEVICE_PORT to match if you change this.
static const uint16_t MATRIX_PORT = 8090;

Arduino_LED_Matrix matrix;
IPAddress anyAddr(0, 0, 0, 0); // bind all interfaces (Wi-Fi + any other Linux route)
BridgeTCPServer<> server(Bridge, anyAddr, MATRIX_PORT);

enum Effect {
  EFFECT_STATIC,
  EFFECT_SCROLL_LEFT,
  EFFECT_SCROLL_RIGHT,
  EFFECT_SCROLL_UP,
  EFFECT_SCROLL_DOWN,
  EFFECT_BLINK,
};

struct DisplayState {
  String text = "UNO Q";
  Effect effect = EFFECT_SCROLL_LEFT;
  unsigned long scrollSpeedMs = 90;
  int loopCount = 5;
  bool infinite = false;
  int blinkCount = 4;
  unsigned long blinkIntervalMs = 350;
};

DisplayState current;
String lineBuf;

// ---- tiny hand-rolled JSON field extraction (no ArduinoJson dependency) ----
// Our own bridge is the only writer of these lines, so the shape is fixed
// and flat; this is intentionally not a general-purpose JSON parser.

bool extractJsonString(const String &src, const char *key, String &out) {
  String needle = String("\"") + key + "\":\"";
  int start = src.indexOf(needle);
  if (start < 0) return false;
  start += needle.length();
  String result;
  for (int i = start; i < (int)src.length(); i++) {
    char c = src[i];
    if (c == '\\' && i + 1 < (int)src.length()) {
      char next = src[i + 1];
      if (next == 'n') result += '\n';
      else if (next == 't') result += '\t';
      else result += next; // \" \\ etc.
      i++;
      continue;
    }
    if (c == '"') { out = result; return true; }
    result += c;
  }
  return false; // unterminated
}

bool extractJsonNumber(const String &src, const char *key, double &out) {
  String needle = String("\"") + key + "\":";
  int start = src.indexOf(needle);
  if (start < 0) return false;
  start += needle.length();
  int end = start;
  while (end < (int)src.length() &&
         (isDigit(src[end]) || src[end] == '-' || src[end] == '+' || src[end] == '.')) {
    end++;
  }
  if (end == start) return false;
  out = src.substring(start, end).toDouble();
  return true;
}

bool extractJsonBool(const String &src, const char *key, bool &out) {
  String needleTrue = String("\"") + key + "\":true";
  String needleFalse = String("\"") + key + "\":false";
  if (src.indexOf(needleTrue) >= 0) { out = true; return true; }
  if (src.indexOf(needleFalse) >= 0) { out = false; return true; }
  return false;
}

Effect parseEffect(const String &name) {
  if (name == "static") return EFFECT_STATIC;
  if (name == "scroll_right") return EFFECT_SCROLL_RIGHT;
  if (name == "scroll_up") return EFFECT_SCROLL_UP;
  if (name == "scroll_down") return EFFECT_SCROLL_DOWN;
  if (name == "blink") return EFFECT_BLINK;
  if (name == "scroll_left") return EFFECT_SCROLL_LEFT;
  // Everything else (rainbow, fire, matrix, snow, sparkle, noise, zoom,
  // bounce, slide, wave, pulse, fade, typewriter, random, clock) has no
  // faithful representation on a monochrome 8x13 matrix — fall back.
  Monitor.print("effect '");
  Monitor.print(name);
  Monitor.println("' not supported on this display, using scroll_left");
  return EFFECT_SCROLL_LEFT;
}

// speed is the studio's abstract 1-100 scale; map to a per-column delay.
unsigned long speedToScrollMs(double speed) {
  double s = constrain(speed, 1, 100);
  return (unsigned long)map((long)s, 1, 100, 220, 20);
}

void sendLine(BridgeTCPClient<> &client, const String &json) {
  String line = json + "\n";
  client.write((const uint8_t *)line.c_str(), line.length());
}

void handleLine(const String &line, BridgeTCPClient<> &client) {
  String type;
  if (!extractJsonString(line, "type", type)) return;

  if (type == "display") {
    String text, effectName;
    double speed, loop, brightness;
    bool infinite;

    if (extractJsonString(line, "text", text)) current.text = text;
    if (extractJsonString(line, "effect", effectName)) current.effect = parseEffect(effectName);
    if (extractJsonNumber(line, "speed", speed)) current.scrollSpeedMs = speedToScrollMs(speed);
    if (extractJsonNumber(line, "loop", loop)) current.loopCount = max(0, (int)loop);
    current.infinite = (current.loopCount == 0);
    (void)extractJsonNumber(line, "brightness", brightness); // accepted, not renderable — see header note

    sendLine(client, "{\"type\":\"ack\",\"of\":\"display\"}");
    Monitor.print("display: ");
    Monitor.println(current.text);
  } else if (type == "effect") {
    String effectName;
    if (extractJsonString(line, "effect", effectName)) current.effect = parseEffect(effectName);
    sendLine(client, "{\"type\":\"ack\",\"of\":\"effect\"}");
  } else if (type == "brightness") {
    sendLine(client, "{\"type\":\"ack\",\"of\":\"brightness\"}"); // accepted, not renderable
  } else if (type == "ping") {
    double ts = 0;
    extractJsonNumber(line, "ts", ts);
    String reply = "{\"type\":\"pong\",\"ts\":" + String((long)ts) + "}";
    sendLine(client, reply);
  } else if (type == "restart") {
    sendLine(client, "{\"type\":\"status\",\"note\":\"soft restart not implemented; power-cycle the board\"}");
  }
}

// Renders one visual "step" for the current effect, bailing out early if a
// new command has already arrived so the socket never stalls for long.
bool clientHasPending(BridgeTCPClient<> &client) {
  return client.connected() && client.available() > 0;
}

void drainIncoming(BridgeTCPClient<> &client) {
  int avail = client.available();
  if (avail <= 0) return;
  uint8_t buf[64];
  int n = client.read(buf, min(avail, (int)sizeof(buf)));
  for (int i = 0; i < n; i++) {
    char c = (char)buf[i];
    if (c == '\n') {
      handleLine(lineBuf, client);
      lineBuf = "";
    } else if (c != '\r') {
      lineBuf += c;
    }
  }
}

void renderStep(BridgeTCPClient<> &client) {
  matrix.clear();

  if (current.effect == EFFECT_STATIC) {
    matrix.beginText(0, 1, 0xFF, 0xFF, 0xFF);
    matrix.print(current.text);
    matrix.endText(NO_SCROLL);
    delay(600);
    return;
  }

  if (current.effect == EFFECT_BLINK) {
    int passes = current.infinite ? 1000000 : max(1, current.blinkCount);
    for (int i = 0; i < passes; i++) {
      matrix.beginText(0, 1, 0xFF, 0xFF, 0xFF);
      matrix.print(current.text);
      matrix.endText(NO_SCROLL);
      delay(current.blinkIntervalMs);
      matrix.clear();
      delay(current.blinkIntervalMs);
      drainIncoming(client);
      if (!client.connected()) return;
    }
    return;
  }

  int dir = SCROLL_LEFT;
  if (current.effect == EFFECT_SCROLL_RIGHT) dir = SCROLL_RIGHT;
  else if (current.effect == EFFECT_SCROLL_UP) dir = SCROLL_UP;
  else if (current.effect == EFFECT_SCROLL_DOWN) dir = SCROLL_DOWN;

  matrix.textScrollSpeed(current.scrollSpeedMs);
  int passes = current.infinite ? 1000000 : max(1, current.loopCount);
  for (int i = 0; i < passes; i++) {
    matrix.beginText(0, 1, 0xFF, 0xFF, 0xFF);
    matrix.print(current.text);
    matrix.endText(dir); // blocks for one full scroll pass
    drainIncoming(client);
    if (!client.connected()) return;
  }
}

void setup() {
  Bridge.begin();
  Monitor.begin(115200);

  matrix.begin();
  matrix.textFont(Font_5x7);
  matrix.clear();

  server.begin();
  Monitor.print("UNO Q matrix bridge listening on TCP :");
  Monitor.println(MATRIX_PORT);
}

void loop() {
  BridgeTCPClient<> client = server.accept(); // blocks until the relay connects
  Monitor.println("relay connected");
  lineBuf = "";

  while (client.connected()) {
    drainIncoming(client);
    renderStep(client);
  }

  Monitor.println("relay disconnected");
  server.disconnect();
}
