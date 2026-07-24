// Scheduler: daily/weekly/monthly/date rules with priority + conflict hints.
// Author: Amal Babu
import { useState } from 'react';
import { CalendarClock, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { useStudio } from '@/store/useStudio';
import type { ScheduleRepeat } from '@/types';
import { Segmented, Toggle } from '@/components/ui/controls';
import { cn } from '@/utils/cn';

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function Scheduler() {
  const schedules = useStudio((s) => s.schedules);
  const messages = useStudio((s) => s.messages);
  const addSchedule = useStudio((s) => s.addSchedule);
  const removeSchedule = useStudio((s) => s.removeSchedule);
  const toggleSchedule = useStudio((s) => s.toggleSchedule);

  const [repeat, setRepeat] = useState<ScheduleRepeat>('daily');
  const [time, setTime] = useState('09:00');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [messageId, setMessageId] = useState(messages[0]?.id ?? '');
  const [priority, setPriority] = useState(1);

  const nameOf = (id: string) => messages.find((m) => m.id === id)?.text ?? '(deleted)';

  const conflicts = new Set(
    schedules
      .filter((a) => schedules.some((b) => b.id !== a.id && b.time === a.time && b.repeat === a.repeat))
      .map((s) => s.id),
  );

  const create = () => {
    if (!messageId) return;
    addSchedule({ messageId, repeat, time, days, date: undefined, priority, enabled: true });
  };

  return (
    <div className="space-y-4">
      <div className="card p-4 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <CalendarClock size={16} className="text-purple" /> New Schedule
        </h3>

        <Segmented
          value={repeat}
          onChange={setRepeat}
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
            { value: 'date', label: 'Date' },
          ]}
        />

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5">
            <span className="label">Message</span>
            <select className="field" value={messageId} onChange={(e) => setMessageId(e.target.value)}>
              {messages.map((m) => (
                <option key={m.id} value={m.id} className="bg-void">
                  {m.text || '—'}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="label">{repeat === 'date' ? 'Date' : 'Time'}</span>
            <input
              type={repeat === 'date' ? 'date' : 'time'}
              className="field"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
        </div>

        {repeat === 'weekly' && (
          <div className="flex gap-1.5">
            {DAYS.map((d, i) => (
              <button
                key={i}
                onClick={() => setDays((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]))}
                className={cn(
                  'h-8 w-8 rounded-lg text-xs font-semibold transition',
                  days.includes(i) ? 'bg-electric text-white' : 'glass text-slate-400',
                )}
              >
                {d}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3">
          <label className="flex flex-1 items-center gap-2">
            <span className="label">Priority</span>
            <input
              type="number"
              min={1}
              max={10}
              className="field w-20 py-1.5"
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
            />
          </label>
          <button className="btn-primary text-xs ml-auto" onClick={create}>
            <Plus size={14} /> Add Schedule
          </button>
        </div>
      </div>

      <div className="card p-4 space-y-2">
        <h3 className="text-sm font-semibold text-slate-100">
          Scheduled ({schedules.length})
        </h3>
        {schedules.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-600">No schedules yet.</p>
        )}
        {schedules.map((s) => (
          <div key={s.id} className="flex items-center gap-3 rounded-xl border border-white/10 p-2.5">
            <Toggle checked={s.enabled} onChange={() => toggleSchedule(s.id)} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-100">{nameOf(s.messageId)}</p>
              <p className="text-[11px] text-slate-500">
                {s.repeat} · {s.time} · priority {s.priority}
                {s.repeat === 'weekly' && ` · ${s.days.map((d) => DAYS[d]).join('')}`}
              </p>
            </div>
            {conflicts.has(s.id) && (
              <span className="chip bg-orange/15 text-orange" title="Time conflict">
                <AlertTriangle size={12} /> conflict
              </span>
            )}
            <button className="btn-icon h-8 w-8 hover:text-alert" onClick={() => removeSchedule(s.id)}>
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
