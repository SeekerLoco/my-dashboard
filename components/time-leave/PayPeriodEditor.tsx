'use client';

import { useState } from 'react';
import {
  buildScheduleTemplate,
  DAY_CODE_META,
  DAY_KEYS,
  formatFullDate,
  formatPayPeriodDayLabel,
  formatHours,
  rollupDaysToTotals,
  type ComputedPayPeriod,
  type DayCode,
  type DaysMap,
  type TaProfile,
} from '@/lib/timeLeave';

interface PayPeriodEditorProps {
  period: ComputedPayPeriod;
  profile: TaProfile;
  showNetPay: boolean;
  onClose: () => void;
  onSave: (
    id: string,
    patch: {
      days: DaysMap;
      al_earned: number;
      al_used: number;
      al_adjustment: number;
      sl_earned: number;
      sl_used: number;
      sl_adjustment: number;
      cr_earned: number;
      cr_used: number;
      ch_earned: number;
      ch_used: number;
      net_pay: number | null;
      notes: string | null;
      is_planned: boolean;
      is_leave_year_end: boolean;
    },
  ) => Promise<void>;
}

const CODE_OPTIONS: DayCode[] = [
  'W',
  'RDO',
  'A',
  'S',
  'H',
  'CE',
  'CA',
  'CRW',
  'CRT',
  'CL',
  'L',
  'OT',
  'F',
];

