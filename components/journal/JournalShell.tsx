// Main client shell for /journal: header, preview banner (when Supabase tables don't exist yet), scrollable 11-tab bar, and active view.
'use client';

import { useState } from 'react';
import PageHeader from '@/components/PageHeader';
import { JOURNAL_TABS, type JournalTabId } from '@/lib/journal';
import { useJournal } from '@/components/journal/useJournal';
import TodayTab from '@/components/journal/TodayTab';
import {
  DailyLogsTab,
  FutureSomedayTab,
  MonthlyLogTab,
} from '@/components/journal/LogsTabs';
import { WaitingForTab, WorkTab } from '@/components/journal/WorkWaitingTabs';
import ProjectsTab from '@/components/journal/ProjectsTab';
import {
  PagesSectionTab,
  WeeklyReviewTab,
} from '@/components/journal/ReviewPagesTabs';

export default function JournalShell() {
  const state = useJournal();
  const [tab, setTab] = useState<JournalTabId>('today');

  const todayCount = state.data.tasks.filter(
    (t) => t.status === 'open' && t.bucket === 'today',
  ).length;
  const workCount = state.data.tasks.filter(
    (t) => t.status === 'open' && t.scope === 'work',
  ).length;
  const waitingCount = state.data.waitingFor.filter(
    (w) => w.status === 'open',
  ).length;
  const activeProjects = state.data.projects.filter(
    (p) => p.status !== 'completed' && p.status !== 'archived',
  ).length;

  const badge: Partial<Record<JournalTabId, number>> = {
    today: todayCount,
    work: workCount,
    waiting_for: waitingCount,
    projects: activeProjects,
  };

  return (
    <main className="min-h-screen text-white p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <PageHeader title="Journal" icon="📓" accent="blue" />

        {state.isPreview && !state.loading && !state.error && (
          <div className="mb-4 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Journal tables aren&apos;t created in Supabase yet — showing preview
            layout until you approve the SQL migration.
          </div>
        )}

        {state.error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
            <span>{state.error}</span>
            <button
              type="button"
              onClick={state.clearError}
              className="text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <nav
          aria-label="Journal sections"
          className="panel mb-5 flex gap-1.5 overflow-x-auto p-2"
        >
          {JOURNAL_TABS.map((t) => {
            const active = tab === t.id;
            const count = badge[t.id];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'text-slate-300 hover:bg-white/5 border border-transparent'
                }`}
              >
                {t.label}
                {typeof count === 'number' && count > 0 && (
                  <span className="ml-1.5 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px]">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {state.loading && (
          <div className="panel p-5 text-sm text-slate-400">
            Loading Journal…
          </div>
        )}
        {!state.loading && tab === 'today' && <TodayTab state={state} />}
        {!state.loading && tab === 'daily_logs' && (
          <DailyLogsTab state={state} />
        )}
        {!state.loading && tab === 'monthly_log' && (
          <MonthlyLogTab state={state} />
        )}
        {!state.loading && tab === 'future_someday' && (
          <FutureSomedayTab state={state} />
        )}
        {!state.loading && tab === 'work' && <WorkTab state={state} />}
        {!state.loading && tab === 'waiting_for' && (
          <WaitingForTab state={state} />
        )}
        {!state.loading && tab === 'projects' && <ProjectsTab state={state} />}
        {!state.loading && tab === 'weekly_review' && (
          <WeeklyReviewTab state={state} />
        )}
        {!state.loading && tab === 'structure' && (
          <PagesSectionTab section="structure" state={state} />
        )}
        {!state.loading && tab === 'reference' && (
          <PagesSectionTab section="reference" state={state} />
        )}
      </div>
    </main>
  );
}
