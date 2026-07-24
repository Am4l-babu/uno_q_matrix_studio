// Toast notifications. Author: Amal Babu
import { create } from 'zustand';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { uid } from '@/utils/defaults';

type Kind = 'success' | 'error' | 'warn' | 'info';
interface Toast {
  id: string;
  kind: Kind;
  title: string;
  detail?: string;
}

interface ToastState {
  toasts: Toast[];
  push: (t: Omit<Toast, 'id'>) => void;
  dismiss: (id: string) => void;
}

export const useToast = create<ToastState>((set) => ({
  toasts: [],
  push: (t) => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 4000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

/** Imperative helper usable outside React. */
export const toast = {
  success: (title: string, detail?: string) =>
    useToast.getState().push({ kind: 'success', title, detail }),
  error: (title: string, detail?: string) =>
    useToast.getState().push({ kind: 'error', title, detail }),
  warn: (title: string, detail?: string) =>
    useToast.getState().push({ kind: 'warn', title, detail }),
  info: (title: string, detail?: string) =>
    useToast.getState().push({ kind: 'info', title, detail }),
};

const icons = {
  success: <CheckCircle2 className="text-neon" size={18} />,
  error: <XCircle className="text-alert" size={18} />,
  warn: <AlertTriangle className="text-orange" size={18} />,
  info: <Info className="text-cyan" size={18} />,
};

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 max-w-[90vw] flex-col gap-2">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="glass-strong pointer-events-auto flex items-start gap-3 rounded-xl p-3 shadow-glass"
          >
            <div className="mt-0.5">{icons[t.kind]}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">{t.title}</p>
              {t.detail && <p className="text-xs text-slate-400 truncate">{t.detail}</p>}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="text-slate-500 hover:text-white"
              aria-label="Dismiss"
            >
              <X size={15} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
