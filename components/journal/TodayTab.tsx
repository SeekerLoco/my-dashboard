// Today tab: weather + calendar strip, persistent To-Do list, Rapid Logging, and today's Daily Log (no habit lines).
'use client';

import { getLocalDateString } from '@/lib/dates';
import { formatShortDate } from '@/lib/journal';
import type { JournalState } from '@/components/journal/useJournal';
import WeatherStrip from '@/components/journal/WeatherStrip';
import TodoList from '@/components/journal/TodoList';
import RapidLog, { BULLET_ICON } from '@/components/journal/RapidLog';
import { PanelBox, SectionTitle } from '@/components/journal/ui';

export default function TodayTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const today = getLocalDateString();
  const todays = data.entries.filter(
    (e) =>
      e.entry_date === today &&
      (e.kind === 'daily_log' || e.kind === 'rapid_note'),
  );
  const events = todays.filter((e) => e.bullet_type === 'event');
  const done = todays.filter((e) => e.bullet_type === 'done');
  const notes = todays.filter(
    (e) => e.bullet_type === 'note' || e.bullet_type === 'task',
  );

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="grid gap-4 lg:col-span-3 md:grid-cols-2">
        <WeatherStrip />
        <PanelBox accent="emerald">
          <SectionTitle
            title="📅 Today's Calendar"
            subtitle={formatShortDate(today)}
          />
          {events.length === 0 ? (
            <p className="text-sm text-slate-400">
              No events logged for today. Piper adds confirmed 📅 events to the
              Daily Log.
            </p>
          ) : (
            <ul className="grid gap-1.5 text-sm">
              {events.map((e) => (
                <li key={e.id} className="flex gap-2">
                  <span className="text-emerald-300">○</span>
                  {e.content}
                </li>
              ))}
            </ul>
          )}
        </PanelBox>
      </div>
      <div className="lg:col-span-2">
        <TodoList
          tasks={data.tasks}
          projects={data.projects}
          actions={actions}
        />
      </div>
      <div className="grid gap-4 content-start">
        <RapidLog entries={data.entries} actions={actions} />
        <PanelBox accent="orange">
          <SectionTitle
            title="📓 Today's Daily Log"
            subtitle="Completed, events & notes"
          />
          {done.length + notes.length + events.length === 0 ? (
            <p className="text-sm text-slate-400">Nothing logged yet today.</p>
          ) : (
            <ul className="grid gap-1.5 text-sm">
              {[...events, ...done, ...notes].map((e) => (
                <li key={e.id} className="flex gap-2">
                  <span className="w-3 shrink-0 text-slate-400">
                    {BULLET_ICON[e.bullet_type]}
                  </span>
                  <span
                    className={e.bullet_type === 'done' ? 'text-slate-300' : ''}
                  >
                    {e.content}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PanelBox>
      </div>
    </div>
  );
}
