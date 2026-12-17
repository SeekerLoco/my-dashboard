// Client state + actions for the Journal page. Live CRUD against Supabase when the journal_* tables exist;
// otherwise every action updates an in-memory preview dataset so the layout can be clicked through.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { getLocalDateString } from '@/lib/dates';
import {
  type JournalDataset,
  type JournalEntry,
  type JournalPage,
  type JournalProject,
  type JournalProjectLog,
  type JournalTable,
  type JournalTask,
  type JournalWaitingFor,
  type JournalWeeklyReview,
  createPreviewDataset,
  getNextWorkdayDeferDate,
  insertJournalRow,
  loadJournalData,
  updateJournalRow,
  upsertWeeklyReviewRow,
} from '@/lib/journal';

type Row = { id: string };

function previewId() {
  return `preview-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const KEY_BY_TABLE: Record<JournalTable, keyof JournalDataset> = {
  journal_projects: 'projects',
  journal_project_logs: 'projectLogs',
  journal_tasks: 'tasks',
  journal_entries: 'entries',
  journal_waiting_for: 'waitingFor',
  journal_weekly_reviews: 'weeklyReviews',
  journal_pages: 'pages',
};

export type NewTask = Pick<JournalTask, 'title' | 'bucket' | 'scope'> &
  Partial<Pick<JournalTask, 'context' | 'due_date' | 'project_id' | 'notes'>>;
export type NewEntry = Pick<JournalEntry, 'kind' | 'content'> &
  Partial<Pick<JournalEntry, 'entry_date' | 'target_month' | 'bullet_type'>>;
export type NewWaiting = Pick<JournalWaitingFor, 'item'> &
  Partial<
    Pick<
      JournalWaitingFor,
      'who' | 'date_asked' | 'follow_up_on' | 'project_area' | 'notes'
    >
  >;
export type NewProject = Pick<JournalProject, 'name' | 'area' | 'status'> &
  Partial<Pick<JournalProject, 'desired_outcome' | 'key_info' | 'next_action'>>;
export type NewProjectLog = Pick<
  JournalProjectLog,
  'project_id' | 'entry_type'
> &
  Partial<
    Pick<
      JournalProjectLog,
      'log_date' | 'note' | 'amount_sent' | 'amount_remaining'
    >
  >;
export type NewPage = Pick<JournalPage, 'section' | 'title' | 'content'> &
  Partial<Pick<JournalPage, 'icon'>>;

export function useJournal() {
  const [data, setData] = useState<JournalDataset>(() =>
    createPreviewDataset(),
  );
  const [isPreview, setIsPreview] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadJournalData()
      .then((res) => {
        if (cancelled) return;
        setData(res.data);
        setIsPreview(res.isPreview || !!res.error);
        setError(res.error);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setIsPreview(true);
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const replaceRow = useCallback(
    <T extends Row>(table: JournalTable, row: T) => {
      const key = KEY_BY_TABLE[table];
      setData((prev) => {
        const list = prev[key] as unknown as T[];
        const exists = list.some((r) => r.id === row.id);
        const next = exists
          ? list.map((r) => (r.id === row.id ? row : r))
          : [row, ...list];
        return { ...prev, [key]: next };
      });
    },
    [],
  );

  const insertRow = useCallback(
    async <T extends Row>(
      table: JournalTable,
      row: Record<string, unknown>,
    ): Promise<T | null> => {
      try {
        let saved: T;
        if (isPreview) {
          const now = new Date().toISOString();
          saved = {
            created_at: now,
            updated_at: now,
            ...row,
            id: previewId(),
          } as unknown as T;
        } else {
          saved = await insertJournalRow<T>(table, row);
        }
        replaceRow(table, saved);
        return saved;
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        return null;
      }
    },
    [isPreview, replaceRow],
  );

  const updateRow = useCallback(
    async <T extends Row>(
      table: JournalTable,
      id: string,
      patch: Record<string, unknown>,
    ): Promise<T | null> => {
      const key = KEY_BY_TABLE[table];
      const withStamp =
        table === 'journal_project_logs'
          ? patch
          : { ...patch, updated_at: new Date().toISOString() };
      try {
        let saved: T;
        if (isPreview) {
          const current = (data[key] as unknown as T[]).find(
            (r) => r.id === id,
          );
          if (!current) return null;
          saved = { ...current, ...withStamp } as T;
        } else {
          saved = await updateJournalRow<T>(table, id, withStamp);
        }
        replaceRow(table, saved);
        return saved;
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        return null;
      }
    },
    [data, isPreview, replaceRow],
  );

  // ---------- Tasks ----------
  const addTask = (t: NewTask) =>
    insertRow<JournalTask>('journal_tasks', {
      status: 'open',
      sort_order: 0,
      context: null,
      due_date: null,
      project_id: null,
      notes: null,
      completed_at: null,
      ...t,
    });

  const updateTask = (id: string, patch: Partial<JournalTask>) =>
    updateRow<JournalTask>('journal_tasks', id, patch);

  // Marks done and auto-logs a 'done' bullet in today's Daily Log
  const completeTask = async (task: JournalTask) => {
    const saved = await updateTask(task.id, {
      status: 'done',
      completed_at: new Date().toISOString(),
    });
    if (saved) {
      await insertRow<JournalEntry>('journal_entries', {
        entry_date: getLocalDateString(),
        kind: 'daily_log',
        bullet_type: 'done',
        content: task.title,
        target_month: null,
        promoted_to: null,
        archived: false,
      });
    }
  };

  const reopenTask = (task: JournalTask) =>
    updateTask(task.id, { status: 'open', completed_at: null });

  // Work tasks deferred on Fri/Sat/Sun land on Monday; otherwise next day
  const deferTask = (task: JournalTask) => {
    const target = getNextWorkdayDeferDate();
    return updateTask(task.id, {
      due_date: target.date,
      bucket: 'up_next',
    });
  };

  // ---------- Entries ----------
  const addEntry = (e: NewEntry) =>
    insertRow<JournalEntry>('journal_entries', {
      entry_date: getLocalDateString(),
      bullet_type: 'note',
      target_month: null,
      promoted_to: null,
      archived: false,
      ...e,
    });

  const updateEntry = (id: string, patch: Partial<JournalEntry>) =>
    updateRow<JournalEntry>('journal_entries', id, patch);

  // Rapid note / someday promotion: creates the target row, then marks the source promoted + archived
  const promoteEntry = async (
    entry: JournalEntry,
    target: 'todo' | 'waiting' | 'someday',
  ) => {
    let ok = false;
    if (target === 'todo') {
      ok = !!(await addTask({
        title: entry.content,
        bucket: 'up_next',
        scope: 'personal',
      }));
    } else if (target === 'waiting') {
      ok = !!(await addWaiting({
        item: entry.content,
        date_asked: getLocalDateString(),
      }));
    } else {
      ok = !!(await addEntry({
        kind: 'someday',
        content: entry.content,
      }));
    }
    if (ok) {
      await updateEntry(entry.id, { promoted_to: target, archived: true });
    }
  };

  // ---------- Waiting For ----------
  const addWaiting = (w: NewWaiting) =>
    insertRow<JournalWaitingFor>('journal_waiting_for', {
      status: 'open',
      closed_at: null,
      who: null,
      date_asked: getLocalDateString(),
      follow_up_on: null,
      project_area: null,
      notes: null,
      ...w,
    });

  const setWaitingStatus = (w: JournalWaitingFor, status: 'open' | 'closed') =>
    updateRow<JournalWaitingFor>('journal_waiting_for', w.id, {
      status,
      closed_at: status === 'closed' ? new Date().toISOString() : null,
    });

  // ---------- Projects ----------
  const addProject = (p: NewProject) =>
    insertRow<JournalProject>('journal_projects', {
      sort_order: data.projects.length + 1,
      desired_outcome: null,
      key_info: null,
      next_action: null,
      ...p,
    });

  const updateProject = (id: string, patch: Partial<JournalProject>) =>
    updateRow<JournalProject>('journal_projects', id, patch);

  const addProjectLog = (l: NewProjectLog) =>
    insertRow<JournalProjectLog>('journal_project_logs', {
      log_date: getLocalDateString(),
      note: null,
      amount_sent: null,
      amount_remaining: null,
      ...l,
    });

  // ---------- Weekly Review ----------
  const saveWeeklyReview = async (
    weekOf: string,
    patch: Partial<
      Pick<
        JournalWeeklyReview,
        'checklist' | 'notes' | 'top_priorities' | 'completed_at'
      >
    >,
  ) => {
    const existing = data.weeklyReviews.find((r) => r.week_of === weekOf);
    const now = new Date().toISOString();
    const merged = {
      week_of: weekOf,
      checklist: existing?.checklist ?? {},
      notes: existing?.notes ?? null,
      top_priorities: existing?.top_priorities ?? [],
      completed_at: existing?.completed_at ?? null,
      ...patch,
    };
    try {
      let saved: JournalWeeklyReview;
      if (isPreview) {
        saved = {
          id: existing?.id ?? previewId(),
          created_at: existing?.created_at ?? now,
          updated_at: now,
          ...merged,
        };
      } else {
        saved = await upsertWeeklyReviewRow({ ...merged, updated_at: now });
      }
      setData((prev) => {
        const others = prev.weeklyReviews.filter(
          (r) => r.week_of !== saved.week_of,
        );
        return {
          ...prev,
          weeklyReviews: [saved, ...others].sort((a, b) =>
            b.week_of.localeCompare(a.week_of),
          ),
        };
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  // ---------- Pages (Reference / Areas & Goals / Structure) ----------
  const addPage = (p: NewPage) =>
    insertRow<JournalPage>('journal_pages', {
      slug: `${p.section}-${p.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`,
      sort_order: data.pages.filter((x) => x.section === p.section).length + 1,
      icon: null,
      ...p,
    });

  const updatePage = (id: string, patch: Partial<JournalPage>) =>
    updateRow<JournalPage>('journal_pages', id, patch);

  return {
    data,
    isPreview,
    loading,
    error,
    clearError: () => setError(null),
    actions: {
      addTask,
      updateTask,
      completeTask,
      reopenTask,
      deferTask,
      addEntry,
      updateEntry,
      promoteEntry,
      addWaiting,
      setWaitingStatus,
      addProject,
      updateProject,
      addProjectLog,
      saveWeeklyReview,
      addPage,
      updatePage,
    },
  };
}

export type JournalState = ReturnType<typeof useJournal>;
export type JournalActions = JournalState['actions'];
