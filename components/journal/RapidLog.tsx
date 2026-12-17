// Rapid Logging: fast capture (note / event / task) with one-click promote to To-Do, Waiting For, or Someday.
'use client';

import { useState } from 'react';
import {
  type BulletType,
  type JournalEntry,
  formatShortDate,
} from '@/lib/journal';
import type { JournalActions } from '@/components/journal/useJournal';
import {
  BTN_PRIMARY,
  BTN_SUBTLE,
  INPUT,
  PanelBox,
  SELECT,
  SectionTitle,
} from '@/components/journal/ui';

export const BULLET_ICON: Record<BulletType, string> = {
  note: '–',
  event: '○',
  task: '•',
  done: '✕',
};

export default function RapidLog({
  entries,
  actions,
}: {
  entries: JournalEntry[];
  actions: JournalActions;
}) {
  const [text, setText] = useState('');
  const [type, setType] = useState<BulletType>('note');

  const notes = entries
    .filter((e) => e.kind === 'rapid_note' && !e.archived)
    .slice(0, 12);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await actions.addEntry({
      kind: 'rapid_note',
      content: text.trim(),
      bullet_type: type,
    });
    setText('');
  }

  return (
    <PanelBox accent="violet">
      <SectionTitle
        title="⚡ Rapid Logging"
        subtitle="Capture now, sort later"
      />
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
        <select
          className={SELECT}
          value={type}
          onChange={(e) => setType(e.target.value as BulletType)}
        >
          <option value="note">– Note</option>
          <option value="event">○ Event</option>
          <option value="task">• Task</option>
        </select>
        <input
          className={INPUT}
          placeholder="Quick thought, event, or task…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className={BTN_PRIMARY}>
          Log
        </button>
      </form>
      {notes.length === 0 ? (
        <p className="mt-3 text-sm text-slate-400">
          Inbox zero for rapid notes.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2">
          {notes.map((n) => (
            <li
              key={n.id}
              className="rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2"
            >
              <div className="text-sm">
                <span className="mr-2 text-slate-400">
                  {BULLET_ICON[n.bullet_type]}
                </span>
                {n.content}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-500 mr-1">
                  {formatShortDate(n.entry_date)}
                </span>
                <button
                  type="button"
                  className={BTN_SUBTLE}
                  onClick={() => actions.promoteEntry(n, 'todo')}
                >
                  → To-Do
                </button>
                <button
                  type="button"
                  className={BTN_SUBTLE}
                  onClick={() => actions.promoteEntry(n, 'waiting')}
                >
                  → Waiting For
                </button>
                <button
                  type="button"
                  className={BTN_SUBTLE}
                  onClick={() => actions.promoteEntry(n, 'someday')}
                >
                  → Someday
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PanelBox>
  );
}
