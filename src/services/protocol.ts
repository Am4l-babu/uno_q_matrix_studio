// JSON protocol builder + validation for the UNO Q device
// Author: Amal Babu
import type { DisplayPacket, Message } from '@/types';

/** Build the wire packet the device firmware understands. */
export const toDisplayPacket = (m: Message): DisplayPacket => ({
  type: 'display',
  text: m.text,
  effect: m.effect,
  font: m.style.font,
  speed: m.scroll.speed,
  brightness: clamp(m.brightness, 0, 255),
  color: normalizeHex(m.color),
  loop: m.scroll.infinite ? 0 : Math.max(0, m.scroll.loop),
  pauseWord: m.scroll.pauseWord,
  pauseSentence: m.scroll.pauseSentence,
  smooth: m.scroll.smooth,
  reverse: m.scroll.reverse,
});

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

/** Normalize any CSS-ish hex to #RRGGBB uppercase. */
export const normalizeHex = (hex: string): string => {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return '#FFFFFF';
  return `#${h.toUpperCase()}`;
};

/** Estimate on-device runtime in ms for a scrolling message. */
export const estimateRuntime = (m: Message): number => {
  const chars = [...m.text].length;
  const perChar = Math.max(20, 900 - m.scroll.speed * 8);
  const scrollMs =
    m.effect.startsWith('scroll')
      ? chars * perChar + m.scroll.startDelay + m.scroll.endDelay
      : m.durationMs;
  const loops = m.scroll.infinite ? 1 : Math.max(1, m.scroll.loop);
  return Math.round(scrollMs * loops);
};

/** Guard for inbound device messages. */
export const isDevicePacket = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null && 'type' in data;
