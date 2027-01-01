// Weekly Review (Friday 3-step GTD checklist + history) and editable Reference / Areas & Goals / Structure pages.
'use client';

import { useState } from 'react';
import {
  WEEKLY_REVIEW_PHASES,
  type JournalPage,
  type PageSection,
  formatShortDate,
  getWeekStartMonday,
} from '@/lib/journal';
import JournalMarkdown from '@/components/journal/JournalMarkdown';
import type { JournalState } from '@/components/journal/useJournal';
import {
  BTN_PRIMARY,
  BTN_SUBTLE,
  INPUT,
  PanelBox,
  SectionTitle,
} from '@/components/journal/ui';

export function WeeklyReviewTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const currentWeek = getWeekStartMonday();
  const review = data.weeklyReviews.find((r) => r.week_of === currentWeek);
  const checklist = review?.checklist ?? {};
  const topPriorities = review?.top_priorities ?? [];
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const notesValue = notesDraft ?? review?.notes ?? '';

  // Top priorities add / inline edit state
  const [newPriority, setNewPriority] = useState('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editPriorityText, setEditPriorityText] = useState('');

  const allKeys = WEEKLY_REVIEW_PHASES.flatMap((p) =>
    p.items.map((i) => i.key),
  );
  const doneCount = allKeys.filter((k) => checklist[k]).length;
  const pct = Math.round((doneCount / allKeys.length) * 100);
  const past = data.weeklyReviews.filter((r) => r.week_of !== currentWeek);

  function toggleItem(key: string) {
    actions.saveWeeklyReview(currentWeek, {
      checklist: { ...checklist, [key]: !checklist[key] },
    });
  }

  function addPriority(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newPriority.trim();
    if (!trimmed) return;
    actions.saveWeeklyReview(currentWeek, {
      top_priorities: [...topPriorities, trimmed],
    });
    setNewPriority('');
  }

  function startEditPriority(idx: number) {
    setEditingIdx(idx);
    setEditPriorityText(topPriorities[idx] ?? '');
  }

  function saveEditPriority(idx: number) {
    const trimmed = editPriorityText.trim();
    setEditingIdx(null);
    if (!trimmed) {
      removePriority(idx);
      return;
    }
    if (trimmed === topPriorities[idx]) return;
    const next = topPriorities.map((item, i) => (i === idx ? trimmed : item));
    actions.saveWeeklyReview(currentWeek, { top_priorities: next });
  }

  function removePriority(idx: number) {
    const next = topPriorities.filter((_, i) => i !== idx);
    if (editingIdx === idx) setEditingIdx(null);
    actions.saveWeeklyReview(currentWeek, { top_priorities: next });
  }

  function saveNotes() {
    actions.saveWeeklyReview(currentWeek, { notes: notesValue.trim() || null });
    setNotesDraft(null);
  }

  function completeReview() {
    actions.saveWeeklyReview(currentWeek, {
      notes: notesValue.trim() || null,
      completed_at: new Date().toISOString(),
    });
    setNotesDraft(null);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <PanelBox accent="violet" className="lg:col-span-2">
        <SectionTitle
          title="🔄 Weekly Review"
          subtitle={`Week of ${formatShortDate(currentWeek)} · Fridays ~2:00 PM MT`}
          right={
            <span className="text-xs font-medium text-violet-300">
              {doneCount}/{allKeys.length} ({pct}%)
            </span>
          }
        />
        <div className="h-2 rounded-full bg-white/10 overflow-hidden mb-4">
          <div
            className="h-full bg-violet-400 transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid gap-4">
          {WEEKLY_REVIEW_PHASES.map((phase) => (
            <div
              key={phase.step}
              className="rounded-xl bg-white/[0.03] border border-white/5 p-3.5"
            >
              <h3 className="text-sm font-semibold text-sky-300 mb-2">
                {phase.step}. {phase.title}
              </h3>
              <ul className="grid gap-2">
                {phase.items.map((item) => (
                  <li
                    key={item.key}
                    className="flex items-start gap-2.5 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={!!checklist[item.key]}
                      onChange={() => toggleItem(item.key)}
                      className="mt-1 h-4 w-4 shrink-0 accent-violet-400 cursor-pointer"
                    />
                    <span
                      className={
                        checklist[item.key] ? 'line-through text-slate-500' : ''
                      }
                    >
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl bg-white/[0.03] border border-white/5 p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-sm font-semibold text-amber-300">
              ⭐ Top Priorities
            </h3>
            <span className="text-xs text-slate-400">
              {topPriorities.length} set
            </span>
          </div>
          {topPriorities.length === 0 ? (
            <p className="text-xs text-slate-400 mb-2.5">
              No top priorities added for this week yet.
            </p>
          ) : (
            <ol className="grid gap-1.5 mb-2.5">
              {topPriorities.map((item, idx) => (
                <li
                  key={`${idx}-${item}`}
                  className="flex items-center gap-2 rounded-lg bg-white/[0.03] border border-white/5 px-2.5 py-1.5 text-sm"
                >
                  <span className="text-xs font-semibold text-amber-300/80 w-4 shrink-0">
                    {idx + 1}.
                  </span>
                  {editingIdx === idx ? (
                    <input
                      type="text"
                      autoFocus
                      value={editPriorityText}
                      onChange={(e) => setEditPriorityText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveEditPriority(idx);
                        } else if (e.key === 'Escape') {
                          setEditingIdx(null);
                        }
                      }}
                      onBlur={() => saveEditPriority(idx)}
                      className="min-w-0 flex-1 bg-slate-900/90 border border-sky-400/40 rounded px-2 py-0.5 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                      aria-label={`Edit priority ${idx + 1}`}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => startEditPriority(idx)}
                      className="group min-w-0 flex-1 text-left cursor-pointer hover:text-sky-200"
                      title="Click to edit priority"
                    >
                      <span>{item}</span>
                      <span className="ml-1.5 text-[11px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        ✎
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removePriority(idx)}
                    className="shrink-0 rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-white/10 hover:text-rose-300 cursor-pointer"
                    title="Remove priority"
                    aria-label={`Remove priority ${idx + 1}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ol>
          )}
          <form onSubmit={addPriority} className="flex gap-2">
            <input
              className={INPUT}
              placeholder="Add a top priority…"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value)}
            />
            <button type="submit" className={`${BTN_SUBTLE} shrink-0`}>
              + Add
            </button>
          </form>
        </div>

        <div className="mt-4 grid gap-2">
          <label className="text-xs text-slate-400">Review Notes</label>
          <textarea
            rows={3}
            className={INPUT}
            placeholder="Reflections, wins, what didn't deserve effort…"
            value={notesValue}
            onChange={(e) => setNotesDraft(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={BTN_SUBTLE} onClick={saveNotes}>
              Save Notes
            </button>
            <button
              type="button"
              className={BTN_PRIMARY}
              onClick={completeReview}
            >
              {review?.completed_at
                ? '✓ Completed (Update)'
                : 'Complete Review'}
            </button>
            {review?.completed_at && (
              <span className="text-xs text-emerald-300">
                Completed {new Date(review.completed_at).toLocaleDateString()}
              </span>
            )}
          </div>
        </div>
      </PanelBox>

      <PanelBox accent="none" className="content-start">
        <SectionTitle
          title="📚 Past Reviews"
          subtitle={`${past.length} archived`}
        />
        {past.length === 0 ? (
          <p className="text-sm text-slate-400">
            Completed weekly reviews will appear here.
          </p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {past.map((r) => {
              const hasCurrentKeys = allKeys.some((k) => k in r.checklist);
              const total = hasCurrentKeys
                ? allKeys.length
                : Object.keys(r.checklist).length || allKeys.length;
              const count = hasCurrentKeys
                ? allKeys.filter((k) => r.checklist[k]).length
                : Object.values(r.checklist).filter(Boolean).length;
              return (
                <li
                  key={r.id}
                  className="rounded-lg bg-white/[0.03] border border-white/5 p-3"
                >
                  <div className="flex justify-between text-xs text-sky-300">
                    <span>
                      Week of {formatShortDate(r.week_of)}
                      {r.completed_at ? ' · ✓' : ''}
                    </span>
                    <span>
                      {count}/{total}
                    </span>
                  </div>
                  {r.top_priorities.length > 0 && (
                    <ol className="mt-1.5 grid gap-0.5 text-xs text-amber-200/90 list-decimal list-inside">
                      {r.top_priorities.map((p, idx) => (
                        <li key={`${r.id}-p-${idx}`}>{p}</li>
                      ))}
                    </ol>
                  )}
                  {r.notes && (
                    <p className="mt-1.5 text-xs text-slate-300 whitespace-pre-wrap">
                      {r.notes}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </PanelBox>
    </div>
  );
}

const SECTION_META: Record<
  PageSection,
  { title: string; subtitle: string; accent: 'blue' | 'teal' | 'violet' }
> = {
  reference: {
    title: '📚 Reference',
    subtitle: 'Durable notes — Finance, Referee (Lexi), and quick lookups',
    accent: 'blue',
  },
  areas_goals: {
    title: '🎯 Areas of Focus & Goals',
    subtitle: 'Horizons of focus and ongoing responsibilities',
    accent: 'teal',
  },
  structure: {
    title: '🧭 Structure & Index',
    subtitle: 'How the hybrid BuJo + GTD system runs',
    accent: 'violet',
  },
};

function EditablePageCard({
  page,
  onSave,
}: {
  page: JournalPage;
  onSave: (title: string, content: string) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(page.title);
  const [content, setContent] = useState(page.content);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await onSave(title.trim(), content);
    setEditing(false);
  }

  return (
    <PanelBox accent="none" className="min-w-0 [overflow-wrap:anywhere]">
      {editing ? (
        <form onSubmit={save} className="grid gap-2">
          <input
            className={INPUT}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            rows={12}
            className={INPUT}
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <div className="flex gap-2">
            <button type="submit" className={BTN_PRIMARY}>
              Save
            </button>
            <button
              type="button"
              className={BTN_SUBTLE}
              onClick={() => {
                setTitle(page.title);
                setContent(page.content);
                setEditing(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <SectionTitle
            title={`${page.icon ? `${page.icon} ` : ''}${page.title}`}
            right={
              <button
                type="button"
                className={BTN_SUBTLE}
                onClick={() => setEditing(true)}
              >
                Edit
              </button>
            }
          />
          {page.content ? (
            <JournalMarkdown content={page.content} />
          ) : (
            <div className="text-sm text-slate-200 leading-relaxed">
              Empty note.
            </div>
          )}
        </>
      )}
    </PanelBox>
  );
}

export function PagesSectionTab({
  section,
  state,
}: {
  section: PageSection;
  state: JournalState;
}) {
  const { data, actions } = state;
  const meta = SECTION_META[section];
  const pages = data.pages.filter((p) => p.section === section);
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('');
  const [content, setContent] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await actions.addPage({
      section,
      title: title.trim(),
      icon: icon.trim() || null,
      content,
    });
    setTitle('');
    setIcon('');
    setContent('');
    setShowAdd(false);
  }

  return (
    <div className="grid gap-4">
      <PanelBox accent={meta.accent}>
        <SectionTitle
          title={meta.title}
          subtitle={meta.subtitle}
          right={
            <button
              type="button"
              className={BTN_SUBTLE}
              onClick={() => setShowAdd((v) => !v)}
            >
              {showAdd ? 'Close' : '+ Add note'}
            </button>
          }
        />
        {showAdd && (
          <form onSubmit={submit} className="grid gap-2">
            <div className="flex gap-2">
              <input
                className="w-16 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-center text-white"
                placeholder="📝"
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                aria-label="Icon"
              />
              <input
                className={INPUT}
                placeholder="Card title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <textarea
              rows={4}
              className={INPUT}
              placeholder="Write note content…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div>
              <button type="submit" className={BTN_PRIMARY}>
                Create Card
              </button>
            </div>
          </form>
        )}
      </PanelBox>
      <div className="grid gap-4 md:grid-cols-2">
        {pages.map((p) => (
          <EditablePageCard
            key={p.id}
            page={p}
            onSave={(t, c) =>
              actions.updatePage(p.id, { title: t, content: c })
            }
          />
        ))}
      </div>
    </div>
  );
}
