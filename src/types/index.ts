// UNO Q Studio — shared domain types
// Author: Amal Babu

export type EffectId =
  | 'static'
  | 'scroll_left'
  | 'scroll_right'
  | 'scroll_up'
  | 'scroll_down'
  | 'blink'
  | 'fade'
  | 'zoom'
  | 'bounce'
  | 'slide'
  | 'wave'
  | 'pulse'
  | 'rainbow'
  | 'fire'
  | 'matrix'
  | 'snow'
  | 'sparkle'
  | 'noise'
  | 'clock'
  | 'typewriter'
  | 'random';

export type FontId =
  | 'tiny'
  | 'medium'
  | 'bold'
  | 'pixel'
  | 'retro'
  | 'lcd'
  | 'digital'
  | 'dotmatrix'
  | 'f5x7'
  | 'f8x8'
  | 'f16x16';

export type Alignment = 'left' | 'center' | 'right';

export interface TextStyle {
  font: FontId;
  fontSize: number;
  letterSpacing: number;
  wordSpacing: number;
  alignment: Alignment;
  paddingX: number;
  paddingY: number;
  rotation: 0 | 90 | 180 | 270;
  mirror: boolean;
  flip: boolean;
}

export interface ScrollConfig {
  speed: number; // 1-100 abstract
  pixelSpeed: number; // px/frame
  fps: number;
  acceleration: number;
  deceleration: number;
  startDelay: number;
  endDelay: number;
  pauseWord: number;
  pauseSentence: number;
  loop: number; // 0 = infinite
  infinite: boolean;
  reverse: boolean;
  smooth: boolean;
  continuous: boolean;
  wrap: boolean;
  charDelay: number;
  wordDelay: number;
  sentenceDelay: number;
}

export interface BlinkConfig {
  enabled: boolean;
  fade: boolean;
  brightnessBlink: boolean;
  count: number;
  interval: number;
  infinite: boolean;
  beforeScroll: boolean;
  duringScroll: boolean;
  afterScroll: boolean;
}

export interface Message {
  id: string;
  text: string;
  effect: EffectId;
  color: string;
  brightness: number; // 0-255
  style: TextStyle;
  scroll: ScrollConfig;
  blink: BlinkConfig;
  durationMs: number;
  createdAt: number;
}

export interface DisplayPacket {
  type: 'display';
  text: string;
  effect: EffectId;
  font: FontId;
  speed: number;
  brightness: number;
  color: string;
  loop: number;
  pauseWord: number;
  pauseSentence: number;
  smooth: boolean;
  reverse: boolean;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface DeviceStats {
  name: string;
  ip: string;
  firmware: string;
  ssid: string;
  rssi: number; // dBm
  battery: number; // 0-100
  temperature: number; // C
  memoryUsed: number; // 0-100
  cpu: number; // 0-100
  storage: number; // 0-100
  latency: number; // ms
  uptime: number; // seconds
}

export type LogLevel = 'info' | 'success' | 'warn' | 'error' | 'tx' | 'rx';

export interface LogEntry {
  id: string;
  ts: number;
  level: LogLevel;
  message: string;
}

export type ScheduleRepeat = 'daily' | 'weekly' | 'monthly' | 'date';

export interface ScheduleItem {
  id: string;
  messageId: string;
  repeat: ScheduleRepeat;
  time: string; // HH:mm
  days: number[]; // 0-6 for weekly
  date?: string; // ISO for one-off
  priority: number;
  enabled: boolean;
}
