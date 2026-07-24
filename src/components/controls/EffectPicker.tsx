// Effect gallery — each tile is a live mini-preview. Author: Amal Babu
import { Sparkles } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import type { EffectId } from '@/types';
import { LedMatrix, effectLabels } from '@/components/preview/LedMatrix';
import { Section } from '@/components/ui/controls';
import { cn } from '@/utils/cn';

const EFFECTS: EffectId[] = [
  'static', 'scroll_left', 'scroll_right', 'scroll_up', 'scroll_down',
  'blink', 'fade', 'zoom', 'bounce', 'slide', 'wave', 'pulse',
  'rainbow', 'fire', 'matrix', 'snow', 'sparkle', 'noise',
  'clock', 'typewriter', 'random',
];

// Matches firmware/uno_q_matrix_wifi's parseEffect() exactly. Anything not
// in this set renders here for preview purposes but silently falls back to
// scroll_left on the real 8x13 monochrome UNO Q matrix.
const HARDWARE_SUPPORTED: ReadonlySet<EffectId> = new Set([
  'static', 'scroll_left', 'scroll_right', 'scroll_up', 'scroll_down', 'blink',
]);

export function EffectPicker() {
  const message = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  if (!message) return null;

  return (
    <Section title="Effects" icon={<Sparkles size={16} className="text-orange" />}>
      <p className="-mt-1 text-[11px] text-slate-500">
        Only <span className="text-neon">HW</span>-badged effects render on the real UNO Q
        matrix — everything else is preview-only and falls back to Scroll Left on device.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {EFFECTS.map((eff) => {
          const active = message.effect === eff;
          const supported = HARDWARE_SUPPORTED.has(eff);
          return (
            <button
              key={eff}
              onClick={() => updateMessage(message.id, { effect: eff })}
              className={cn(
                'group relative overflow-hidden rounded-xl border text-left transition',
                active ? 'border-electric ring-1 ring-electric/50' : 'border-white/10 hover:border-white/25',
              )}
            >
              <span
                className={cn(
                  'absolute right-1 top-1 z-10 rounded px-1 py-0.5 text-[9px] font-bold leading-none',
                  supported ? 'bg-neon/20 text-neon' : 'bg-white/10 text-slate-500',
                )}
                title={supported ? 'Renders on real UNO Q hardware' : 'Preview only — falls back to Scroll Left on device'}
              >
                {supported ? 'HW' : 'PREVIEW'}
              </span>
              <div className="h-12 bg-black">
                <LedMatrix
                  message={{ ...message, effect: eff, text: 'ABC' }}
                  rows={8}
                  cols={28}
                  className="h-full w-full"
                />
              </div>
              <div
                className={cn(
                  'px-2 py-1.5 text-[11px] font-medium',
                  active ? 'text-white bg-white/10' : 'text-slate-400',
                )}
              >
                {effectLabels[eff]}
              </div>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
