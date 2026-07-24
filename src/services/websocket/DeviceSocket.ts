// Resilient WebSocket client for the UNO Q device.
// Auto-reconnect, heartbeat ping, and an offline send-queue with retry.
// Author: Amal Babu
import { isDevicePacket } from '@/services/protocol';

type Listener = (data: Record<string, unknown>) => void;
type StatusListener = (
  status: 'connecting' | 'connected' | 'disconnected' | 'error',
) => void;

export interface SocketOptions {
  url: string;
  heartbeatMs?: number;
  maxBackoffMs?: number;
}

export class DeviceSocket {
  private ws: WebSocket | null = null;
  private readonly url: string;
  private readonly heartbeatMs: number;
  private readonly maxBackoffMs: number;
  private heartbeat?: ReturnType<typeof setInterval>;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private attempt = 0;
  private manuallyClosed = false;
  private queue: string[] = [];
  private messageListeners = new Set<Listener>();
  private statusListeners = new Set<StatusListener>();
  private lastPingAt = 0;

  latency = 0;

  constructor(opts: SocketOptions) {
    this.url = opts.url;
    this.heartbeatMs = opts.heartbeatMs ?? 5000;
    this.maxBackoffMs = opts.maxBackoffMs ?? 15000;
  }

  connect(): void {
    this.manuallyClosed = false;
    this.open();
  }

  private open(): void {
    this.emitStatus('connecting');
    try {
      this.ws = new WebSocket(this.url);
    } catch {
      this.emitStatus('error');
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.attempt = 0;
      this.emitStatus('connected');
      this.flushQueue();
      this.startHeartbeat();
    };

    this.ws.onmessage = (ev) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(ev.data as string);
      } catch {
        return;
      }
      if (!isDevicePacket(parsed)) return;
      if (parsed.type === 'pong') {
        this.latency = Math.max(0, Date.now() - this.lastPingAt);
      }
      this.messageListeners.forEach((l) => l(parsed));
    };

    this.ws.onerror = () => this.emitStatus('error');

    this.ws.onclose = () => {
      this.stopHeartbeat();
      if (!this.manuallyClosed) {
        this.emitStatus('disconnected');
        this.scheduleReconnect();
      } else {
        this.emitStatus('disconnected');
      }
    };
  }

  private scheduleReconnect(): void {
    if (this.manuallyClosed) return;
    this.attempt += 1;
    const backoff = Math.min(
      this.maxBackoffMs,
      1000 * 2 ** Math.min(this.attempt, 4),
    );
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.open(), backoff);
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeat = setInterval(() => {
      this.lastPingAt = Date.now();
      this.send({ type: 'ping', ts: this.lastPingAt });
    }, this.heartbeatMs);
  }

  private stopHeartbeat(): void {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = undefined;
  }

  private flushQueue(): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return;
    while (this.queue.length) {
      const packet = this.queue.shift()!;
      this.ws.send(packet);
    }
  }

  /** Send a payload; queued when offline and flushed on reconnect. */
  send(payload: unknown): boolean {
    const packet = JSON.stringify(payload);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(packet);
      return true;
    }
    this.queue.push(packet);
    return false;
  }

  get queued(): number {
    return this.queue.length;
  }

  onMessage(l: Listener): () => void {
    this.messageListeners.add(l);
    return () => this.messageListeners.delete(l);
  }

  onStatus(l: StatusListener): () => void {
    this.statusListeners.add(l);
    return () => this.statusListeners.delete(l);
  }

  private emitStatus(s: Parameters<StatusListener>[0]): void {
    this.statusListeners.forEach((l) => l(s));
  }

  close(): void {
    this.manuallyClosed = true;
    clearTimeout(this.reconnectTimer);
    this.stopHeartbeat();
    this.ws?.close();
  }
}
