'use client';

import { useMemo, useState } from 'react';
import {
  computeMilestones,
  formatFullDate,
  formatHours,
  formatShortDate,
  formatWeeks,
  type ComputedPayPeriod,
  type TaProfile,
} from '@/lib/timeLeave';

interface OverviewChartsProps {
  profile: TaProfile;
  periods: ComputedPayPeriod[];
  currentPp: ComputedPayPeriod | null;
  onSelectPeriod: (pp: ComputedPayPeriod) => void;
}

type ChartRange = 'focus' | 'decade' | 'all';

export default function OverviewCharts({
  profile,
  periods,
  currentPp,
  onSelectPeriod,
}: OverviewChartsProps) {
  const [range, setRange] = useState<ChartRange>('focus');
  const [hoveredAlIdx, setHoveredAlIdx] = useState<number | null>(null);
  const [hoveredSlIdx, setHoveredSlIdx] = useState<number | null>(null);

  const cap = Number(profile.al_carryover_cap) || 240;
  const currentYear = currentPp?.leave_year ?? new Date().getFullYear();

  const currentYearEndPp = useMemo(
    () =>
      periods.find(
        (p) => p.leave_year === currentYear && p.is_leave_year_end,
      ) ?? null,
    [periods, currentYear],
  );

  const nextYearEndPp = useMemo(
    () =>
      periods.find(
        (p) => p.leave_year === currentYear + 1 && p.is_leave_year_end,
      ) ?? null,
    [periods, currentYear],
  );

  const milestones = useMemo(
    () => computeMilestones(profile, currentPp?.sl_balance ?? 0),
    [profile, currentPp],
  );

  const alSeries = useMemo(() => {
    if (range === 'all') return periods;
    if (range === 'decade') {
      return periods.filter(
        (p) => p.pay_year >= currentYear - 4 && p.pay_year <= currentYear + 4,
      );
    }
    return periods.filter(
      (p) => p.pay_year >= currentYear - 1 && p.pay_year <= currentYear + 2,
    );
  }, [periods, range, currentYear]);

  // SVG dimensions for Annual Leave Chart
  const alW = 860;
  const alH = 260;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = alW - padL - padR;
  const plotH = alH - padT - padB;

  const alMax = useMemo(() => {
    const peak = Math.max(cap + 40, ...alSeries.map((p) => p.al_balance), 280);
    return Math.ceil(peak / 40) * 40;
  }, [alSeries, cap]);

  const alX = (i: number) =>
    alSeries.length <= 1
      ? padL + plotW / 2
      : padL + (i / (alSeries.length - 1)) * plotW;
  const alY = (v: number) => padT + plotH - (Math.max(0, v) / alMax) * plotH;

  const alPath = useMemo(() => {
    if (alSeries.length === 0) return '';
    return alSeries
      .map(
        (p, i) =>
          `${i === 0 ? 'M' : 'L'} ${alX(i).toFixed(1)} ${alY(p.al_balance).toFixed(1)}`,
      )
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alSeries, alMax]);

  const alArea = useMemo(() => {
    if (alSeries.length === 0) return '';
    const lastX = alX(alSeries.length - 1).toFixed(1);
    const firstX = alX(0).toFixed(1);
    const baseY = (padT + plotH).toFixed(1);
    return `${alPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alPath, alSeries.length]);

  const currentAlIdx = currentPp
    ? alSeries.findIndex((p) => p.id === currentPp.id)
    : -1;

  // Sick Leave chart (all years sampled cleanly)
  const slSeries = useMemo(() => {
    if (periods.length <= 180) return periods;
    const step = Math.ceil(periods.length / 180);
    return periods.filter(
      (p, i) =>
        i % step === 0 ||
        i === periods.length - 1 ||
        (currentPp && p.id === currentPp.id),
    );
  }, [periods, currentPp]);

  const slW = 540;
  const slH = 210;
  const slPlotW = slW - padL - padR;
  const slPlotH = slH - padT - padB;
  const slMax = useMemo(() => {
    const peak = Math.max(2200, ...slSeries.map((p) => p.sl_balance));
    return Math.ceil(peak / 500) * 500;
  }, [slSeries]);

  const slX = (i: number) =>
    slSeries.length <= 1
      ? padL + slPlotW / 2
      : padL + (i / (slSeries.length - 1)) * slPlotW;
  const slY = (v: number) =>
    padT + slPlotH - (Math.max(0, v) / slMax) * slPlotH;

  const slPath = useMemo(
    () =>
      slSeries
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${slX(i).toFixed(1)} ${slY(p.sl_balance).toFixed(1)}`,
        )
        .join(' '),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slSeries, slMax],
  );

  const currentSlIdx = currentPp
    ? slSeries.findIndex((p) => p.id === currentPp.id)
    : -1;

  const hoveredAl = hoveredAlIdx !== null ? alSeries[hoveredAlIdx] : null;
  const hoveredSl = hoveredSlIdx !== null ? slSeries[hoveredSlIdx] : null;

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="panel p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Annual Leave (Current PP)</span>
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-200">
              +{profile.al_tier_hours}h / PP
            </span>
          </div>
          <div
            className={`mt-1 text-2xl font-bold ${
              currentPp?.over_cap ? 'text-rose-300' : 'text-amber-200'
            }`}
          >
            {currentPp ? `${formatWeeks(currentPp.al_balance)} wks` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {currentPp
              ? currentPp.over_cap
                ? `${formatHours(currentPp.al_balance)}h · ${formatWeeks(currentPp.use_or_lose_hours)} wks over ${formatWeeks(cap)} wk cap`
                : `${formatHours(currentPp.al_balance)}h · ${formatWeeks(cap - currentPp.al_balance)} wks under ${formatWeeks(cap)} wk cap`
              : ''}
          </div>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sick Leave Bank</span>
            <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[11px] text-teal-200">
              +{profile.sl_accrual_hours}h / PP
            </span>
          </div>
          <div className="mt-1 text-2xl font-bold text-teal-200">
            {currentPp ? `${formatWeeks(currentPp.sl_balance)} wks` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {currentPp ? `${formatHours(currentPp.sl_balance)}h · ` : ''}
            {milestones.slMonthsCredit} mo ({milestones.slYearsCredit} yrs) FERS
            credit
          </div>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Comp &amp; Credit</span>
            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-200">
              {profile.payroll_provider}
            </span>
          </div>
          <div className="mt-1 text-2xl font-bold text-sky-200">
            {currentPp ? `${formatWeeks(currentPp.cr_balance)} wks` : '—'}{' '}
            <span className="text-sm font-normal text-slate-400">
              comp ·{' '}
              {currentPp ? `${formatWeeks(currentPp.ch_balance)} wks` : '—'}{' '}
              credit
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {currentPp
              ? `${formatHours(currentPp.cr_balance)}h / ${formatHours(currentPp.ch_balance)}h · PP ${currentPp.pp_number} (${formatShortDate(currentPp.begin_date)})`
              : ''}
          </div>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Leave Year {currentYear} Cutoff</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] ${
                currentYearEndPp?.over_cap
                  ? 'bg-rose-500/20 text-rose-200'
                  : 'bg-emerald-500/15 text-emerald-200'
              }`}
            >
              {currentYearEndPp?.over_cap ? 'Use-or-Lose Risk' : 'Under Cap'}
            </span>
          </div>
          <div className="mt-1 text-2xl font-bold text-white">
            {currentYearEndPp
              ? `${formatWeeks(currentYearEndPp.al_balance)} wks`
              : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-400">
            {currentYearEndPp
              ? `${formatHours(currentYearEndPp.al_balance)}h · Ends ${formatShortDate(currentYearEndPp.end_date)} · LY ${currentYear + 1}: ${
                  nextYearEndPp
                    ? `${formatWeeks(nextYearEndPp.al_balance)} wks`
                    : '—'
                }`
              : ''}
          </div>
        </div>
      </div>

      {/* Annual Leave Balance vs 240-Hour Cap Chart */}
      <div className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">
              Annual Leave Balance &amp; {cap}-Hour Use-or-Lose Cap
            </h2>
            <p className="text-xs text-slate-400">
              Historical actuals and future projections. Hover any pay period to
              inspect, or click a point to edit that pay period.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-950/50 p-1 text-xs">
            {(
              [
                ['focus', `${currentYear - 1}–${currentYear + 2}`],
                ['decade', `${currentYear - 4}–${currentYear + 4}`],
                ['all', 'All (2009–2040)'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRange(key);
                  setHoveredAlIdx(null);
                }}
                className={`rounded-md px-2.5 py-1 transition ${
                  range === key
                    ? 'bg-teal-500/30 font-medium text-teal-100'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Tooltip strip */}
        <div className="mt-3 flex min-h-[26px] flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          {hoveredAl ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-white">
                {hoveredAl.pay_year} PP {hoveredAl.pp_number} (
                {formatShortDate(hoveredAl.begin_date)} –{' '}
                {formatShortDate(hoveredAl.end_date)})
              </span>
              <span className="text-amber-200">
                AL: <strong>{formatHours(hoveredAl.al_balance)}h</strong>
              </span>
              <span className="text-slate-400">
                +{formatHours(hoveredAl.al_earned)}h / -
                {formatHours(hoveredAl.al_used)}h
              </span>
              {hoveredAl.over_cap && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-200">
                  +{formatHours(hoveredAl.use_or_lose_hours)}h over {cap}h cap
                </span>
              )}
              {hoveredAl.is_leave_year_end && (
                <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-sky-200">
                  LY {hoveredAl.leave_year} End
                </span>
              )}
            </div>
          ) : (
            <span className="text-slate-400">
              Dashed red line marks the {cap}-hour federal carryover cap. Gold
              dot marks the current pay period.
            </span>
          )}
        </div>

        <div className="mt-2 overflow-x-auto">
          <svg
            viewBox={`0 0 ${alW} ${alH}`}
            className="h-64 w-full min-w-[600px]"
            onMouseLeave={() => setHoveredAlIdx(null)}
          >
            <defs>
              <linearGradient id="alFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Y-axis gridlines */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const val = Math.round(alMax * frac);
              const y = alY(val);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={alW - padR}
                    y2={y}
                    stroke="#ffffff"
                    strokeOpacity={0.07}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="11"
                  >
                    {val}h
                  </text>
                </g>
              );
            })}

            {/* Year ticks along X-axis */}
            {alSeries.map((p, i) => {
              const prev = i > 0 ? alSeries[i - 1] : null;
              if (prev && prev.pay_year === p.pay_year) return null;
              if (range === 'all' && p.pay_year % 4 !== 0) return null;
              const x = alX(i);
              return (
                <g key={`yr-${p.pay_year}-${i}`}>
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={padT + plotH}
                    stroke="#ffffff"
                    strokeOpacity={0.06}
                  />
                  <text
                    x={x}
                    y={alH - 10}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="11"
                  >
                    {p.pay_year}
                  </text>
                </g>
              );
            })}

            {/* Area & Line */}
            {alArea && <path d={alArea} fill="url(#alFill)" />}
            {alPath && (
              <path
                d={alPath}
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            )}

            {/* Dashed RED 240-Hour Use-or-Lose Cap Line */}
            <line
              x1={padL}
              y1={alY(cap)}
              x2={alW - padR}
              y2={alY(cap)}
              stroke="#fb7185"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <text
              x={alW - padR - 4}
              y={alY(cap) - 6}
              textAnchor="end"
              fill="#fda4af"
              fontSize="11"
              fontWeight="600"
            >
              {cap}h Use-or-Lose Cap
            </text>

            {/* Current PP marker */}
            {currentAlIdx >= 0 && (
              <g>
                <line
                  x1={alX(currentAlIdx)}
                  y1={padT}
                  x2={alX(currentAlIdx)}
                  y2={padT + plotH}
                  stroke="#fbbf24"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                  opacity={0.75}
                />
                <circle
                  cx={alX(currentAlIdx)}
                  cy={alY(alSeries[currentAlIdx].al_balance)}
                  r="5"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth="2"
                />
              </g>
            )}

            {/* Hovered point highlight */}
            {hoveredAlIdx !== null && alSeries[hoveredAlIdx] && (
              <circle
                cx={alX(hoveredAlIdx)}
                cy={alY(alSeries[hoveredAlIdx].al_balance)}
                r="5.5"
                fill="#ffffff"
                stroke="#2dd4bf"
                strokeWidth="2.5"
              />
            )}

            {/* Invisible interactive hit columns */}
            {alSeries.map((p, i) => {
              const stepW = plotW / Math.max(1, alSeries.length);
              return (
                <rect
                  key={p.id}
                  x={alX(i) - stepW / 2}
                  y={padT}
                  width={Math.max(4, stepW)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredAlIdx(i)}
                  onClick={() => onSelectPeriod(p)}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Bottom row: Cumulative Sick Leave + FERS Milestones */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        {/* Sick Leave Chart */}
        <div className="panel p-5 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-white">
                Cumulative Sick Leave (FERS Retirement Credit)
              </h3>
              <p className="text-xs text-slate-400">
                2,087 hrs = 1 full year of FERS creditable service (~173.9
                hrs/mo)
              </p>
            </div>
            {hoveredSl && (
              <span className="rounded-md bg-teal-500/15 px-2 py-1 text-xs text-teal-200">
                {hoveredSl.pay_year}: {formatHours(hoveredSl.sl_balance)}h (
                {((hoveredSl.sl_balance / 2087) * 12).toFixed(1)} mo)
              </span>
            )}
          </div>

          <div className="mt-3 overflow-x-auto">
            <svg
              viewBox={`0 0 ${slW} ${slH}`}
              className="h-52 w-full min-w-[420px]"
              onMouseLeave={() => setHoveredSlIdx(null)}
            >
              {[0, 1044, 2087].map((refVal) => {
                if (refVal > slMax) return null;
                const y = slY(refVal);
                return (
                  <g key={refVal}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={slW - padR}
                      y2={y}
                      stroke={refVal === 0 ? '#ffffff' : '#38bdf8'}
                      strokeOpacity={refVal === 0 ? 0.1 : 0.45}
                      strokeDasharray={refVal === 0 ? undefined : '4 4'}
                    />
                    <text
                      x={padL - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize="10"
                    >
                      {refVal}h
                    </text>
                    {refVal > 0 && (
                      <text
                        x={slW - padR - 4}
                        y={y - 4}
                        textAnchor="end"
                        fill="#7dd3fc"
                        fontSize="10"
                      >
                        {refVal === 1044 ? '6 mo FERS' : '1 yr FERS'}
                      </text>
                    )}
                  </g>
                );
              })}

              {slPath && (
                <path
                  d={slPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              )}

              {currentSlIdx >= 0 && (
                <circle
                  cx={slX(currentSlIdx)}
                  cy={slY(slSeries[currentSlIdx].sl_balance)}
                  r="4.5"
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth="1.8"
                />
              )}

              {slSeries.map((p, i) => {
                const stepW = slPlotW / Math.max(1, slSeries.length);
                return (
                  <rect
                    key={p.id}
                    x={slX(i) - stepW / 2}
                    y={padT}
                    width={Math.max(4, stepW)}
                    height={slPlotH}
                    fill="transparent"
                    onMouseEnter={() => setHoveredSlIdx(i)}
                  />
                );
              })}
            </svg>
          </div>
        </div>

        {/* Federal Service & FERS Milestones */}
        <div className="panel p-5 lg:col-span-2">
          <h3 className="text-base font-semibold text-white">
            Federal Service &amp; FERS Milestones
          </h3>
          <p className="text-xs text-slate-400">
            Calculated from your Profile dates ({profile.payroll_provider} ·{' '}
            {profile.default_schedule.replaceAll('_', ' ').toUpperCase()})
          </p>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <dt className="text-slate-400">Actual Service Date</dt>
              <dd className="font-medium text-white">
                {formatFullDate(profile.actual_service_date)}{' '}
                <span className="text-xs text-teal-300">
                  ({milestones.yearsOfService} yrs)
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <dt className="text-slate-400">AL Service Date</dt>
              <dd className="font-medium text-white">
                {formatFullDate(profile.al_service_date)}{' '}
                <span className="text-xs text-amber-300">
                  ({milestones.currentAlTier}h/PP)
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <dt className="text-slate-400">20-Year Milestone</dt>
              <dd className="font-medium text-white">
                {formatFullDate(milestones.twentyYearDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <dt className="text-slate-400">FERS MRA (Age 57)</dt>
              <dd className="font-medium text-sky-200">
                {formatFullDate(milestones.mraDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <dt className="text-slate-400">30-Year Service</dt>
              <dd className="font-medium text-emerald-200">
                {formatFullDate(milestones.thirtyYearDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-400">Sick Leave Credit Now</dt>
              <dd className="font-medium text-teal-200">
                +{milestones.slMonthsCredit} months
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
