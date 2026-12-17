// Full calendar-month view of Daily Logs (/journal/month/YYYY-MM): 7-column Sun–Sat grid on desktop, day-by-day list on mobile.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ACCENTS } from '@/components/Card';
import { getLocalDateString } from '@/lib/dates';
import {
  type JournalEntry,
  createPreviewDataset,
  formatMonthLabel,
  loadJournalData,
} from '@/lib/journal';
import { BULLET_ICON } from '@/components/journal/RapidLog';
import { BTN_SUBTLE, PanelBox } from '@/components/journal/ui';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isValidMonth(m: string) {
  if (!/^\d{4}-\d{2}$/.test(m)) return false;
  const mm = Number(m.slice(5, 7));
  return mm >= 1 && mm <= 12;
}

function shiftMonth(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function fullMonthLabel(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

function EntryList({ entries }: { entries: JournalEntry[] }) {
  return (
    <ul className="grid gap-1 text-xs">
      {entries.map((e) => (
        <li key={e.id} className="flex gap-1.5 leading-snug">
          <span className="w-2.5 shrink-0 text-slate-400">
            {BULLET_ICON[e.bullet_type]}
          </span>
          <span
            className={
              e.bullet_type === 'done'
                ? 'text-slate-300'
                : e.bullet_type === 'event'
                  ? 'text-emerald-200'
                  : ''
            }
          >
            {e.content}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function MonthDailyLogsView({
  monthParam,
}: {
  monthParam: string;
}) {
  const today = getLocalDateString();
  const month = isValidMonth(monthParam) ? monthParam : today.slice(0, 7);
  const [entries, setEntries] = useState<JournalEntry[]>(
    () => createPreviewDataset().entries,
  );
  const [isPreview, setIsPreview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadJournalData()
      .then((res) => {
        if (cancelled) return;
        setEntries(res.data.entries);
        setIsPreview(res.isPreview);
        setError(res.error);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [year, mon] = month.split('-').map(Number);
  const daysCount = new Date(year, mon, 0).getDate();
  const firstDow = new Date(year, mon - 1, 1).getDay();
  const days = Array.from(
    { length: daysCount },
    (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`,
  );
  const logs = entries.filter(
    (e) =>
      (e.kind === 'daily_log' || e.kind === 'rapid_note') &&
      e.entry_date.startsWith(month),
  );
  const byDay = (d: string) =>
    logs
      .filter((e) => e.entry_date === d)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const daysWithEntries = days.filter((d) => byDay(d).length > 0).length;
  const prev = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);

  return (
    <main className="min-h-screen text-white p-4 sm:p-6 print:p-0">
      <div className="max-w-7xl mx-auto">
        <header
          className={`panel fade-in relative mb-5 px-5 py-4 ${ACCENTS.blue.glow} print:shadow-none`}
        >
          <div
            className={`absolute inset-x-0 top-0 h-1 rounded-t-2xl ${ACCENTS.blue.stripe}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-xl shadow-md ${ACCENTS.blue.tile}`}
              >
                📓
              </span>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold">
                  Daily Logs — {fullMonthLabel(month)}
                </h1>
                <p className="text-xs text-slate-400">
                  {loading
                    ? 'Loading…'
                    : `${logs.length} entries across ${daysWithEntries} days`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Link href={`/journal/month/${prev}`} className={BTN_SUBTLE}>
                ‹ Prev Month
              </Link>
              <Link href={`/journal/month/${next}`} className={BTN_SUBTLE}>
                Next Month ›
              </Link>
              <button
                type="button"
                className={BTN_SUBTLE}
                onClick={() => window.print()}
              >
                🖨 Print
              </button>
              <Link
                href="/journal"
                className="text-blue-400 hover:underline text-sm"
              >
                ← Journal
              </Link>
            </div>
          </div>
        </header>

        {isPreview && !loading && (
          <div className="mb-4 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            Journal tables aren&apos;t created in Supabase yet — showing preview
            layout until you approve the SQL migration.
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Desktop / tablet: 7-column calendar grid */}
        <div className="hidden md:block">
          <div className="grid grid-cols-7 gap-2 mb-2">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="text-center text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: firstDow }).map((_, i) => (
              <div key={`pad-${i}`} aria-hidden />
            ))}
            {days.map((d) => {
              const list = byDay(d);
              const has = list.length > 0;
              const n = Number(d.slice(8, 10));
              return (
                <div
                  key={d}
                  className={`panel min-h-32 p-2.5 ${
                    has ? '' : 'opacity-60'
                  } ${d === today ? 'ring-1 ring-sky-400/60' : ''}`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`text-sm font-semibold ${
                        has ? 'text-sky-300' : 'text-slate-500'
                      }`}
                    >
                      {n}
                    </span>
                    {d === today && (
                      <span className="rounded-full bg-sky-500/20 px-1.5 text-[10px] text-sky-200">
                        Today
                      </span>
                    )}
                  </div>
                  {has && <EntryList entries={list} />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile: day-by-day stacked list (days with entries, plus today) */}
        <div className="grid gap-2 md:hidden">
          {days
            .filter((d) => byDay(d).length > 0 || d === today)
            .map((d) => {
              const list = byDay(d);
              const dow =
                WEEKDAYS[
                  new Date(year, mon - 1, Number(d.slice(8, 10))).getDay()
                ];
              return (
                <PanelBox key={d} accent="none">
                  <h2 className="text-sm font-semibold text-sky-300 mb-1.5">
                    {dow}, {formatMonthLabel(month).split(' ')[0]}{' '}
                    {Number(d.slice(8, 10))}
                    {d === today && (
                      <span className="ml-2 rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200">
                        Today
                      </span>
                    )}
                  </h2>
                  {list.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Nothing logged today.
                    </p>
                  ) : (
                    <EntryList entries={list} />
                  )}
                </PanelBox>
              );
            })}
          {daysWithEntries === 0 && !days.includes(today) && (
            <PanelBox accent="none">
              <p className="text-sm text-slate-400">
                No daily log entries in {fullMonthLabel(month)}.
              </p>
            </PanelBox>
          )}
        </div>
      </div>
    </main>
  );
}
