// Playlist manager: reorder (drag), multi-select, duplicate, delete,
// import/export JSON. Author: Amal Babu
import { useRef, useState } from 'react';
import { Reorder } from 'framer-motion';
import {
  Plus, Copy, Trash2, Download, Upload, GripVertical, CheckSquare, Square,
} from 'lucide-react';
import { useStudio } from '@/store/useStudio';
import type { Message } from '@/types';
import { LedMatrix } from '@/components/preview/LedMatrix';
import { toast } from '@/components/ui/toast';
import { cn } from '@/utils/cn';

export function PlaylistManager() {
  const messages = useStudio((s) => s.messages);
  const activeId = useStudio((s) => s.activeId);
  const selectedIds = useStudio((s) => s.selectedIds);
  const setActive = useStudio((s) => s.setActive);
  const toggleSelect = useStudio((s) => s.toggleSelect);
  const addMessage = useStudio((s) => s.addMessage);
  const duplicateMessage = useStudio((s) => s.duplicateMessage);
  const removeMessage = useStudio((s) => s.removeMessage);
  const importMessages = useStudio((s) => s.importMessages);
  const fileRef = useRef<HTMLInputElement>(null);
  const [order, setOrder] = useState<Message[]>(messages);

  // Keep local reorder state synced with the store list.
  if (order.length !== messages.length || order.some((m, i) => m.id !== messages[i]?.id)) {
    setOrder(messages);
  }

  const commitOrder = (next: Message[]) => {
    setOrder(next);
    useStudio.setState({ messages: next });
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(messages, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uno-q-playlist-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Playlist exported', `${messages.length} messages`);
  };

  const importJSON = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (!Array.isArray(parsed)) throw new Error('Expected an array');
      importMessages(parsed as Message[]);
      toast.success('Playlist imported', file.name);
    } catch (e) {
      toast.error('Import failed', (e as Error).message);
    }
  };

  return (
    <div className="card p-4 space-y-3">
      <header className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-100">
          Playlist <span className="text-slate-500">· {messages.length}</span>
        </h3>
        <div className="flex items-center gap-1.5">
          <button className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => addMessage()}>
            <Plus size={14} /> Add
          </button>
          <button className="btn-icon h-8 w-8" onClick={exportJSON} aria-label="Export">
            <Download size={15} />
          </button>
          <button className="btn-icon h-8 w-8" onClick={() => fileRef.current?.click()} aria-label="Import">
            <Upload size={15} />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => e.target.files?.[0] && importJSON(e.target.files[0])}
          />
        </div>
      </header>

      <Reorder.Group axis="y" values={order} onReorder={commitOrder} className="space-y-2">
        {order.map((m) => {
          const selected = selectedIds.includes(m.id);
          return (
            <Reorder.Item
              key={m.id}
              value={m}
              className={cn(
                'group flex items-center gap-2 rounded-xl border p-2 transition',
                activeId === m.id
                  ? 'border-electric/60 bg-white/[0.06]'
                  : 'border-white/10 hover:bg-white/[0.03]',
              )}
            >
              <GripVertical size={16} className="shrink-0 cursor-grab text-slate-600" />
              <button onClick={() => toggleSelect(m.id)} aria-label="Select">
                {selected ? (
                  <CheckSquare size={16} className="text-electric" />
                ) : (
                  <Square size={16} className="text-slate-600" />
                )}
              </button>

              <button
                className="h-9 w-24 shrink-0 overflow-hidden rounded-md bg-black"
                onClick={() => setActive(m.id)}
              >
                <LedMatrix message={m} rows={8} cols={30} className="h-full w-full" />
              </button>

              <button className="min-w-0 flex-1 text-left" onClick={() => setActive(m.id)}>
                <p className="truncate text-sm font-medium text-slate-100">{m.text || '—'}</p>
                <p className="truncate text-[11px] text-slate-500">
                  {m.effect.replace('_', ' ')} · {m.style.font} · {m.color}
                </p>
              </button>

              <div className="flex items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                <button
                  className="btn-icon h-8 w-8"
                  onClick={() => duplicateMessage(m.id)}
                  aria-label="Duplicate"
                >
                  <Copy size={14} />
                </button>
                <button
                  className="btn-icon h-8 w-8 hover:text-alert"
                  onClick={() => removeMessage(m.id)}
                  aria-label="Delete"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </Reorder.Item>
          );
        })}
      </Reorder.Group>

      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between rounded-xl bg-electric/10 px-3 py-2 text-xs">
          <span className="text-slate-200">{selectedIds.length} selected</span>
          <button
            className="text-alert hover:underline"
            onClick={() => {
              selectedIds.forEach(removeMessage);
              useStudio.getState().clearSelection();
            }}
          >
            Delete selected
          </button>
        </div>
      )}
    </div>
  );
}
