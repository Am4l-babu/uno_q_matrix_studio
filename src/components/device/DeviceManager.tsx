// Device manager: connection actions, telemetry meters, OTA. Author: Amal Babu
import { useEffect, useState } from 'react';
import {
  Cpu, MemoryStick, Thermometer, HardDrive, Wifi, Activity,
  Power, RotateCcw, UploadCloud, Radio, Router, PlugZap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useStudio } from '@/store/useStudio';
import { toast } from '@/components/ui/toast';
import { cn } from '@/utils/cn';
import type { DeviceSocket } from '@/services/websocket/DeviceSocket';
import { api } from '@/services/api/rest';
import { Field } from '@/components/ui/controls';

function Meter({
  icon, label, value, unit, pct, tone = 'electric',
}: {
  icon: ReactNode; label: string; value: string; unit?: string; pct: number; tone?: string;
}) {
  const toneMap: Record<string, string> = {
    electric: 'from-electric to-cyan',
    neon: 'from-neon to-cyan',
    orange: 'from-orange to-alert',
    purple: 'from-purple to-indigo',
  };
  return (
    <div className="card p-3.5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs text-slate-400">{icon}{label}</span>
        <span className="text-sm font-semibold text-slate-100 tabular-nums">
          {value}<span className="text-slate-500 text-xs">{unit}</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-500', toneMap[tone])}
          style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
        />
      </div>
    </div>
  );
}

// Lets the user point the relay at a UNO Q on the LAN instead of tethering
// over USB. Only meaningful when the studio is served by server/wifi-bridge.js
// (npm run bridge:wifi) — that relay is what exposes GET/POST /api/config;
// the mock server and the USB serial bridge don't implement this route.
function WifiConnectionCard() {
  const [host, setHost] = useState('');
  const [port, setPort] = useState(8090);
  const [connected, setConnected] = useState(false);
  const [available, setAvailable] = useState(true);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const cfg = await api.getDeviceTarget();
      setHost(cfg.host);
      setPort(cfg.port);
      setConnected(cfg.connected);
      setAvailable(true);
    } catch {
      setAvailable(false);
    }
  };

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
  }, []);

  const connect = async () => {
    if (!host.trim()) {
      toast.warn('Enter a device IP first');
      return;
    }
    setBusy(true);
    try {
      const res = await api.setDeviceTarget(host.trim(), port);
      if (res.ok) toast.success('Connecting over Wi-Fi', `${host}:${port}`);
      else toast.error('Could not set target', res.error);
    } catch (e) {
      toast.error('Relay unreachable', (e as Error).message);
    } finally {
      setBusy(false);
      refresh();
    }
  };

  if (!available) {
    return (
      <div className="card p-4 space-y-1.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Router size={16} className="text-cyan" /> Wi-Fi Connection
        </h3>
        <p className="text-xs text-slate-500">
          Not available on this backend. Wi-Fi mode requires the relay started with{' '}
          <code className="font-mono text-slate-400">npm run bridge:wifi</code> instead of the
          mock server or USB serial bridge.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Router size={16} className="text-cyan" /> Wi-Fi Connection
        </h3>
        <span className={cn('chip', connected ? 'bg-neon/15 text-neon' : 'bg-white/5 text-slate-500')}>
          {connected ? 'device linked' : 'no device'}
        </span>
      </div>
      <p className="text-xs text-slate-500">
        Point this relay at a UNO Q's IP address on your Wi-Fi network — no USB cable required.
        The board's matrix firmware listens on the port below (default 8090).
      </p>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Field label="Device IP / hostname">
          <input
            className="field"
            placeholder="192.168.1.42"
            value={host}
            onChange={(e) => setHost(e.target.value)}
          />
        </Field>
        <Field label="Port">
          <input
            type="number"
            className="field w-24"
            value={port}
            onChange={(e) => setPort(Number(e.target.value))}
          />
        </Field>
      </div>
      <button className="btn-primary text-xs w-full" onClick={connect} disabled={busy}>
        <PlugZap size={14} /> Connect over Wi-Fi
      </button>
    </div>
  );
}

export function DeviceManager({ socket }: { socket: DeviceSocket }) {
  const device = useStudio((s) => s.device);
  const connection = useStudio((s) => s.connection);
  const log = useStudio((s) => s.log);

  const rssiPct = Math.max(0, Math.min(100, ((device.rssi + 100) / 60) * 100));
  const online = connection === 'connected';

  const ping = () => {
    socket.send({ type: 'ping', ts: Date.now() });
    log('tx', 'ping sent');
    toast.info('Ping sent', `${device.latency} ms round-trip`);
  };
  const restart = () => {
    socket.send({ type: 'restart' });
    log('warn', 'Restart command sent');
    toast.warn('Restarting device…');
  };
  const ota = () => {
    socket.send({ type: 'ota', url: 'https://firmware.local/latest.bin' });
    log('tx', 'OTA update requested');
    toast.info('OTA update queued');
  };
  const toggleConn = () => {
    if (online) {
      socket.close();
      toast.warn('Disconnected');
    } else {
      socket.connect();
      toast.info('Connecting…');
    }
  };

  const uptime = new Date(device.uptime * 1000).toISOString().substring(11, 19);

  return (
    <div className="space-y-4">
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3">
          <div className={cn(
            'grid h-11 w-11 place-items-center rounded-xl',
            online ? 'bg-neon/15 text-neon' : 'bg-white/5 text-slate-500',
          )}>
            <Cpu size={22} />
          </div>
          <div>
            <p className="font-semibold text-slate-100">{device.name}</p>
            <p className="text-xs text-slate-500">
              {device.firmware} · {device.ip} · up {uptime}
            </p>
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button className="btn-ghost text-xs" onClick={ping}>
            <Radio size={14} /> Ping
          </button>
          <button className="btn-ghost text-xs" onClick={restart}>
            <RotateCcw size={14} /> Restart
          </button>
          <button className="btn-ghost text-xs" onClick={ota}>
            <UploadCloud size={14} /> OTA
          </button>
          <button
            className={cn('btn text-xs text-white', online ? 'bg-alert/80' : 'btn-primary')}
            onClick={toggleConn}
          >
            <Power size={14} /> {online ? 'Disconnect' : 'Connect'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <Meter icon={<Cpu size={14} />} label="CPU" value={`${device.cpu}`} unit="%" pct={device.cpu} tone="electric" />
        <Meter icon={<MemoryStick size={14} />} label="Memory" value={`${device.memoryUsed}`} unit="%" pct={device.memoryUsed} tone="purple" />
        <Meter icon={<Thermometer size={14} />} label="Temp" value={`${device.temperature}`} unit="°C" pct={(device.temperature / 80) * 100} tone="orange" />
        <Meter icon={<HardDrive size={14} />} label="Storage" value={`${device.storage}`} unit="%" pct={device.storage} tone="neon" />
        <Meter icon={<Wifi size={14} />} label="Signal" value={`${device.rssi}`} unit=" dBm" pct={rssiPct} tone="electric" />
        <Meter icon={<Activity size={14} />} label="Latency" value={online ? `${device.latency}` : '—'} unit=" ms" pct={online ? Math.min(100, device.latency * 1.5) : 0} tone="neon" />
      </div>

      <WifiConnectionCard />
    </div>
  );
}
