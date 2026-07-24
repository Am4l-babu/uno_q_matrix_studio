// Full scroll-engine parameter panel. Author: Amal Babu
import { Gauge } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import type { ScrollConfig } from '@/types';
import { Section, Field, Slider, ToggleRow } from '@/components/ui/controls';

export function ScrollEngine() {
  const message = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  if (!message) return null;

  const c = message.scroll;
  const patch = (p: Partial<ScrollConfig>) =>
    updateMessage(message.id, { scroll: { ...c, ...p } });

  return (
    <Section title="Scroll Engine" icon={<Gauge size={16} className="text-electric" />}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Speed" hint={`${c.speed}`}>
          <Slider value={c.speed} min={1} max={100} onChange={(v) => patch({ speed: v })} />
        </Field>
        <Field label="Pixel Speed" hint={`${c.pixelSpeed}px`}>
          <Slider value={c.pixelSpeed} min={1} max={8} onChange={(v) => patch({ pixelSpeed: v })} />
        </Field>
        <Field label="FPS" hint={`${c.fps}`}>
          <Slider value={c.fps} min={10} max={60} step={5} onChange={(v) => patch({ fps: v })} />
        </Field>
        <Field label="Loop Count" hint={c.infinite ? '∞' : `${c.loop}`}>
          <Slider value={c.loop} min={0} max={50} onChange={(v) => patch({ loop: v })} />
        </Field>
        <Field label="Acceleration" hint={`${c.acceleration}`}>
          <Slider value={c.acceleration} min={0} max={100} onChange={(v) => patch({ acceleration: v })} />
        </Field>
        <Field label="Deceleration" hint={`${c.deceleration}`}>
          <Slider value={c.deceleration} min={0} max={100} onChange={(v) => patch({ deceleration: v })} />
        </Field>
        <Field label="Start Delay" hint={`${c.startDelay}ms`}>
          <Slider value={c.startDelay} min={0} max={3000} step={50} onChange={(v) => patch({ startDelay: v })} />
        </Field>
        <Field label="End Delay" hint={`${c.endDelay}ms`}>
          <Slider value={c.endDelay} min={0} max={3000} step={50} onChange={(v) => patch({ endDelay: v })} />
        </Field>
        <Field label="Pause / Word" hint={`${c.pauseWord}ms`}>
          <Slider value={c.pauseWord} min={0} max={2000} step={50} onChange={(v) => patch({ pauseWord: v })} />
        </Field>
        <Field label="Pause / Sentence" hint={`${c.pauseSentence}ms`}>
          <Slider value={c.pauseSentence} min={0} max={4000} step={50} onChange={(v) => patch({ pauseSentence: v })} />
        </Field>
        <Field label="Char Delay" hint={`${c.charDelay}ms`}>
          <Slider value={c.charDelay} min={0} max={500} step={10} onChange={(v) => patch({ charDelay: v })} />
        </Field>
        <Field label="Word Delay" hint={`${c.wordDelay}ms`}>
          <Slider value={c.wordDelay} min={0} max={1000} step={10} onChange={(v) => patch({ wordDelay: v })} />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-x-4 border-t border-white/10 pt-2">
        <ToggleRow label="Infinite" checked={c.infinite} onChange={(infinite) => patch({ infinite })} />
        <ToggleRow label="Reverse" checked={c.reverse} onChange={(reverse) => patch({ reverse })} />
        <ToggleRow label="Smooth" checked={c.smooth} onChange={(smooth) => patch({ smooth })} />
        <ToggleRow label="Continuous" checked={c.continuous} onChange={(continuous) => patch({ continuous })} />
        <ToggleRow label="Wrap" checked={c.wrap} onChange={(wrap) => patch({ wrap })} />
      </div>
    </Section>
  );
}
