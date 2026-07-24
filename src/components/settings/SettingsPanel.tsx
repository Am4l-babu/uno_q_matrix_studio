// Settings: appearance, accessibility, developer, protocol inspector.
// Author: Amal Babu
import { SlidersHorizontal, Braces } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import { toDisplayPacket } from '@/services/protocol';
import { Section, ToggleRow } from '@/components/ui/controls';

const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'ml', label: 'മലയാളം' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ar', label: 'العربية' },
];

export function SettingsPanel() {
  const settings = useStudio((s) => s.settings);
  const patch = useStudio((s) => s.patchSettings);
  const message = useActiveMessage();

  return (
    <div className="space-y-4">
      <Section title="Appearance & Language" icon={<SlidersHorizontal size={16} className="text-cyan" />}>
        <label className="space-y-1.5 block">
          <span className="label">Language</span>
          <select
            className="field"
            value={settings.language}
            onChange={(e) => patch({ language: e.target.value })}
          >
            {LANGS.map((l) => (
              <option key={l.code} value={l.code} className="bg-void">{l.label}</option>
            ))}
          </select>
        </label>
        <ToggleRow label="Animations" checked={settings.animations} onChange={(animations) => patch({ animations })} />
        <ToggleRow label="Autosave" checked={settings.autosave} onChange={(autosave) => patch({ autosave })} />
      </Section>

      <Section title="Accessibility">
        <ToggleRow label="Reduced motion" checked={settings.reducedMotion} onChange={(reducedMotion) => patch({ reducedMotion })} />
        <ToggleRow label="High contrast" checked={settings.highContrast} onChange={(highContrast) => patch({ highContrast })} />
        <ToggleRow label="Large text mode" checked={settings.largeText} onChange={(largeText) => patch({ largeText })} />
      </Section>

      <Section title="Advanced">
        <ToggleRow label="Developer mode" checked={settings.developerMode} onChange={(developerMode) => patch({ developerMode })} />
        <ToggleRow label="Experimental features" checked={settings.experimental} onChange={(experimental) => patch({ experimental })} />
      </Section>

      {settings.developerMode && message && (
        <Section title="Protocol Inspector" icon={<Braces size={16} className="text-neon" />}>
          <pre className="overflow-x-auto rounded-xl bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-neon">
            {JSON.stringify(toDisplayPacket(message), null, 2)}
          </pre>
        </Section>
      )}

      <p className="text-center text-xs text-slate-600">
        UNO Q Studio v1.0.0 — designed & built by Amal Babu
      </p>
    </div>
  );
}
