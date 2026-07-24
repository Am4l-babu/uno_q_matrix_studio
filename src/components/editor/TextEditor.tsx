// Multilingual text editor: Unicode/emoji/Malayalam/RTL, live counts,
// undo/redo, templates, and find & replace. Author: Amal Babu
import { useMemo, useState } from 'react';
import { Undo2, Redo2, Replace, Sparkles, Hash, Type as TypeIcon } from 'lucide-react';
import { useActiveMessage, useStudio } from '@/store/useStudio';
import { estimateRuntime } from '@/services/protocol';
import { Section, Field } from '@/components/ui/controls';

const TEMPLATES = [
  'WELCOME 👋',
  'OPEN NOW',
  'SALE 50% OFF',
  'സ്വാഗതം', // Malayalam: welcome
  'HELLO WORLD',
  '★ SPECIAL ★',
];

export function TextEditor() {
  const message = useActiveMessage();
  const updateMessage = useStudio((s) => s.updateMessage);
  const undo = useStudio((s) => s.undo);
  const redo = useStudio((s) => s.redo);
  const [find, setFind] = useState('');
  const [replaceWith, setReplaceWith] = useState('');
  const [showReplace, setShowReplace] = useState(false);

  const stats = useMemo(() => {
    if (!message) return { chars: 0, words: 0, runtime: '0.0' };
    const chars = [...message.text].length;
    const words = message.text.trim().split(/\s+/).filter(Boolean).length;
    return { chars, words, runtime: (estimateRuntime(message) / 1000).toFixed(1) };
  }, [message]);

  if (!message) return null;

  const setText = (text: string) => updateMessage(message.id, { text });

  const applyReplace = () => {
    if (!find) return;
    setText(message.text.split(find).join(replaceWith));
  };

  const rtl = /[֐-׿؀-ۿ܀-ݏ]/.test(message.text);

  return (
    <Section
      title="Text Editor"
      icon={<TypeIcon size={16} className="text-cyan" />}
      actions={
        <div className="flex items-center gap-1">
          <button className="btn-icon h-8 w-8" onClick={undo} aria-label="Undo">
            <Undo2 size={15} />
          </button>
          <button className="btn-icon h-8 w-8" onClick={redo} aria-label="Redo">
            <Redo2 size={15} />
          </button>
          <button
            className="btn-icon h-8 w-8"
            onClick={() => setShowReplace((v) => !v)}
            aria-label="Find and replace"
          >
            <Replace size={15} />
          </button>
        </div>
      }
    >
      <Field label="Message" hint={rtl ? 'RTL detected' : 'Unicode · Emoji · Malayalam'}>
        <textarea
          className="field min-h-[84px] resize-y font-medium"
          dir={rtl ? 'rtl' : 'ltr'}
          value={message.text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type anything — English, Malayalam, emoji…"
          spellCheck={false}
        />
      </Field>

      {showReplace && (
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-xl bg-black/25 p-2">
          <input
            className="field py-1.5"
            placeholder="Find"
            value={find}
            onChange={(e) => setFind(e.target.value)}
          />
          <input
            className="field py-1.5"
            placeholder="Replace"
            value={replaceWith}
            onChange={(e) => setReplaceWith(e.target.value)}
          />
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={applyReplace}>
            Replace
          </button>
        </div>
      )}

      <div className="flex items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <Hash size={13} /> {stats.chars} chars
        </span>
        <span className="flex items-center gap-1.5">
          <TypeIcon size={13} /> {stats.words} words
        </span>
        <span className="flex items-center gap-1.5">
          <Sparkles size={13} className="text-electric" /> ~{stats.runtime}s runtime
        </span>
      </div>

      <div>
        <p className="label mb-1.5">Templates</p>
        <div className="flex flex-wrap gap-1.5">
          {TEMPLATES.map((t) => (
            <button
              key={t}
              onClick={() => setText(t)}
              className="chip glass hover:bg-white/10 text-slate-300"
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </Section>
  );
}
