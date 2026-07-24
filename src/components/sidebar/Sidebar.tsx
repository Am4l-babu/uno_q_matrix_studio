// Primary navigation rail. Author: Amal Babu
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Type,
  Sparkles,
  ListMusic,
  CalendarClock,
  Cpu,
  Settings,
} from 'lucide-react';
import type { PanelKey } from '@/store/useStudio';
import { useStudio } from '@/store/useStudio';
import { cn } from '@/utils/cn';

const items: { key: PanelKey; label: string; icon: typeof Type }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'text', label: 'Text', icon: Type },
  { key: 'effects', label: 'Effects', icon: Sparkles },
  { key: 'playlist', label: 'Playlist', icon: ListMusic },
  { key: 'scheduler', label: 'Scheduler', icon: CalendarClock },
  { key: 'device', label: 'Device', icon: Cpu },
  { key: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const panel = useStudio((s) => s.panel);
  const setPanel = useStudio((s) => s.setPanel);

  return (
    <nav className="hidden md:flex w-[220px] shrink-0 flex-col gap-1 p-3">
      <div className="mb-4 flex items-center gap-2.5 px-2 pt-2">
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-electric to-cyan shadow-glow">
          <span className="text-sm font-extrabold text-white">Q</span>
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold text-white">UNO Q</p>
          <p className="text-[10px] uppercase tracking-widest text-slate-500">Studio</p>
        </div>
      </div>

      {items.map(({ key, label, icon: Icon }) => {
        const active = panel === key;
        return (
          <button
            key={key}
            data-active={active}
            className="nav-item relative"
            onClick={() => setPanel(key)}
          >
            {active && (
              <motion.span
                layoutId="nav-active"
                className="absolute inset-0 rounded-xl bg-white/[0.08]"
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
              />
            )}
            <Icon size={18} className={cn('relative z-10', active && 'text-cyan')} />
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}

      <div className="mt-auto px-2 pb-1 text-[10px] text-slate-600">
        Crafted by Amal Babu
      </div>
    </nav>
  );
}

/** Mobile bottom navigation. */
export function BottomNav() {
  const panel = useStudio((s) => s.panel);
  const setPanel = useStudio((s) => s.setPanel);
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-strong border-t border-white/10">
      <div className="flex items-center justify-around px-2 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        {items.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setPanel(key)}
            className={cn(
              'flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[10px]',
              panel === key ? 'text-cyan' : 'text-slate-500',
            )}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}
      </div>
    </nav>
  );
}
