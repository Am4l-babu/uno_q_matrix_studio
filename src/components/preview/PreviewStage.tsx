// Live preview stage that frames the LED matrix like real hardware, with
// transport controls and a one-tap "push to device". Author: Amal Babu
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, Send, Maximize2, Rows3 } from 'lucide-react';
import { LedMatrix } from './LedMatrix';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import { toDisplayPacket, estimateRuntime } from '@/services/protocol';
import { api } from '@/services/api/rest';
import { toast } from '@/components/ui/toast';
import type { DeviceSocket } from '@/services/websocket/DeviceSocket';

// The physical UNO Q matrix is a fixed 8x13 monochrome grid (104 pixels).
// The larger options are software-only simulations of a bigger sign — they
// don't correspond to any real UNO Q hardware.
const SIZE_OPTIONS = [
  { rows: 8, cols: 13, label: '8×13', hint: 'Real UNO Q' },
  { rows: 16, cols: 64, label: '16×64', hint: 'Simulated' },
  { rows: 32, cols: 128, label: '32×128', hint: 'Simulated' },
];

export function PreviewStage({ socket }: { socket: DeviceSocket }) {
  const message = useActiveMessage();
  const log = useStudio((s) => s.log);
  const connection = useStudio((s) => s.connection);
  const [playing, setPlaying] = useState(true);
  const [size, setSize] = useState(SIZE_OPTIONS[0]);

  if (!message) return null;

  const runtime = (estimateRuntime(message) / 1000).toFixed(1);

  const push = async () => {
    const packet = toDisplayPacket(message);
    const sent = socket.send(packet);
    log('tx', `display → ${JSON.stringify(packet).length} bytes`);
    if (sent) {
      toast.success('Sent to device', message.text);
    } else {
      // Fall back to REST, otherwise queue offline.
      try {
        await api.display(message);
        toast.success('Sent via REST', message.text);
        log('tx', 'display sent over REST fallback');
      } catch {
        toast.warn('Queued offline', `${socket.queued} packet(s) pending`);
        log('warn', 'Device offline — packet queued');
      }
    }
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="chip glass text-cyan">
            <Maximize2 size={12} /> Live Preview
          </span>
          <span className="chip glass text-slate-400">
            {message.effect.replace('_', ' ')}
          </span>
          <span
            className={`chip ${size.hint === 'Real UNO Q' ? 'bg-neon/15 text-neon' : 'glass text-slate-500'}`}
            title={size.hint === 'Real UNO Q' ? 'Matches the physical 8×13 matrix' : 'No matching real hardware — simulation only'}
          >
            {size.hint}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline chip glass text-slate-400" title="Estimated runtime">
            ~{runtime}s
          </span>
          <div className="chip glass gap-1 px-1.5">
            <Rows3 size={13} className="text-slate-400" />
            {SIZE_OPTIONS.map((opt) => (
              <button
                key={opt.label}
                onClick={() => setSize(opt)}
                title={opt.hint}
                className={`rounded px-1.5 text-[11px] ${
                  size.label === opt.label ? 'text-white bg-white/15' : 'text-slate-500'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button className="btn-icon" onClick={() => setPlaying((p) => !p)} aria-label="Play/pause">
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            className="btn-primary text-xs px-3 py-2"
            onClick={push}
            disabled={connection === 'connecting'}
          >
            <Send size={14} /> Push
          </button>
        </div>
      </div>

      <motion.div
        layout
        className="relative bg-black"
        style={{ aspectRatio: `${size.cols} / ${size.rows}` }}
      >
        {/* subtle vignette + bezel */}
        <div className="pointer-events-none absolute inset-0 rounded-b-2xl shadow-[inset_0_0_120px_rgba(0,0,0,0.9)]" />
        <LedMatrix
          message={message}
          rows={size.rows}
          cols={size.cols}
          playing={playing}
          className="h-full w-full"
        />
      </motion.div>
    </div>
  );
}
