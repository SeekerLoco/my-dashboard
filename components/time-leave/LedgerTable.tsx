'use client';

import { useMemo, useState } from 'react';
import {
  DAY_CODE_META,
  DAY_KEYS,
  formatCurrency,
  formatHours,
  formatShortDate,
  todayIsoLocal,
  type ComputedPayPeriod,
  type YearCalendarSummary,
} from '@/lib/timeLeave';

interface LedgerTableProps {
  periods: ComputedPayPeriod[];
  yearSummaries: YearCalendarSummary[];
  currentPpId: string | null;
  showNetPay: boolean;
  carryoverCap: number;
  onEditPeriod: (pp: ComputedPayPeriod) => void;
}

type QuickFilter =
  'current_future' | 'all' | 'leave_used' | 'over_cap' | 'cutoffs';

export default function LedgerTable({
  periods,
  yearSummaries,
  currentPpId,
  showNetPay,
  carryoverCap,
  onEditPeriod,
}: LedgerTableProps) {
  const today = todayIsoLocal();
  const currentPp = useMemo(
    () => periods.find((p) => p.id === currentPpId) ?? null,
    [periods, currentPpId],
  );
  const currentPayYear = currentPp?.pay_year ?? new Date().getFullYear();

  const [selectedYear, setSelectedYear] = useState<number | 'all'>(
    currentPayYear,
  );
  const [filter, setFilter] = useState<QuickFilter>('all');

  const years27Set = useMemo(() => {
    const s = new Set<number>();
    for (const y of yearSummaries) {
      if (y.effectivePayPeriodCount === 27) s.add(y.year);
    }
    return s;
  }, [yearSummaries]);

  const filtered = useMemo(() => {
    return periods.filter((p) => {
      if (selectedYear !== 'all' && p.pay_year !== selectedYear) return false;
      if (filter === 'current_future' && p.end_date < today) return false;
      if (
        filter === 'leave_used' &&
        p.al_used === 0 &&
        p.sl_used === 0 &&
        p.cr_used === 0 &&
        p.ch_used === 0
      ) {
        return false;
      }
      if (filter === 'over_cap' && !p.over_cap) return false;
      if (
        filter === 'cutoffs' &&
        !p.is_leave_year_end &&
        !p.is_schedule_deadline
      )
        return false;
      return true;
    });
  }, [periods, selectedYear, filter, today]);

  const years = useMemo(
    () => yearSummaries.map((y) => y.year),
    [yearSummaries],
  );

  return (
    <div className="space-y-4">
      {/* Year jump bar + quick filters */}
      <div className="panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ['all', 'All in View'],
                ['current_future', 'Current + Future'],
                ['leave_used', 'Leave Used'],
                ['over_cap', `Over ${carryoverCap}h Cap`],
                ['cutoffs', 'Use-or-Lose Deadlines'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-lg border px-2.5 py-1.5 transition ${
                  filter === k
                    ? 'border-teal-400/50 bg-teal-500/20 font-medium text-teal-100'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-400">
            Showing <strong className="text-white">{filtered.length}</strong>{' '}
            pay periods · Click any row to edit days, leave, or notes
          </div>
        </div>

        {/* Scrollable year pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedYear('all')}
            className={`shrink-0 rounded-md px-2.5 py-1 text-xs transition ${
              selectedYear === 'all'
                ? 'bg-teal-500/30 font-semibold text-teal-100'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            All Years
          </button>
          {years.map((yr) => {
            const is27 = years27Set.has(yr);
            const isCurrentPayYear = yr === currentPayYear;
            const active = selectedYear === yr;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs transition ${
                  active
                    ? isCurrentPayYear
                      ? 'bg-amber-500/25 font-semibold text-amber-100 ring-1 ring-amber-400/60'
                      : 'bg-teal-500/30 font-semibold text-teal-100 ring-1 ring-teal-400/50'
                    : isCurrentPayYear
                      ? 'bg-amber-500/15 font-medium text-amber-200 ring-1 ring-amber-400/30 hover:bg-amber-500/25'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {yr}
                {is27 && (
                  <span className="ml-1 rounded bg-sky-500/30 px-1 text-[10px] text-sky-200">
                    27
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ledger table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-3 py-2.5">PP</th>
                <th className="px-3 py-2.5">Dates</th>
                <th className="px-3 py-2.5">Daily Schedule &amp; Leave</th>
                <th className="px-3 py-2.5 text-right">AL (+/−)</th>
                <th className="px-3 py-2.5 text-right">AL Bal</th>
                <th className="px-3 py-2.5 text-right">SL (+/−)</th>
                <th className="px-3 py-2.5 text-right">SL Bal</th>
                <th className="px-3 py-2.5 text-right">Comp / Cr</th>
                <th className="px-3 py-2.5">Pay Date</th>
                {showNetPay && (
                  <th className="px-3 py-2.5 text-right">Net Pay</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.map((p) => {
                const isCurrent = p.id === currentPpId;
                const dayChips = DAY_KEYS.map((k) => {
                  const entry = p.days[k];
                  if (!entry) return null;
                  if (entry.code === 'W' || entry.code === 'RDO') return null;
                  return { key: k, entry };
                }).filter(Boolean) as {
                  key: (typeof DAY_KEYS)[number];
                  entry: NonNullable<ComputedPayPeriod['days']['mon1']>;
                }[];

                const hasSchedule = Object.keys(p.days).length > 0;

                return (
                  <tr
                    key={p.id}
                    onClick={() => onEditPeriod(p)}
                    className={`cursor-pointer transition hover:bg-white/10 ${
                      p.is_leave_year_end
                        ? p.over_cap
                          ? 'border-l-4 border-l-rose-400 bg-rose-500/15'
                          : 'border-l-4 border-l-amber-400 bg-amber-500/10'
                        : p.is_schedule_deadline
                          ? 'border-l-4 border-l-sky-400/70 bg-sky-500/5'
                          : isCurrent
                            ? 'bg-teal-500/15'
                            : ''
                    }`}
                  >
                    <td className="px-3 py-2.5 font-semibold whitespace-nowrap text-white">
                      <div className="flex items-center gap-1.5">
                        <span>
                          {p.pay_year} · #{p.pp_number}
                        </span>
                        {isCurrent && (
                          <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] text-amber-200">
                            NOW
                          </span>
                        )}
                        {p.is_leave_year_end && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              p.over_cap
                                ? 'bg-rose-500/30 text-rose-100'
                                : 'bg-amber-500/25 text-amber-100'
                            }`}
                            title={`Last pay period to use excess Leave Year ${p.leave_year} annual leave (ends ${formatShortDate(p.end_date)})`}
                          >
                            {p.over_cap
                              ? `⚠️ LY ${p.leave_year} Cutoff · Over Cap`
                              : `🏁 LY ${p.leave_year} Cutoff`}
                          </span>
                        )}
                        {p.is_schedule_deadline &&
                          p.schedule_deadline_for_ly !== null && (
                            <span
                              className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-medium text-sky-200"
                              title={`OPM deadline to schedule LY ${p.schedule_deadline_for_ly} use-or-lose leave in writing: ${formatShortDate(p.end_date)}`}
                            >
                              📅 Schedule LY {p.schedule_deadline_for_ly} by{' '}
                              {formatShortDate(p.end_date)}
                            </span>
                          )}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-300">
                      {formatShortDate(p.begin_date)} –{' '}
                      {formatShortDate(p.end_date)}
                    </td>

                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {dayChips.length > 0 ? (
                          dayChips.map(({ key, entry }) => {
                            const meta =
                              DAY_CODE_META[entry.code] ?? DAY_CODE_META.NOTE;
                            return (
                              <span
                                key={key}
                                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${meta.chipClass}`}
                              >
                                {entry.code === 'NOTE'
                                  ? (entry.raw ?? 'Note')
                                  : `${meta.short}${entry.hours ? `-${formatHours(entry.hours)}` : ''}`}
                              </span>
                            );
                          })
                        ) : hasSchedule ? (
                          <span className="text-[11px] text-slate-400">
                            Regular schedule
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            Planned / default
                          </span>
                        )}
                        {p.notes && (
                          <span className="ml-1 truncate max-w-[180px] text-[11px] text-slate-400">
                            · {p.notes}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-2.5 text-right whitespace-nowrap text-slate-300">
                      <span className="text-emerald-300">
                        +{formatHours(p.al_earned)}
                      </span>
                      {p.al_used > 0 && (
                        <span className="ml-1 text-amber-300">
                          −{formatHours(p.al_used)}
                        </span>
                      )}
                      {p.al_adjustment !== 0 && (
                        <span className="ml-1 text-[10px] text-slate-400">
                          ({p.al_adjustment > 0 ? '+' : ''}
                          {formatHours(p.al_adjustment)})
                        </span>
                      )}
                    </td>

                    <td
                      className={`px-3 py-2.5 text-right font-semibold whitespace-nowrap ${
                        p.over_cap ? 'text-rose-300' : 'text-amber-200'
                      }`}
                    >
                      {formatHours(p.al_balance)}h
                    </td>

                    <td className="px-3 py-2.5 text-right whitespace-nowrap text-slate-300">
                      <span className="text-emerald-300">
                        +{formatHours(p.sl_earned)}
                      </span>
                      {p.sl_used > 0 && (
                        <span className="ml-1 text-rose-300">
                          −{formatHours(p.sl_used)}
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap text-teal-200">
                      {formatHours(p.sl_balance)}h
                    </td>

                    <td className="px-3 py-2.5 text-right whitespace-nowrap text-sky-200">
                      {formatHours(p.cr_balance)} / {formatHours(p.ch_balance)}h
                    </td>

                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-400">
                      {formatShortDate(p.pay_date)}
                    </td>

                    {showNetPay && (
                      <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap text-emerald-200">
                        {formatCurrency(p.net_pay)}
                      </td>
                    )}
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={showNetPay ? 10 : 9}
                    className="px-4 py-8 text-center text-sm text-slate-400"
                  >
                    No pay periods match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
