// Color + brightness controls with quick swatches. Author: Amal Babu
import { Palette } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import { Section, Field, Slider } from '@/components/ui/controls';
import { cn } from '@/utils/cn';

const SWATCHES = [
  '#22d3ee', '#2f6bff', '#8b5cf6', '#34f5a0',
  '#ff9f45', '#ff4d5e', '#ffffff', '#f0abfc',
];

export function ColorControls() {
  const message = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  if (!message) return null;

  return (
    <Section title="Color & Brightness" icon={<Palette size={16} className="text-neon" />}>
      <p className="-mt-1 text-[11px] text-slate-500">
        <span className="text-orange">Preview only.</span> The real UNO Q matrix is a single
        monochrome LED color, and its text rendering is strictly on/off — color and brightness
        below shape the on-screen simulation, not the physical board.
      </p>
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={message.color}
          onChange={(e) => updateMessage(message.id, { color: e.target.value })}
          className="h-11 w-11 cursor-pointer rounded-xl border border-white/10 bg-transparent"
          aria-label="Pick color"
        />
        <input
          className="field font-mono uppercase"
          value={message.color}
          onChange={(e) => updateMessage(message.id, { color: e.target.value })}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {SWATCHES.map((c) => (
          <button
            key={c}
            onClick={() => updateMessage(message.id, { color: c })}
            style={{ background: c }}
            aria-label={`Set color ${c}`}
            className={cn(
              'h-7 w-7 rounded-lg ring-offset-2 ring-offset-void transition',
              message.color.toLowerCase() === c.toLowerCase() && 'ring-2 ring-white',
            )}
          />
        ))}
      </div>

      <Field label="Brightness" hint={`${message.brightness} / 255`}>
        <Slider
          value={message.brightness}
          min={0}
          max={255}
          onChange={(v) => updateMessage(message.id, { brightness: v })}
        />
      </Field>
    </Section>
  );
}
