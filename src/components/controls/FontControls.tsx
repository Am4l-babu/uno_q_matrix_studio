// Font family, sizing, spacing, alignment, transform controls.
// Author: Amal Babu
import { Type, FlipHorizontal2, FlipVertical2, RotateCw } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import type { FontId, TextStyle } from '@/types';
import { Section, Field, Slider, Segmented, ToggleRow } from '@/components/ui/controls';
import { cn } from '@/utils/cn';

const FONTS: { id: FontId; label: string }[] = [
  { id: 'tiny', label: 'Tiny' },
  { id: 'medium', label: 'Medium' },
  { id: 'bold', label: 'Bold' },
  { id: 'pixel', label: 'Pixel' },
  { id: 'retro', label: 'Retro' },
  { id: 'lcd', label: 'LCD' },
  { id: 'digital', label: 'Digital' },
  { id: 'dotmatrix', label: 'Dot Matrix' },
  { id: 'f5x7', label: '5×7' },
  { id: 'f8x8', label: '8×8' },
  { id: 'f16x16', label: '16×16' },
];

export function FontControls() {
  const message = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  if (!message) return null;

  const patch = (p: Partial<TextStyle>) =>
    updateMessage(message.id, { style: { ...message.style, ...p } });
  const s = message.style;

  return (
    <Section title="Font & Layout" icon={<Type size={16} className="text-purple" />}>
      <div>
        <p className="label mb-1.5">Font</p>
        <p className="-mt-0.5 mb-1.5 text-[11px] text-slate-500">
          <span className="text-orange">Preview only.</span> The UNO Q firmware always renders
          with the bundled 5×7 ASCII font, regardless of what's picked here.
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {FONTS.map((f) => (
            <button
              key={f.id}
              onClick={() => patch({ font: f.id })}
              className={cn(
                'rounded-lg px-2 py-2 text-xs font-medium transition',
                s.font === f.id
                  ? 'bg-white/12 text-white ring-1 ring-electric/50'
                  : 'glass text-slate-400 hover:text-white',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <Field label="Letter Spacing" hint={`${s.letterSpacing}`}>
        <Slider value={s.letterSpacing} min={0} max={12} onChange={(v) => patch({ letterSpacing: v })} />
      </Field>
      <Field label="Word Spacing" hint={`${s.wordSpacing}`}>
        <Slider value={s.wordSpacing} min={0} max={20} onChange={(v) => patch({ wordSpacing: v })} />
      </Field>

      <Field label="Alignment">
        <Segmented
          value={s.alignment}
          onChange={(alignment) => patch({ alignment })}
          options={[
            { value: 'left', label: 'Left' },
            { value: 'center', label: 'Center' },
            { value: 'right', label: 'Right' },
          ]}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Padding X" hint={`${s.paddingX}`}>
          <Slider value={s.paddingX} min={0} max={16} onChange={(v) => patch({ paddingX: v })} />
        </Field>
        <Field label="Padding Y" hint={`${s.paddingY}`}>
          <Slider value={s.paddingY} min={0} max={16} onChange={(v) => patch({ paddingY: v })} />
        </Field>
      </div>

      <Field label="Rotation">
        <div className="flex items-center gap-2">
          <Segmented
            value={String(s.rotation)}
            onChange={(v) => patch({ rotation: Number(v) as TextStyle['rotation'] })}
            options={[
              { value: '0', label: '0°' },
              { value: '90', label: '90°' },
              { value: '180', label: '180°' },
              { value: '270', label: '270°' },
            ]}
          />
          <RotateCw size={16} className="text-slate-500" />
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <ToggleRow label="Mirror" checked={s.mirror} onChange={(mirror) => patch({ mirror })} />
        <ToggleRow label="Flip" checked={s.flip} onChange={(flip) => patch({ flip })} />
      </div>
      <div className="flex gap-2 text-slate-600">
        <FlipHorizontal2 size={14} /> <FlipVertical2 size={14} />
      </div>
    </Section>
  );
}
