// Bottom status console: network log stream + live latency. Author: Amal Babu
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Terminal, ChevronUp, Trash2, Activity } from 'lucide-react';
import { useStudio } from '@/store/useStudio';
import type { LogLevel } from '@/types';
import { cn } from '@/utils/cn';

const levelColor: Record<LogLevel, string> = {
  info: 'text-slate-400',
  success: 'text-neon',
  warn: 'text-orange',
  error: 'text-alert',
  tx: 'text-electric',
  rx: 'text-cyan',
};

export function StatusConsole() {
  const [open, setOpen] = useState(false);
  const logs = useStudio((s) => s.logs);
  const clearLogs = useStudio((s) => s.clearLogs);
  const latency = useStudio((s) => s.device.latency);
  const connection = useStudio((s) => s.connection);

  return (
    <div className="glass-strong border-t border-white/10">
      <div className="flex items-center gap-3 px-4 py-2">
        <button
          className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white"
          onClick={() => setOpen((v) => !v)}
        >
          <Terminal size={14} />
          Status Console
          <ChevronUp size={14} className={cn('transition-transform', open && 'rotate-180')} />
        </button>

        <span className="ml-2 text-[11px] text-slate-500">
          {logs.length} events
        </span>

        <div className="ml-auto flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Activity size={13} className="text-cyan" />
            Latency
            <span className="font-mono tabular-nums text-slate-200">
              {connection === 'connected' ? `${latency} ms` : '—'}
            </span>
          </span>
          <button
            onClick={clearLogs}
            className="text-slate-500 hover:text-alert"
            aria-label="Clear logs"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 180 }}
            exit={{ height: 0 }}
            transition={{ type: 'spring', stiffness: 400, damping: 40 }}
            className="overflow-hidden"
          >
            <div className="h-[180px] overflow-y-auto px-4 pb-3 font-mono text-[11px] leading-relaxed">
              {logs.length === 0 && (
                <p className="py-6 text-center text-slate-600">No network activity yet.</p>
              )}
              {logs.map((l) => (
                <div key={l.id} className="flex gap-3 py-0.5">
                  <span className="text-slate-600 tabular-nums">
                    {new Date(l.ts).toLocaleTimeString([], { hour12: false })}
                  </span>
                  <span className={cn('uppercase font-bold w-12', levelColor[l.level])}>
                    {l.level}
                  </span>
                  <span className="text-slate-300">{l.message}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
