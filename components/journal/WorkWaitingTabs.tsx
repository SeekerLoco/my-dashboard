// Work 💼 tab (context-filtered work tasks, work projects, Fri→Mon auto-defer rule) and Waiting For 6-column table.
'use client';

import { useState } from 'react';
import {
  TASK_CONTEXTS,
  formatShortDate,
  getNextWorkdayDeferDate,
} from '@/lib/journal';
import type { JournalState } from '@/components/journal/useJournal';
import { AddTaskForm, TaskRow } from '@/components/journal/TodoList';
import {
  BTN_PRIMARY,
  BTN_SUBTLE,
  FilterPill,
  INPUT,
  PanelBox,
  ProjectStatusBadge,
  SELECT,
  SectionTitle,
} from '@/components/journal/ui';

export function WorkTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const [context, setContext] = useState('all');
  const nextWorkday = getNextWorkdayDeferDate();

  const workProjects = data.projects.filter((p) => p.area === 'work');
  const projectById = new Map(data.projects.map((p) => [p.id, p]));
  const workTasks = data.tasks
    .filter((t) => t.scope === 'work' && t.status === 'open')
    .filter((t) => context === 'all' || t.context === context);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2 grid gap-4 content-start">
        <PanelBox accent="blue">
          <SectionTitle
            title="💼 Work Tasks"
            subtitle="Auto-defer rule: Friday/weekend work items always defer to Monday"
            right={
              <span className="rounded-full bg-sky-500/15 border border-sky-400/30 px-2.5 py-1 text-xs text-sky-200">
                Next workday: {nextWorkday.label}
              </span>
            }
          />
          <div className="flex flex-wrap gap-1.5 mb-3">
            <FilterPill
              active={context === 'all'}
              onClick={() => setContext('all')}
            >
              All contexts
            </FilterPill>
            {TASK_CONTEXTS.map((c) => (
              <FilterPill
                key={c}
                active={context === c}
                onClick={() => setContext(c)}
              >
                {c}
              </FilterPill>
            ))}
          </div>
          <div className="mb-3">
            <AddTaskForm
              projects={data.projects}
              actions={actions}
              defaultScope="work"
              defaultBucket="up_next"
            />
          </div>
          {workTasks.length === 0 ? (
            <p className="text-sm text-slate-400">
              No open work tasks in this context.
            </p>
          ) : (
            <ul className="grid gap-2">
              {workTasks.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  project={
                    t.project_id ? projectById.get(t.project_id) : undefined
                  }
                  actions={actions}
                />
              ))}
            </ul>
          )}
        </PanelBox>
      </div>

      <PanelBox accent="orange" className="content-start">
        <SectionTitle
          title="💼 Work Projects"
          subtitle={`${workProjects.length} tracked`}
        />
        {workProjects.length === 0 ? (
          <p className="text-sm text-slate-400">No work projects yet.</p>
        ) : (
          <ul className="grid gap-3">
            {workProjects.map((p) => (
              <li
                key={p.id}
                className="rounded-lg bg-white/[0.03] border border-white/5 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm">{p.name}</span>
                  <ProjectStatusBadge status={p.status} />
                </div>
                {p.desired_outcome && (
                  <p className="mt-1 text-xs text-slate-400">
                    {p.desired_outcome}
                  </p>
                )}
                {p.next_action && (
                  <p className="mt-1.5 text-xs text-sky-300">
                    Next: {p.next_action}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </PanelBox>
    </div>
  );
}

export function WaitingForTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const [filter, setFilter] = useState<'open' | 'closed'>('open');
  const [item, setItem] = useState('');
  const [who, setWho] = useState('');
  const [dateAsked, setDateAsked] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');

  const openCount = data.waitingFor.filter((w) => w.status === 'open').length;
  const closedCount = data.waitingFor.filter(
    (w) => w.status === 'closed',
  ).length;
  const rows = data.waitingFor.filter((w) => w.status === filter);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!item.trim()) return;
    await actions.addWaiting({
      item: item.trim(),
      who: who.trim() || null,
      date_asked: dateAsked || null,
      follow_up_on: followUp || null,
      project_area: area.trim() || null,
      notes: notes.trim() || null,
    });
    setItem('');
    setWho('');
    setDateAsked('');
    setFollowUp('');
    setArea('');
    setNotes('');
  }

  return (
    <PanelBox accent="orange">
      <SectionTitle
        title="⏳ Waiting For"
        subtitle="6-column Open / Closed tracker"
        right={
          <div className="flex gap-1.5">
            <FilterPill
              active={filter === 'open'}
              onClick={() => setFilter('open')}
            >
              Open ({openCount})
            </FilterPill>
            <FilterPill
              active={filter === 'closed'}
              onClick={() => setFilter('closed')}
            >
              Closed ({closedCount})
            </FilterPill>
          </div>
        }
      />

      <form onSubmit={submit} className="grid gap-2 sm:grid-cols-6 mb-4">
        <input
          className={`${INPUT} sm:col-span-2`}
          placeholder="Item waiting on…"
          value={item}
          onChange={(e) => setItem(e.target.value)}
        />
        <input
          className={INPUT}
          placeholder="Who"
          value={who}
          onChange={(e) => setWho(e.target.value)}
        />
        <input
          type="date"
          className={SELECT}
          value={dateAsked}
          onChange={(e) => setDateAsked(e.target.value)}
          title="Date asked"
          aria-label="Date asked"
        />
        <input
          type="date"
          className={SELECT}
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
          title="Follow up on"
          aria-label="Follow up on"
        />
        <input
          className={INPUT}
          placeholder="Project / Area"
          value={area}
          onChange={(e) => setArea(e.target.value)}
        />
        <input
          className={`${INPUT} sm:col-span-5`}
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <button type="submit" className={BTN_PRIMARY}>
          + Add
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-white/10 text-xs text-slate-400">
              <th className="py-2 pr-3 font-medium">Item</th>
              <th className="py-2 pr-3 font-medium">Who</th>
              <th className="py-2 pr-3 font-medium">Date asked</th>
              <th className="py-2 pr-3 font-medium">Follow up on</th>
              <th className="py-2 pr-3 font-medium">Project / Area</th>
              <th className="py-2 pr-3 font-medium">Notes</th>
              <th className="py-2 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-4 text-slate-400">
                  No {filter} Waiting For items.
                </td>
              </tr>
            ) : (
              rows.map((w) => (
                <tr key={w.id} className="hover:bg-white/[0.02]">
                  <td className="py-2.5 pr-3 font-medium">{w.item}</td>
                  <td className="py-2.5 pr-3 text-slate-300">{w.who || '—'}</td>
                  <td className="py-2.5 pr-3 text-slate-400">
                    {formatShortDate(w.date_asked)}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-400">
                    {formatShortDate(w.follow_up_on)}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-300">
                    {w.project_area || '—'}
                  </td>
                  <td className="py-2.5 pr-3 text-slate-400">
                    {w.notes || '—'}
                  </td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      className={BTN_SUBTLE}
                      onClick={() =>
                        actions.setWaitingStatus(
                          w,
                          w.status === 'open' ? 'closed' : 'open',
                        )
                      }
                    >
                      {w.status === 'open' ? 'Close' : 'Reopen'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </PanelBox>
  );
}
