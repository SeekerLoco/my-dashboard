// Persistent To-Do list: bucket / scope / @context filters, inline add form, one-click complete, bucket move and Fri→Mon defer.
'use client';

import { useState } from 'react';
import { getLocalDateString } from '@/lib/dates';
import {
  TASK_CONTEXTS,
  type JournalProject,
  type JournalTask,
  type TaskBucket,
  type TaskScope,
  formatShortDate,
  getNextWorkdayDeferDate,
} from '@/lib/journal';
import type { JournalActions } from '@/components/journal/useJournal';
import {
  BTN_PRIMARY,
  BTN_SUBTLE,
  FilterPill,
  INPUT,
  PanelBox,
  SELECT,
  SectionTitle,
} from '@/components/journal/ui';

const BUCKETS: { id: TaskBucket; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'up_next', label: 'Up Next' },
  { id: 'backlog', label: 'Backlog' },
];

export function TaskRow({
  task,
  project,
  actions,
}: {
  task: JournalTask;
  project?: JournalProject;
  actions: JournalActions;
}) {
  const [editingDue, setEditingDue] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [notesOpen, setNotesOpen] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [draftNotes, setDraftNotes] = useState('');
  const today = getLocalDateString();
  const overdue =
    task.status === 'open' && task.due_date && task.due_date < today;
  const done = task.status === 'done';

  function startEditTitle() {
    setDraftTitle(task.title);
    setEditingTitle(true);
  }

  const hasNotes = !!task.notes && task.notes.trim() !== '';

  function startEditNotes() {
    setDraftNotes(task.notes ?? '');
    setNotesOpen(true);
    setEditingNotes(true);
  }

  function toggleNotes() {
    if (notesOpen) {
      setNotesOpen(false);
      setEditingNotes(false);
    } else {
      setNotesOpen(true);
    }
  }

  function saveNotes() {
    const trimmed = draftNotes.trim();
    const next = trimmed === '' ? null : trimmed;
    if (next !== (task.notes ?? null)) {
      actions.updateTask(task.id, { notes: next });
    }
    setEditingNotes(false);
    if (next === null) setNotesOpen(false);
  }

  function cancelNotes() {
    setEditingNotes(false);
    if (!hasNotes) setNotesOpen(false);
  }

  function saveTitle() {
    const trimmed = draftTitle.trim();
    setEditingTitle(false);
    if (trimmed && trimmed !== task.title) {
      actions.updateTask(task.id, { title: trimmed });
    }
  }

  return (
    <li className="rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={done}
          onChange={() =>
            done ? actions.reopenTask(task) : actions.completeTask(task)
          }
          className="mt-1 h-4 w-4 shrink-0 accent-sky-400 cursor-pointer"
          aria-label={done ? 'Mark open' : 'Mark done'}
        />
        <div className="min-w-0 flex-1">
          {editingTitle ? (
            <div className="flex items-center gap-1.5">
              {task.scope === 'work' && <span>💼</span>}
              <input
                type="text"
                autoFocus
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    saveTitle();
                  } else if (e.key === 'Escape') {
                    setEditingTitle(false);
                    setDraftTitle(task.title);
                  }
                }}
                onBlur={saveTitle}
                className="min-w-0 flex-1 bg-slate-900/90 border border-sky-400/40 rounded px-2 py-0.5 text-sm text-slate-100 focus:outline-none focus:border-sky-400"
                aria-label="Edit task title"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={startEditTitle}
              className={`group text-left text-sm cursor-pointer hover:text-sky-200 ${done ? 'line-through text-slate-500' : ''}`}
              title="Click to edit task"
            >
              {task.scope === 'work' && <span className="mr-1">💼</span>}
              <span>{task.title}</span>
              <span className="ml-1.5 text-[11px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                ✎
              </span>
            </button>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
            {task.context && (
              <span className="rounded-full bg-sky-500/10 border border-sky-400/20 px-2 py-0.5 text-sky-300">
                {task.context}
              </span>
            )}
            {done ? (
              task.due_date && <span>Due {formatShortDate(task.due_date)}</span>
            ) : editingDue ? (
              <span className="inline-flex items-center gap-1">
                <input
                  type="date"
                  autoFocus
                  value={task.due_date ?? ''}
                  onChange={(e) => {
                    actions.updateTask(task.id, {
                      due_date: e.target.value || null,
                    });
                    setEditingDue(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' || e.key === 'Enter') {
                      setEditingDue(false);
                    }
                  }}
                  onBlur={() => setEditingDue(false)}
                  className="bg-slate-900/90 border border-sky-400/40 rounded px-1.5 py-0.5 text-[11px] text-slate-100"
                  aria-label="Edit due date"
                />
                {task.due_date && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      actions.updateTask(task.id, { due_date: null });
                      setEditingDue(false);
                    }}
                    className="rounded px-1 py-0.5 text-[11px] text-slate-400 hover:bg-white/10 hover:text-slate-100"
                    title="Clear due date"
                    aria-label="Clear due date"
                  >
                    ×
                  </button>
                )}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setEditingDue(true)}
                className={`cursor-pointer underline decoration-dotted underline-offset-2 hover:text-sky-300 ${
                  task.due_date
                    ? overdue
                      ? 'text-amber-300'
                      : ''
                    : 'text-slate-500 no-underline hover:underline'
                }`}
                title={task.due_date ? 'Change due date' : 'Set due date'}
              >
                {task.due_date
                  ? `Due ${formatShortDate(task.due_date)}`
                  : '+ Due date'}
              </button>
            )}
            {project && <span>· {project.name}</span>}
            {hasNotes && (
              <button
                type="button"
                onClick={toggleNotes}
                className={`-my-1.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-base transition cursor-pointer hover:bg-white/10 ${
                  notesOpen ? 'bg-sky-500/15' : ''
                }`}
                aria-expanded={notesOpen}
                aria-label={notesOpen ? 'Hide notes' : 'Show notes'}
                title={notesOpen ? 'Hide notes' : 'Show notes'}
              >
                <span aria-hidden="true">📝</span>
              </button>
            )}
            {editingTitle && !hasNotes && !notesOpen && (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={startEditNotes}
                className="-my-1 rounded-md px-2 py-1 text-[11px] text-slate-400 underline decoration-dotted underline-offset-2 hover:bg-white/10 hover:text-sky-200 cursor-pointer"
                title="Add notes to this task"
              >
                + Note
              </button>
            )}
          </div>
        </div>
        {!done && (
          <div className="flex shrink-0 flex-wrap justify-end gap-1">
            <select
              value={task.bucket}
              onChange={(e) =>
                actions.updateTask(task.id, {
                  bucket: e.target.value as TaskBucket,
                })
              }
              className="bg-white/5 border border-white/10 rounded-md px-1.5 py-1 text-[11px]"
              aria-label="Move bucket"
            >
              {BUCKETS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
            {task.scope === 'work' && (
              <button
                type="button"
                className={BTN_SUBTLE}
                title="Move to Up Next and set due date to next workday (Fri → Mon)"
                onClick={() => actions.deferTask(task)}
              >
                Defer → {getNextWorkdayDeferDate().label}
              </button>
            )}
          </div>
        )}
      </div>
      {notesOpen && (
        <div className="mt-2 ml-7 rounded-md border border-white/10 bg-slate-950/40 px-2.5 py-2">
          {editingNotes ? (
            <>
              <textarea
                autoFocus
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                rows={Math.min(
                  14,
                  Math.max(4, draftNotes.split('\n').length + 1),
                )}
                placeholder="Add notes…"
                className="w-full resize-y rounded border border-sky-400/40 bg-slate-900/90 px-2 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-400 focus:outline-none"
                aria-label="Task notes"
              />
              <div className="mt-1.5 flex gap-1.5">
                <button
                  type="button"
                  onClick={saveNotes}
                  className={BTN_PRIMARY}
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={cancelNotes}
                  className={BTN_SUBTLE}
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="whitespace-pre-wrap break-words text-sm text-slate-200">
                {task.notes}
              </p>
              <div className="mt-1.5 flex gap-1.5">
                <button
                  type="button"
                  onClick={startEditNotes}
                  className={BTN_SUBTLE}
                >
                  Edit notes
                </button>
                <button
                  type="button"
                  onClick={() => setNotesOpen(false)}
                  className={BTN_SUBTLE}
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </li>
  );
}

export function AddTaskForm({
  projects,
  actions,
  defaultScope = 'personal',
  defaultBucket = 'today',
}: {
  projects: JournalProject[];
  actions: JournalActions;
  defaultScope?: TaskScope;
  defaultBucket?: TaskBucket;
}) {
  const [title, setTitle] = useState('');
  const [bucket, setBucket] = useState<TaskBucket>(defaultBucket);
  const [scope, setScope] = useState<TaskScope>(defaultScope);
  const [context, setContext] = useState('');
  const [due, setDue] = useState('');
  const [projectId, setProjectId] = useState('');
  const availableProjects = projects.filter(
    (p) => p.status !== 'completed' && p.status !== 'archived',
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await actions.addTask({
      title: title.trim(),
      bucket,
      scope,
      context: context || null,
      due_date: due || null,
      project_id: projectId || null,
    });
    setTitle('');
    setDue('');
  }

  return (
    <form onSubmit={submit} className="grid gap-2 sm:grid-cols-6">
      <input
        className={`${INPUT} sm:col-span-6`}
        placeholder="Add a task…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <select
        className={SELECT}
        value={bucket}
        onChange={(e) => setBucket(e.target.value as TaskBucket)}
      >
        {BUCKETS.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>
      <select
        className={SELECT}
        value={scope}
        onChange={(e) => setScope(e.target.value as TaskScope)}
      >
        <option value="personal">Personal</option>
        <option value="work">💼 Work</option>
      </select>
      <select
        className={SELECT}
        value={context}
        onChange={(e) => setContext(e.target.value)}
      >
        <option value="">No context</option>
        {TASK_CONTEXTS.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input
        type="date"
        className={SELECT}
        value={due}
        onChange={(e) => setDue(e.target.value)}
        aria-label="Due date"
      />
      <select
        className={SELECT}
        value={projectId}
        onChange={(e) => setProjectId(e.target.value)}
      >
        <option value="">No project</option>
        {availableProjects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
      <button type="submit" className={BTN_PRIMARY}>
        + Add
      </button>
    </form>
  );
}

type TodoView = TaskBucket | 'completed';

export default function TodoList({
  tasks,
  projects,
  actions,
}: {
  tasks: JournalTask[];
  projects: JournalProject[];
  actions: JournalActions;
}) {
  const [bucket, setBucket] = useState<TodoView>('today');
  const [scope, setScope] = useState<'all' | TaskScope>('all');
  const [context, setContext] = useState('all');
  const [showAdd, setShowAdd] = useState(false);

  const open = tasks.filter((t) => t.status === 'open');
  const completed = tasks.filter((t) => t.status === 'done');
  const counts = Object.fromEntries(
    BUCKETS.map((b) => [b.id, open.filter((t) => t.bucket === b.id).length]),
  ) as Record<TaskBucket, number>;

  const visible = (
    bucket === 'completed' ? completed : open.filter((t) => t.bucket === bucket)
  )
    .filter((t) => scope === 'all' || t.scope === scope)
    .filter((t) => context === 'all' || t.context === context)
    .sort((a, b) =>
      bucket === 'completed'
        ? (b.completed_at ?? '').localeCompare(a.completed_at ?? '')
        : (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'),
    );

  const projectById = new Map(projects.map((p) => [p.id, p]));

  return (
    <PanelBox accent="blue">
      <SectionTitle
        title="✅ To-Do List"
        subtitle="Persistent list — no daily ➡️ migration"
        right={
          <button
            type="button"
            className={BTN_SUBTLE}
            onClick={() => setShowAdd((v) => !v)}
          >
            {showAdd ? 'Close' : '+ New task'}
          </button>
        }
      />
      <div className="flex flex-wrap gap-1.5 mb-2">
        {BUCKETS.map((b) => (
          <FilterPill
            key={b.id}
            active={bucket === b.id}
            onClick={() => setBucket(b.id)}
          >
            {b.label} ({counts[b.id]})
          </FilterPill>
        ))}
        <FilterPill
          active={bucket === 'completed'}
          onClick={() => setBucket('completed')}
        >
          Completed ({completed.length})
        </FilterPill>
        <span className="mx-1 w-px bg-white/10" />
        <FilterPill active={scope === 'all'} onClick={() => setScope('all')}>
          All
        </FilterPill>
        <FilterPill
          active={scope === 'personal'}
          onClick={() => setScope('personal')}
        >
          Personal
        </FilterPill>
        <FilterPill active={scope === 'work'} onClick={() => setScope('work')}>
          💼 Work
        </FilterPill>
      </div>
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
      {showAdd && (
        <div className="mb-3">
          <AddTaskForm
            projects={projects}
            actions={actions}
            defaultBucket={bucket === 'completed' ? 'today' : bucket}
          />
        </div>
      )}
      {visible.length === 0 ? (
        <p className="text-sm text-slate-400">Nothing here. Nice.</p>
      ) : (
        <ul className="grid gap-2">
          {visible.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              project={t.project_id ? projectById.get(t.project_id) : undefined}
              actions={actions}
            />
          ))}
        </ul>
      )}
    </PanelBox>
  );
}
