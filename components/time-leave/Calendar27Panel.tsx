'use client';

import { useState } from 'react';
import {
  formatShortDate,
  type TaProfile,
  type YearCalendarSummary,
} from '@/lib/timeLeave';

interface Calendar27PanelProps {
  profile: TaProfile;
  summaries: YearCalendarSummary[];
  onSetOverride: (year: number, count: 26 | 27 | null) => Promise<void>;
}

export default function Calendar27Panel({
  profile,
  summaries,
  onSetOverride,
}: Calendar27PanelProps) {
  const [savingYear, setSavingYear] = useState<number | null>(null);

  const ibc27Years = summaries
    .filter((s) => s.effectivePayPeriodCount === 27)
    .map((s) => s.year);
  const opm27Years = summaries
    .filter((s) => s.opmLeaveYearCount === 27)
    .map((s) => s.year);

  async function handleChange(year: number, val: string) {
    setSavingYear(year);
    try {
      const next = val === 'auto' ? null : (Number(val) as 26 | 27);
      await onSetOverride(year, next);
    } finally {
      setSavingYear(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="panel p-5">
        <h2 className="text-base font-semibold text-white">
          26 vs. 27 Pay Period Calendar (2009–2040)
        </h2>
        <p className="mt-1 text-sm text-slate-300">
          Biweekly pay periods advance strictly every 14 days (364 days per 26
          pay periods), drifting 1–2 days earlier each year until a 27th pay
          period lands every ~11 years.{' '}
          <strong className="text-amber-200">
            {profile.payroll_provider} Pay Years
          </strong>{' '}
          (W-2 / pay dates) and{' '}
          <strong className="text-sky-200">OPM Leave Years</strong> (240h
          use-or-lose cutoff) hit 27 in different years:
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-amber-200">
              27-PP {profile.payroll_provider} Pay Years (Paycheck Count)
            </div>
            <div className="mt-1 text-lg font-bold text-white">
              {ibc27Years.join(', ') || 'None'}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Years with 27 official pay dates (important for TSP per-paycheck
              contributions &amp; W-2).
            </p>
          </div>
          <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-sky-200">
              27-PP OPM Leave Years (Use-or-Lose Accrual)
            </div>
            <div className="mt-1 text-lg font-bold text-white">
              {opm27Years.join(', ') || 'None'}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Years with 27 leave-accrual periods (216 hrs AL earned instead of
              208 hrs at the 8h/PP tier).
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summaries.map((s) => {
          const is27Pay = s.effectivePayPeriodCount === 27;
          const is27Leave = s.opmLeaveYearCount === 27;
          return (
            <div
              key={s.year}
              className={`panel p-3.5 ${
                is27Pay
                  ? 'border-amber-400/40 bg-amber-500/10'
                  : is27Leave
                    ? 'border-sky-400/35 bg-sky-500/10'
                    : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-white">{s.year}</span>
                <div className="flex items-center gap-1">
                  {is27Pay && (
                    <span className="rounded-full bg-amber-500/25 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      27 Pay PPs
                    </span>
                  )}
                  {is27Leave && (
                    <span className="rounded-full bg-sky-500/25 px-2 py-0.5 text-[10px] font-semibold text-sky-200">
                      27 Leave PPs
                    </span>
                  )}
                  {!is27Pay && !is27Leave && (
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                      26 / 26
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2 space-y-1 text-xs text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {profile.payroll_provider} Pay PPs:
                  </span>
                  <span className="font-medium">
                    {s.effectivePayPeriodCount}
                    {s.hasOverride ? ' (override)' : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">OPM Leave PPs:</span>
                  <span className="font-medium">{s.opmLeaveYearCount}</span>
                </div>
                {s.leaveYearEndDate && (
                  <div className="flex justify-between text-amber-200/90">
                    <span className="text-slate-400">LY Cutoff:</span>
                    <span className="font-medium">
                      {formatShortDate(s.leaveYearEndDate)}
                    </span>
                  </div>
                )}
                {s.scheduleByDate && (
                  <div className="flex justify-between text-sky-200/90">
                    <span className="text-slate-400">Schedule By:</span>
                    <span className="font-medium">
                      {formatShortDate(s.scheduleByDate)}
                    </span>
                  </div>
                )}
                {s.firstPayDate && s.lastPayDate && (
                  <div className="text-[11px] text-slate-400">
                    Pay dates: {formatShortDate(s.firstPayDate)} –{' '}
                    {formatShortDate(s.lastPayDate)}
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                <label
                  htmlFor={`override-${s.year}`}
                  className="text-[11px] text-slate-400"
                >
                  Override:
                </label>
                <select
                  id={`override-${s.year}`}
                  disabled={savingYear === s.year}
                  value={s.overrideCount ? String(s.overrideCount) : 'auto'}
                  onChange={(e) => handleChange(s.year, e.target.value)}
                  className="rounded-md border border-white/15 bg-slate-900 px-2 py-1 text-xs text-white focus:border-teal-400 focus:outline-none"
                >
                  <option value="auto">Auto ({s.ibcPayPeriodCount})</option>
                  <option value="26">Force 26</option>
                  <option value="27">Force 27</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
