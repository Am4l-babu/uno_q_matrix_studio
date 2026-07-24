// Top status bar: device link, telemetry chips, brightness, clock, theme.
// Author: Amal Babu
import { useEffect, useState } from 'react';
import {
  Wifi,
  WifiOff,
  BatteryMedium,
  Signal,
  Sun,
  Moon,
  Gauge,
  CircleDot,
} from 'lucide-react';
import { useStudio, useActiveMessage } from '@/store/useStudio';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/utils/cn';

const statusColor: Record<string, string> = {
  connected: 'text-neon',
  connecting: 'text-orange',
  disconnected: 'text-slate-500',
  error: 'text-alert',
};

function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function TopBar() {
  const connection = useStudio((s) => s.connection);
  const device = useStudio((s) => s.device);
  const active = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  const { theme, toggle } = useTheme();
  const now = useClock();

  const online = connection === 'connected';

  return (
    <header className="flex items-center gap-3 px-4 py-3">
      <div className="flex items-center gap-2">
        <span className={cn('inline-flex items-center gap-1.5 chip glass', statusColor[connection])}>
          <CircleDot size={13} className={online ? 'animate-pulseGlow' : ''} />
          {connection}
        </span>
        <span className="hidden sm:inline chip glass text-slate-300">
          {device.name} · {device.ip}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <span className={cn('chip glass', online ? 'text-cyan' : 'text-slate-500')}>
          {online ? <Wifi size={13} /> : <WifiOff size={13} />}
          <span className="hidden sm:inline">{device.ssid}</span>
        </span>
        <span className="chip glass text-slate-300" title="Signal strength">
          <Signal size={13} />
          {device.rssi} dBm
        </span>
        <span className="hidden lg:inline-flex chip glass text-slate-300" title="Battery">
          <BatteryMedium size={13} />
          {device.battery}%
        </span>

        {active && (
          <div className="hidden xl:flex items-center gap-2 chip glass">
            <Gauge size={13} className="text-electric" />
            <input
              type="range"
              min={0}
              max={255}
              value={active.brightness}
              onChange={(e) => updateMessage(active.id, { brightness: Number(e.target.value) })}
              className="w-20"
              aria-label="Brightness"
            />
            <span className="w-8 text-right tabular-nums text-slate-300">{active.brightness}</span>
          </div>
        )}

        <span className="hidden sm:inline chip glass font-mono tabular-nums text-slate-300">
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </span>

        <button className="btn-icon" onClick={toggle} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
  );
}
