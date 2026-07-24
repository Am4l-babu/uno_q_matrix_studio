// REST fallback client for the UNO Q device HTTP API.
// Author: Amal Babu
import type { DeviceStats, DisplayPacket, Message } from '@/types';
import { toDisplayPacket } from '@/services/protocol';

const BASE = import.meta.env.VITE_DEVICE_URL ?? '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json().catch(() => ({}))) as T;
}

export const api = {
  display: (m: Message) =>
    request<{ ok: boolean }>('/display', {
      method: 'POST',
      body: JSON.stringify(toDisplayPacket(m)),
    }),
  playlist: (messages: Message[]) =>
    request<{ ok: boolean }>('/playlist', {
      method: 'POST',
      body: JSON.stringify(messages.map(toDisplayPacket)),
    }),
  brightness: (value: number) =>
    request<{ ok: boolean }>('/brightness', {
      method: 'POST',
      body: JSON.stringify({ brightness: value }),
    }),
  effect: (packet: Partial<DisplayPacket>) =>
    request<{ ok: boolean }>('/effect', {
      method: 'POST',
      body: JSON.stringify(packet),
    }),
  status: () => request<DeviceStats>('/status'),
  device: () => request<DeviceStats>('/device'),
  logs: () => request<{ logs: string[] }>('/logs'),
  ota: (url: string) =>
    request<{ ok: boolean }>('/ota', {
      method: 'POST',
      body: JSON.stringify({ url }),
    }),
  getDeviceTarget: () =>
    request<{ host: string; port: number; connected: boolean }>('/config'),
  setDeviceTarget: (host: string, port: number) =>
    request<{ ok: boolean; host: string; port: number; error?: string }>('/config', {
      method: 'POST',
      body: JSON.stringify({ host, port }),
    }),
};
