// UNO Q Studio — global state (Zustand)
// Author: Amal Babu
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  ConnectionStatus,
  DeviceStats,
  LogEntry,
  LogLevel,
  Message,
  ScheduleItem,
} from '@/types';
import { createMessage, uid } from '@/utils/defaults';

export type PanelKey =
  | 'dashboard'
  | 'text'
  | 'effects'
  | 'playlist'
  | 'scheduler'
  | 'device'
  | 'settings';

interface Settings {
  language: string;
  autosave: boolean;
  animations: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  highContrast: boolean;
  developerMode: boolean;
  experimental: boolean;
}

interface StudioState {
  // navigation
  panel: PanelKey;
  setPanel: (p: PanelKey) => void;

  // connection
  connection: ConnectionStatus;
  setConnection: (s: ConnectionStatus) => void;
  device: DeviceStats;
  patchDevice: (d: Partial<DeviceStats>) => void;

  // messages + playlist
  messages: Message[];
  activeId: string;
  selectedIds: string[];
  setActive: (id: string) => void;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  addMessage: (text?: string) => string;
  duplicateMessage: (id: string) => void;
  removeMessage: (id: string) => void;
  updateMessage: (id: string, patch: Partial<Message>) => void;
  reorder: (from: number, to: number) => void;
  importMessages: (list: Message[]) => void;

  // history (undo/redo of active message text/config)
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  // scheduler
  schedules: ScheduleItem[];
  addSchedule: (s: Omit<ScheduleItem, 'id'>) => void;
  removeSchedule: (id: string) => void;
  toggleSchedule: (id: string) => void;

  // logs
  logs: LogEntry[];
  log: (level: LogLevel, message: string) => void;
  clearLogs: () => void;

  // settings
  settings: Settings;
  patchSettings: (s: Partial<Settings>) => void;
}

const HISTORY_LIMIT = 50;
let past: Message[][] = [];
let future: Message[][] = [];

const snapshot = (get: () => StudioState) => {
  past.push(structuredClone(get().messages));
  if (past.length > HISTORY_LIMIT) past.shift();
  future = [];
};

const initialDevice: DeviceStats = {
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
  latency: 0,
  uptime: 0,
};

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => {
      const first = createMessage('UNO Q STUDIO');
      return {
        panel: 'dashboard',
        setPanel: (panel) => set({ panel }),

        connection: 'disconnected',
        setConnection: (connection) => set({ connection }),
        device: initialDevice,
        patchDevice: (d) => set((s) => ({ device: { ...s.device, ...d } })),

        messages: [first],
        activeId: first.id,
        selectedIds: [],
        setActive: (activeId) => set({ activeId }),
        toggleSelect: (id) =>
          set((s) => ({
            selectedIds: s.selectedIds.includes(id)
              ? s.selectedIds.filter((x) => x !== id)
              : [...s.selectedIds, id],
          })),
        clearSelection: () => set({ selectedIds: [] }),

        addMessage: (text) => {
          snapshot(get);
          const msg = createMessage(text ?? 'NEW MESSAGE');
          set((s) => ({ messages: [...s.messages, msg], activeId: msg.id }));
          get().log('success', `Added message "${msg.text}"`);
          return msg.id;
        },
        duplicateMessage: (id) => {
          snapshot(get);
          set((s) => {
            const src = s.messages.find((m) => m.id === id);
            if (!src) return s;
            const copy: Message = { ...structuredClone(src), id: uid(), createdAt: Date.now() };
            const idx = s.messages.findIndex((m) => m.id === id);
            const next = [...s.messages];
            next.splice(idx + 1, 0, copy);
            return { messages: next, activeId: copy.id };
          });
        },
        removeMessage: (id) => {
          snapshot(get);
          set((s) => {
            const next = s.messages.filter((m) => m.id !== id);
            const activeId =
              s.activeId === id ? next[0]?.id ?? '' : s.activeId;
            return { messages: next.length ? next : [createMessage()], activeId };
          });
        },
        updateMessage: (id, patch) => {
          snapshot(get);
          set((s) => ({
            messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)),
          }));
        },
        reorder: (from, to) => {
          snapshot(get);
          set((s) => {
            const next = [...s.messages];
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            return { messages: next };
          });
        },
        importMessages: (list) => {
          snapshot(get);
          set((s) => ({ messages: [...s.messages, ...list] }));
          get().log('success', `Imported ${list.length} message(s)`);
        },

        undo: () => {
          if (!past.length) return;
          future.push(structuredClone(get().messages));
          const prev = past.pop()!;
          set({ messages: prev });
        },
        redo: () => {
          if (!future.length) return;
          past.push(structuredClone(get().messages));
          const next = future.pop()!;
          set({ messages: next });
        },
        get canUndo() {
          return past.length > 0;
        },
        get canRedo() {
          return future.length > 0;
        },

        schedules: [],
        addSchedule: (s) =>
          set((st) => ({ schedules: [...st.schedules, { ...s, id: uid() }] })),
        removeSchedule: (id) =>
          set((st) => ({ schedules: st.schedules.filter((x) => x.id !== id) })),
        toggleSchedule: (id) =>
          set((st) => ({
            schedules: st.schedules.map((x) =>
              x.id === id ? { ...x, enabled: !x.enabled } : x,
            ),
          })),

        logs: [],
        log: (level, message) =>
          set((s) => ({
            logs: [
              { id: uid(), ts: Date.now(), level, message },
              ...s.logs,
            ].slice(0, 200),
          })),
        clearLogs: () => set({ logs: [] }),

        settings: {
          language: 'en',
          autosave: true,
          animations: true,
          reducedMotion: false,
          largeText: false,
          highContrast: false,
          developerMode: false,
          experimental: false,
        },
        patchSettings: (patch) =>
          set((s) => ({ settings: { ...s.settings, ...patch } })),
      };
    },
    {
      name: 'uno-q-studio',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        messages: s.messages,
        activeId: s.activeId,
        schedules: s.schedules,
        settings: s.settings,
        panel: s.panel,
      }),
    },
  ),
);

/** Convenience selector for the currently edited message. */
export const useActiveMessage = (): Message | undefined =>
  useStudio((s) => s.messages.find((m) => m.id === s.activeId));
