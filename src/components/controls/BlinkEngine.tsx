// Blink-engine panel. Author: Amal Babu
import { Lightbulb } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import type { BlinkConfig } from '@/types';
import { Section, Field, Slider, ToggleRow } from '@/components/ui/controls';

export function BlinkEngine() {
  const message = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  if (!message) return null;

  const b = message.blink;
  const patch = (p: Partial<BlinkConfig>) =>
    updateMessage(message.id, { blink: { ...b, ...p } });

  return (
    <Section title="Blink Engine" icon={<Lightbulb size={16} className="text-orange" />}>
      <ToggleRow label="Enable Blink" checked={b.enabled} onChange={(enabled) => patch({ enabled })} />

      <div className={b.enabled ? 'space-y-3' : 'space-y-3 opacity-40 pointer-events-none'}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Count" hint={b.infinite ? '∞' : `${b.count}`}>
            <Slider value={b.count} min={1} max={20} onChange={(v) => patch({ count: v })} />
          </Field>
          <Field label="Interval" hint={`${b.interval}ms`}>
            <Slider value={b.interval} min={50} max={2000} step={50} onChange={(v) => patch({ interval: v })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-x-4">
          <ToggleRow label="Fade Blink" checked={b.fade} onChange={(fade) => patch({ fade })} />
          <ToggleRow label="Brightness" checked={b.brightnessBlink} onChange={(brightnessBlink) => patch({ brightnessBlink })} />
          <ToggleRow label="Infinite" checked={b.infinite} onChange={(infinite) => patch({ infinite })} />
          <ToggleRow label="Before Scroll" checked={b.beforeScroll} onChange={(beforeScroll) => patch({ beforeScroll })} />
          <ToggleRow label="During Scroll" checked={b.duringScroll} onChange={(duringScroll) => patch({ duringScroll })} />
          <ToggleRow label="After Scroll" checked={b.afterScroll} onChange={(afterScroll) => patch({ afterScroll })} />
        </div>
      </div>
    </Section>
  );
}
