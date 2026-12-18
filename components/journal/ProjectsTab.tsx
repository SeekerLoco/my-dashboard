// Projects tab: summary table (Project | Status | Next Action) + expanded detail panel with Next Actions, Logs/Ledger, and Waiting For.
'use client';

import { useMemo, useState } from 'react';
import { getLocalDateString } from '@/lib/dates';
import {
  PROJECT_STATUSES,
  type JournalProject,
  type ProjectArea,
  type ProjectStatus,
  formatShortDate,
} from '@/lib/journal';
import type { JournalState } from '@/components/journal/useJournal';
import { TaskRow } from '@/components/journal/TodoList';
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

function fmtMoney(v: number | null) {
  if (v === null || Number.isNaN(v)) return '—';
  return `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const STATUS_ORDER: Record<ProjectStatus, number> = Object.fromEntries(
  PROJECT_STATUSES.map((s, idx) => [s.value, idx]),
) as Record<ProjectStatus, number>;

export default function ProjectsTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>(
    'all',
  );
  const [showAdd, setShowAdd] = useState(false);

  const sortedProjects = useMemo(
    () =>
      [...data.projects].sort((a, b) => {
        const diff =
          (STATUS_ORDER[a.status] ?? 99) - (STATUS_ORDER[b.status] ?? 99);
        if (diff !== 0) return diff;
        if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
        return a.name.localeCompare(b.name);
      }),
    [data.projects],
  );

  const statusCounts = useMemo(() => {
    const counts: Partial<Record<ProjectStatus, number>> = {};
    for (const p of sortedProjects) {
      counts[p.status] = (counts[p.status] ?? 0) + 1;
    }
    return counts;
  }, [sortedProjects]);

  const visibleProjects = useMemo(
    () =>
      statusFilter === 'all'
        ? sortedProjects
        : sortedProjects.filter((p) => p.status === statusFilter),
    [sortedProjects, statusFilter],
  );

  const [selectedId, setSelectedId] = useState<string>(
    sortedProjects[0]?.id ?? '',
  );

  // Add project form
  const [newName, setNewName] = useState('');
  const [newArea, setNewArea] = useState<ProjectArea>('personal');
  const [newStatus, setNewStatus] = useState<ProjectStatus>('active');
  const [newOutcome, setNewOutcome] = useState('');
  const [newNext, setNewNext] = useState('');

  // Add log / ledger form
  const [logType, setLogType] = useState<'note' | 'ledger'>('note');
  const [logDate, setLogDate] = useState(getLocalDateString());
  const [logNote, setLogNote] = useState('');
  const [sent, setSent] = useState('');
  const [remaining, setRemaining] = useState('');

  // Edit detail draft
  const selected: JournalProject | undefined =
    visibleProjects.find((p) => p.id === selectedId) ?? visibleProjects[0];
  const [editing, setEditing] = useState(false);
  const [editStatus, setEditStatus] = useState<ProjectStatus>('active');
  const [editOutcome, setEditOutcome] = useState('');
  const [editKeyInfo, setEditKeyInfo] = useState('');
  const [editNext, setEditNext] = useState('');

  function startEdit(p: JournalProject) {
    setEditStatus(p.status);
    setEditOutcome(p.desired_outcome ?? '');
    setEditKeyInfo(p.key_info ?? '');
    setEditNext(p.next_action ?? '');
    setEditing(true);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    await actions.updateProject(selected.id, {
      status: editStatus,
      desired_outcome: editOutcome.trim() || null,
      key_info: editKeyInfo.trim() || null,
      next_action: editNext.trim() || null,
    });
    setEditing(false);
  }

  async function submitProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const saved = await actions.addProject({
      name: newName.trim(),
      area: newArea,
      status: newStatus,
      desired_outcome: newOutcome.trim() || null,
      next_action: newNext.trim() || null,
    });
    if (saved) {
      if (statusFilter !== 'all' && statusFilter !== saved.status) {
        setStatusFilter('all');
      }
      setSelectedId(saved.id);
    }
    setNewName('');
    setNewOutcome('');
    setNewNext('');
    setShowAdd(false);
  }

  async function submitLog(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (logType === 'note' && !logNote.trim()) return;
    await actions.addProjectLog({
      project_id: selected.id,
      entry_type: logType,
      log_date: logDate,
      note: logNote.trim() || null,
      amount_sent: logType === 'ledger' && sent !== '' ? Number(sent) : null,
      amount_remaining:
        logType === 'ledger' && remaining !== '' ? Number(remaining) : null,
    });
    setLogNote('');
    setSent('');
    setRemaining('');
  }

  const projectTasks = selected
    ? data.tasks.filter(
        (t) => t.project_id === selected.id && t.status === 'open',
      )
    : [];
  const projectLogs = selected
    ? data.projectLogs.filter((l) => l.project_id === selected.id)
    : [];
  const ledgerRows = projectLogs.filter((l) => l.entry_type === 'ledger');
  const noteRows = projectLogs.filter((l) => l.entry_type === 'note');
  const relatedWaiting = selected
    ? data.waitingFor.filter(
        (w) =>
          w.status === 'open' &&
          w.project_area &&
          selected.name
            .toLowerCase()
            .includes(w.project_area.replace(/💼/g, '').trim().toLowerCase()),
      )
    : [];

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <PanelBox accent="blue" className="lg:col-span-2 content-start">
        <SectionTitle
          title="📁 Projects"
          subtitle="Click a project to inspect or edit"
          right={
            <button
              type="button"
              className={BTN_SUBTLE}
              onClick={() => setShowAdd((v) => !v)}
            >
              {showAdd ? 'Close' : '+ New'}
            </button>
          }
        />
        {showAdd && (
          <form onSubmit={submitProject} className="grid gap-2 mb-4">
            <input
              className={INPUT}
              placeholder="Project name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                className={SELECT}
                value={newArea}
                onChange={(e) => setNewArea(e.target.value as ProjectArea)}
              >
                <option value="personal">Personal</option>
                <option value="work">💼 Work</option>
              </select>
              <select
                className={SELECT}
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as ProjectStatus)}
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <input
              className={INPUT}
              placeholder="Desired outcome"
              value={newOutcome}
              onChange={(e) => setNewOutcome(e.target.value)}
            />
            <input
              className={INPUT}
              placeholder="Next action"
              value={newNext}
              onChange={(e) => setNewNext(e.target.value)}
            />
            <button type="submit" className={BTN_PRIMARY}>
              Create Project
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-1.5 mb-3">
          <FilterPill
            active={statusFilter === 'all'}
            onClick={() => setStatusFilter('all')}
          >
            All ({sortedProjects.length})
          </FilterPill>
          {PROJECT_STATUSES.filter(
            (s) => (statusCounts[s.value] ?? 0) > 0 || statusFilter === s.value,
          ).map((s) => (
            <FilterPill
              key={s.value}
              active={statusFilter === s.value}
              onClick={() => setStatusFilter(s.value)}
            >
              {s.label} ({statusCounts[s.value] ?? 0})
            </FilterPill>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs text-slate-400">
                <th className="py-2 pr-2 font-medium">Project</th>
                <th className="py-2 pr-2 font-medium">Status</th>
                <th className="py-2 font-medium">Next Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {visibleProjects.map((p) => {
                const active = selected?.id === p.id;
                return (
                  <tr
                    key={p.id}
                    onClick={() => {
                      setSelectedId(p.id);
                      setEditing(false);
                    }}
                    className={`cursor-pointer transition ${
                      active ? 'bg-sky-500/15' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-2.5 pr-2 font-medium">{p.name}</td>
                    <td className="py-2.5 pr-2">
                      <ProjectStatusBadge status={p.status} />
                    </td>
                    <td className="py-2.5 text-xs text-slate-300">
                      {p.next_action || '—'}
                    </td>
                  </tr>
                );
              })}
              {visibleProjects.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="py-4 text-center text-xs text-slate-400"
                  >
                    No projects with this status.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </PanelBox>

      <PanelBox accent="emerald" className="lg:col-span-3 content-start">
        {!selected ? (
          <p className="text-sm text-slate-400">
            Select a project to view details.
          </p>
        ) : (
          <div className="grid gap-4">
            <SectionTitle
              title={selected.name}
              subtitle={
                selected.area === 'work'
                  ? '💼 Work project'
                  : 'Personal project'
              }
              right={
                <div className="flex items-center gap-2">
                  <ProjectStatusBadge status={selected.status} />
                  <button
                    type="button"
                    className={BTN_SUBTLE}
                    onClick={() =>
                      editing ? setEditing(false) : startEdit(selected)
                    }
                  >
                    {editing ? 'Cancel' : 'Edit'}
                  </button>
                </div>
              }
            />

            {editing ? (
              <form onSubmit={saveEdit} className="grid gap-2">
                <select
                  className={SELECT}
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as ProjectStatus)
                  }
                >
                  {PROJECT_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  className={INPUT}
                  placeholder="Desired Outcome"
                  value={editOutcome}
                  onChange={(e) => setEditOutcome(e.target.value)}
                />
                <textarea
                  rows={2}
                  className={INPUT}
                  placeholder="Key Info"
                  value={editKeyInfo}
                  onChange={(e) => setEditKeyInfo(e.target.value)}
                />
                <input
                  className={INPUT}
                  placeholder="Next Action"
                  value={editNext}
                  onChange={(e) => setEditNext(e.target.value)}
                />
                <button type="submit" className={BTN_PRIMARY}>
                  Save Changes
                </button>
              </form>
            ) : (
              <div className="grid gap-2 text-sm">
                <div className="rounded-lg bg-white/[0.03] border border-white/5 p-3">
                  <div className="text-xs text-slate-400">Desired Outcome</div>
                  <div className="mt-0.5">
                    {selected.desired_outcome || '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-white/[0.03] border border-white/5 p-3">
                  <div className="text-xs text-slate-400">Key Info</div>
                  <div className="mt-0.5 text-slate-200">
                    {selected.key_info || '—'}
                  </div>
                </div>
              </div>
            )}

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-sky-300 mb-2">
                Next Actions ({projectTasks.length})
              </h3>
              {projectTasks.length === 0 ? (
                <p className="text-xs text-slate-400">
                  {selected.next_action
                    ? `Summary next action: ${selected.next_action}`
                    : 'No linked open tasks.'}
                </p>
              ) : (
                <ul className="grid gap-2">
                  {projectTasks.map((t) => (
                    <TaskRow key={t.id} task={t} actions={actions} />
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-emerald-300 mb-2">
                Logs / Ledger
              </h3>
              {ledgerRows.length > 0 && (
                <div className="overflow-x-auto mb-3">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400">
                        <th className="py-1.5 pr-3">Date</th>
                        <th className="py-1.5 pr-3">Sent</th>
                        <th className="py-1.5 pr-3">Remaining</th>
                        <th className="py-1.5">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {ledgerRows.map((l) => (
                        <tr key={l.id}>
                          <td className="py-1.5 pr-3 text-slate-300">
                            {formatShortDate(l.log_date)}
                          </td>
                          <td className="py-1.5 pr-3 text-emerald-300">
                            {fmtMoney(l.amount_sent)}
                          </td>
                          <td className="py-1.5 pr-3 font-medium">
                            {fmtMoney(l.amount_remaining)}
                          </td>
                          <td className="py-1.5 text-slate-400">
                            {l.note || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {noteRows.length > 0 && (
                <ul className="grid gap-1.5 text-xs mb-3">
                  {noteRows.map((l) => (
                    <li key={l.id} className="flex gap-2">
                      <span className="shrink-0 text-slate-400">
                        {formatShortDate(l.log_date)}
                      </span>
                      <span>{l.note}</span>
                    </li>
                  ))}
                </ul>
              )}
              <form onSubmit={submitLog} className="grid gap-2 sm:grid-cols-6">
                <select
                  className={SELECT}
                  value={logType}
                  onChange={(e) =>
                    setLogType(e.target.value as 'note' | 'ledger')
                  }
                >
                  <option value="note">Log note</option>
                  <option value="ledger">Ledger row</option>
                </select>
                <input
                  type="date"
                  className={SELECT}
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  aria-label="Entry date"
                />
                {logType === 'ledger' && (
                  <>
                    <input
                      type="number"
                      step="0.01"
                      className={INPUT}
                      placeholder="Sent $"
                      value={sent}
                      onChange={(e) => setSent(e.target.value)}
                    />
                    <input
                      type="number"
                      step="0.01"
                      className={INPUT}
                      placeholder="Remaining $"
                      value={remaining}
                      onChange={(e) => setRemaining(e.target.value)}
                    />
                  </>
                )}
                <input
                  className={`${INPUT} ${logType === 'ledger' ? 'sm:col-span-2' : 'sm:col-span-3'}`}
                  placeholder="Note…"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                />
                <button type="submit" className={BTN_PRIMARY}>
                  + Log
                </button>
              </form>
            </div>

            {relatedWaiting.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-300 mb-1.5">
                  Waiting For
                </h3>
                <ul className="grid gap-1 text-xs text-slate-300">
                  {relatedWaiting.map((w) => (
                    <li key={w.id}>
                      ⏳ {w.item} {w.who ? `(${w.who})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </PanelBox>
    </div>
  );
}