export default function PayPeriodEditor({
  period,
  profile,
  showNetPay,
  onClose,
  onSave,
}: PayPeriodEditorProps) {
  const [days, setDays] = useState<DaysMap>(() => ({ ...period.days }));
  const [alEarned, setAlEarned] = useState(String(period.al_earned));
  const [alUsed, setAlUsed] = useState(String(period.al_used));
  const [alAdj, setAlAdj] = useState(String(period.al_adjustment));
  const [slEarned, setSlEarned] = useState(String(period.sl_earned));
  const [slUsed, setSlUsed] = useState(String(period.sl_used));
  const [slAdj, setSlAdj] = useState(String(period.sl_adjustment));
  const [crEarned, setCrEarned] = useState(String(period.cr_earned));
  const [crUsed, setCrUsed] = useState(String(period.cr_used));
  const [chEarned, setChEarned] = useState(String(period.ch_earned));
  const [chUsed, setChUsed] = useState(String(period.ch_used));
  const [netPay, setNetPay] = useState(
    period.net_pay === null ? '' : String(period.net_pay),
  );
  const [notes, setNotes] = useState(period.notes ?? '');
  const [isLyEnd, setIsLyEnd] = useState(period.is_leave_year_end);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function syncTotalsFromDays(nextDays: DaysMap) {
    const totals = rollupDaysToTotals(nextDays);
    setAlUsed(String(totals.al_used));
    setSlUsed(String(totals.sl_used));
    setCrEarned(String(totals.cr_earned));
    setCrUsed(String(totals.cr_used));
    setChEarned(String(totals.ch_earned));
    setChUsed(String(totals.ch_used));
  }

  function updateDayCode(key: (typeof DAY_KEYS)[number], codeStr: string) {
    const next = { ...days };
    if (!codeStr) {
      delete next[key];
    } else {
      const code = codeStr as DayCode;
      const prevHours = next[key]?.hours;
      const hours =
        code === 'RDO'
          ? 0
          : prevHours && prevHours > 0
            ? prevHours
            : DAY_CODE_META[code].defaultHours;
      next[key] = { code, hours };
    }
    setDays(next);
    syncTotalsFromDays(next);
  }

  function updateDayHours(key: (typeof DAY_KEYS)[number], val: string) {
    const cur = days[key];
    if (!cur) return;
    const h = Math.max(0, Number(val) || 0);
    const next = { ...days, [key]: { ...cur, hours: h } };
    setDays(next);
    syncTotalsFromDays(next);
  }

  function applyTemplate() {
    const tpl = buildScheduleTemplate(profile.default_schedule);
    setDays(tpl);
    syncTotalsFromDays(tpl);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(period.id, {
        days,
        al_earned: Number(alEarned) || 0,
        al_used: Number(alUsed) || 0,
        al_adjustment: Number(alAdj) || 0,
        sl_earned: Number(slEarned) || 0,
        sl_used: Number(slUsed) || 0,
        sl_adjustment: Number(slAdj) || 0,
        cr_earned: Number(crEarned) || 0,
        cr_used: Number(crUsed) || 0,
        ch_earned: Number(chEarned) || 0,
        ch_used: Number(chUsed) || 0,
        net_pay: netPay.trim() === '' ? null : Number(netPay),
        notes: notes.trim() === '' ? null : notes.trim(),
        is_planned: true,
        is_leave_year_end: isLyEnd,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  // Live preview of delta on AL/SL balance
  const previewAlDelta =
    (Number(alEarned) || 0) -
    (Number(alUsed) || 0) +
    (Number(alAdj) || 0) -
    (period.al_earned - period.al_used + period.al_adjustment);
  const previewAlBal = period.al_balance + previewAlDelta;

  const previewSlDelta =
    (Number(slEarned) || 0) -
    (Number(slUsed) || 0) +
    (Number(slAdj) || 0) -
    (period.sl_earned - period.sl_used + period.sl_adjustment);
  const previewSlBal = period.sl_balance + previewSlDelta;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-lg font-bold text-white">
              {period.pay_year} Pay Period #{period.pp_number}
            </h3>
            <p className="text-xs text-slate-400">
              {formatFullDate(period.begin_date)} –{' '}
              {formatFullDate(period.end_date)} · Pay Date:{' '}
              {formatFullDate(period.pay_date)} · Leave Year {period.leave_year}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-5">
          {/* 14-day grid */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                14-Day Schedule &amp; Leave Codes
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={applyTemplate}
                  className="rounded-md border border-teal-400/40 bg-teal-500/15 px-2.5 py-1 text-xs font-medium text-teal-200 hover:bg-teal-500/25"
                >
                  Apply{' '}
                  {profile.default_schedule.replaceAll('_', ' ').toUpperCase()}{' '}
                  Template
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDays({});
                    syncTotalsFromDays({});
                  }}
                  className="rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
                >
                  Clear Days
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-7">
              {DAY_KEYS.map((key, idx) => {
                const entry = days[key];
                const dayLabel = formatPayPeriodDayLabel(
                  period.begin_date,
                  idx,
                );
                return (
                  <div
                    key={key}
                    className="rounded-lg border border-white/10 bg-slate-950/60 p-2"
                  >
                    <div className="mb-1 text-[10px] font-medium text-slate-400">
                      {dayLabel}
                    </div>
                    <select
                      value={entry?.code ?? ''}
                      onChange={(e) => updateDayCode(key, e.target.value)}
                      className="w-full rounded border border-white/10 bg-slate-900 px-1.5 py-1 text-xs text-white focus:border-teal-400 focus:outline-none"
                    >
                      <option value="">—</option>
                      {CODE_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c} - {DAY_CODE_META[c].optionLabel}
                        </option>
                      ))}
                    </select>
                    {entry && entry.code !== 'RDO' && (
                      <input
                        type="number"
                        step="0.25"
                        min="0"
                        max="24"
                        value={entry.hours}
                        onChange={(e) => updateDayHours(key, e.target.value)}
                        className="mt-1 w-full rounded border border-white/10 bg-slate-900 px-1.5 py-0.5 text-xs text-amber-200 focus:border-teal-400 focus:outline-none"
                        aria-label={`${dayLabel} hours`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Totals & Adjustments */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-200">
                  Annual Leave (hrs)
                </span>
                <span className="text-xs text-slate-300">
                  New Bal: <strong>{formatHours(previewAlBal)}h</strong>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Earned</span>
                  <input
                    type="number"
                    step="0.1"
                    value={alEarned}
                    onChange={(e) => setAlEarned(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Used</span>
                  <input
                    type="number"
                    step="0.1"
                    value={alUsed}
                    onChange={(e) => setAlUsed(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">LES Adj</span>
                  <input
                    type="number"
                    step="0.1"
                    value={alAdj}
                    onChange={(e) => setAlAdj(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-200">
                  Sick Leave (hrs)
                </span>
                <span className="text-xs text-slate-300">
                  New Bal: <strong>{formatHours(previewSlBal)}h</strong>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Earned</span>
                  <input
                    type="number"
                    step="0.1"
                    value={slEarned}
                    onChange={(e) => setSlEarned(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Used</span>
                  <input
                    type="number"
                    step="0.1"
                    value={slUsed}
                    onChange={(e) => setSlUsed(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">LES Adj</span>
                  <input
                    type="number"
                    step="0.1"
                    value={slAdj}
                    onChange={(e) => setSlAdj(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
              <div className="mb-2 text-xs font-semibold text-sky-200">
                Comp Time (hrs)
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Earned</span>
                  <input
                    type="number"
                    step="0.1"
                    value={crEarned}
                    onChange={(e) => setCrEarned(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Used</span>
                  <input
                    type="number"
                    step="0.1"
                    value={crUsed}
                    onChange={(e) => setCrUsed(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
              <div className="mb-2 text-xs font-semibold text-indigo-200">
                Credit Hours (hrs)
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Earned</span>
                  <input
                    type="number"
                    step="0.1"
                    value={chEarned}
                    onChange={(e) => setChEarned(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-slate-400">Used</span>
                  <input
                    type="number"
                    step="0.1"
                    value={chUsed}
                    onChange={(e) => setChUsed(e.target.value)}
                    className="w-full rounded border border-white/15 bg-slate-900 px-2 py-1 text-white"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Notes & optional Net Pay */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs sm:col-span-2">
              <span className="text-slate-300">Notes</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Trip, holiday plan, LES reconciliation note…"
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
              />
            </label>

            {showNetPay && (
              <label className="space-y-1 text-xs">
                <span className="text-slate-300">Net Pay ($)</span>
                <input
                  type="number"
                  step="0.01"
                  value={netPay}
                  onChange={(e) => setNetPay(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-emerald-200 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
                />
              </label>
            )}
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-100">
            <input
              type="checkbox"
              checked={isLyEnd}
              onChange={(e) => setIsLyEnd(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 accent-amber-400"
            />
            <span>
              <strong>
                Last PP of Leave Year {period.leave_year} (Use-or-Lose Cutoff)
              </strong>{' '}
              — override if your agency uses a different cutoff date
            </span>
          </label>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save & Recalculate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
