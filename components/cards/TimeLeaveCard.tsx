// Time & Leave card: current pay period, Annual/Sick/Comp balances, 240-hr cap mini-chart, link to /time-leave.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import {
  formatHours,
  formatShortDate,
  loadTimeLeaveCardSummary,
  type TimeLeaveCardSummary,
} from '@/lib/timeLeave';

export default function TimeLeaveCard() {
  const [summary, setSummary] = useState<TimeLeaveCardSummary>({
    ready: false,
    currentPp: null,
    yearEndPp: null,
    carryoverCap: 240,
    sparkline: [],
  });

  useEffect(() => {
    loadTimeLeaveCardSummary()
      .then(setSummary)
      .catch(() => {});
  }, []);

  const pp = summary.currentPp;
  const cap = summary.carryoverCap || 240;
  const alPct = pp ? Math.min(100, Math.round((pp.al_balance / cap) * 100)) : 0;
  const slMonths = pp ? ((pp.sl_balance / 2087) * 12).toFixed(1) : null;

  // Mini SVG sparkline coordinates
  const pts = summary.sparkline;
  const svgW = 240;
  const svgH = 44;
  const maxVal = Math.max(cap + 30, ...pts.map((d) => d.al), 260);
  const minVal = Math.max(0, Math.min(...pts.map((d) => d.al), 140) - 20);
  const yFor = (v: number) =>
    svgH - 4 - ((v - minVal) / Math.max(1, maxVal - minVal)) * (svgH - 8);
  const xFor = (i: number) =>
    pts.length <= 1 ? svgW / 2 : 6 + (i / (pts.length - 1)) * (svgW - 12);
  const polyPoints = pts
    .map((d, i) => `${xFor(i).toFixed(1)},${yFor(d.al).toFixed(1)}`)
    .join(' ');
  const capY = yFor(cap);

  return (
    <Card accent="teal">
      <div className="flex items-start justify-between gap-2">
        <CardTitle icon="🗓️" accent="teal">
          <Link href="/time-leave" className="font-semibold hover:underline">
            Time &amp; Leave
          </Link>
        </CardTitle>
        {pp && (
          <span className="rounded-full border border-teal-400/30 bg-teal-500/15 px-2 py-0.5 text-[11px] font-medium text-teal-200 whitespace-nowrap">
            PP {pp.pp_number} · {formatShortDate(pp.begin_date)}
          </span>
        )}
      </div>

      {summary.ready && pp ? (
        <div className="mt-3 space-y-3">
          {/* Primary balances */}
          <div className="grid grid-cols-3 gap-2 text-sm">
            <div>
              <div className="text-[11px] text-slate-400">Annual</div>
              <div
                className={`text-lg font-bold ${
                  pp.over_cap ? 'text-rose-300' : 'text-amber-200'
                }`}
              >
                {formatHours(pp.al_balance)}h
              </div>
              <div className="text-[10px] text-slate-400">of {cap}h cap</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Sick</div>
              <div className="text-lg font-bold text-teal-200">
                {formatHours(pp.sl_balance)}h
              </div>
              <div className="text-[10px] text-slate-400">
                {slMonths} mo FERS
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Comp / Cr</div>
              <div className="text-lg font-bold text-sky-200">
                {formatHours(pp.cr_balance)}
                <span className="text-xs font-normal text-slate-400">
                  /{formatHours(pp.ch_balance)}h
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                {summary.yearEndPp
                  ? `LY end ${formatHours(summary.yearEndPp.al_balance)}h`
                  : 'balances'}
              </div>
            </div>
          </div>

          {/* 240h Cap progress bar */}
          <div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all ${
                  pp.over_cap ? 'bg-rose-400' : 'bg-teal-400'
                }`}
                style={{ width: `${alPct}%` }}
              />
            </div>
          </div>

          {/* Mini 240-cap sparkline */}
          {pts.length >= 2 && (
            <div className="rounded-lg border border-white/10 bg-slate-950/40 px-2 py-1.5">
              <div className="mb-0.5 flex items-center justify-between text-[10px] text-slate-400">
                <span>AL trajectory</span>
                <span className="text-rose-300/90">--- {cap}h cap</span>
              </div>
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-11 w-full overflow-visible"
                aria-label="Annual Leave balance trend against 240-hour cap"
              >
                <line
                  x1={0}
                  y1={capY}
                  x2={svgW}
                  y2={capY}
                  stroke="#fb7185"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity={0.75}
                />
                <polyline
                  fill="none"
                  stroke="#2dd4bf"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polyPoints}
                />
                {pts.map((d, i) =>
                  d.isCurrent ? (
                    <circle
                      key={i}
                      cx={xFor(i)}
                      cy={yFor(d.al)}
                      r="3.2"
                      fill="#fbbf24"
                      stroke="#0f172a"
                      strokeWidth="1.2"
                    />
                  ) : null,
                )}
              </svg>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 text-sm text-slate-400">Loading balances…</div>
      )}

      <Link
        href="/time-leave"
        className="mt-3 inline-block text-sm text-teal-300 hover:underline"
      >
        Open Time &amp; Leave →
      </Link>
    </Card>
  );
}
