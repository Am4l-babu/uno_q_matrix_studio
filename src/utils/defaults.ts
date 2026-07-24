// Factory defaults for messages and configs
// Author: Amal Babu
import type {
  BlinkConfig,
  Message,
  ScrollConfig,
  TextStyle,
} from '@/types';

export const uid = (): string =>
  (globalThis.crypto?.randomUUID?.() ??
    `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);

export const defaultStyle = (): TextStyle => ({
  font: 'pixel',
  fontSize: 1,
  letterSpacing: 1,
  wordSpacing: 3,
  alignment: 'center',
  paddingX: 0,
  paddingY: 0,
  rotation: 0,
  mirror: false,
  flip: false,
});

export const defaultScroll = (): ScrollConfig => ({
  speed: 40,
  pixelSpeed: 1,
  fps: 30,
  acceleration: 0,
  deceleration: 0,
  startDelay: 0,
  endDelay: 0,
  pauseWord: 500,
  pauseSentence: 1200,
  loop: 5,
  infinite: false,
  reverse: false,
  smooth: true,
  continuous: true,
  wrap: false,
  charDelay: 0,
  wordDelay: 0,
  sentenceDelay: 0,
});

export const defaultBlink = (): BlinkConfig => ({
  enabled: false,
  fade: true,
  brightnessBlink: false,
  count: 3,
  interval: 400,
  infinite: false,
  beforeScroll: false,
  duringScroll: false,
  afterScroll: false,
});

export const createMessage = (text = 'HELLO'): Message => ({
  id: uid(),
  text,
  effect: 'scroll_left',
  color: '#22d3ee',
  brightness: 180,
  style: defaultStyle(),
  scroll: defaultScroll(),
  blink: defaultBlink(),
  durationMs: 6000,
  createdAt: Date.now(),
});
