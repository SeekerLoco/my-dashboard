// Live "S&P 500 vs 30-week MA" indicator card for the Markets page. Reads /api/markets/sp30w and keeps
// the last good result in localStorage so it can still be shown (dimmed) if Yahoo Finance fails.
'use client';

import { useEffect, useState } from 'react';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { INACTIVE_BAR, STATUS_COLORS } from '@/components/markets/statusColors';
import { useReportLiveStatus } from '@/components/markets/LiveIndicatorStatus';

type Slope = 'Rising' | 'Falling' | 'Flat';
type Status = 'Bullish' | 'Neutral' | 'Bearish';

type Sp30w = {
  price: number;
  sma30: number;
  prevSma30: number;
  slope: Slope;
  pctVsSma: number;
  pointsVsSma: number;
  lastCompletedWeekEnding: string;
  updatedAt: string | null;
  fetchedAt: string;
};

// Unique id this card reports its status under for the Overall Market Health summary
const LIVE_ID = 'sp30w';
const STORAGE_KEY = 'markets-sp30w-last-good';
const MT = 'America/Denver';

// Status rule (Johnny may want to change this):
//   Bullish = price above the 30-week MA AND the MA is Rising
//   Bearish = price below the 30-week MA AND the MA is Falling
//   Neutral = anything else
function statusFor(d: Sp30w): Status {
  if (d.price > d.sma30 && d.slope === 'Rising') return 'Bullish';
  if (d.price < d.sma30 && d.slope === 'Falling') return 'Bearish';
  return 'Neutral';
}

function mtDateKey(d: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: MT,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

// "12:34 PM MT", adding the date (e.g. "Dec 11, 12:34 PM MT") if it isn't today in Mountain Time
function formatMT(iso: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString('en-US', {
    timeZone: MT,
    hour: 'numeric',
    minute: '2-digit',
  });
  const sameDay = mtDateKey(d) === mtDateKey(new Date());
  const date = sameDay
    ? ''
    : `${d.toLocaleDateString('en-US', { timeZone: MT, month: 'short', day: 'numeric' })}, `;
  return `${date}${time} MT`;
}

// "Fri Dec 11" from a YYYY-MM-DD date
function formatWeekEnding(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function isSp30w(x: unknown): x is Sp30w {
  const d = x as Sp30w;
  return (
    !!d &&
    [d.price, d.sma30, d.prevSma30, d.pctVsSma, d.pointsVsSma].every(
      (v) => typeof v === 'number' && Number.isFinite(v),
    ) &&
    typeof d.lastCompletedWeekEnding === 'string' &&
    typeof d.fetchedAt === 'string'
  );
}

export default function Sp30wCard({ weight = 1 }: { weight?: number }) {
  const [data, setData] = useState<Sp30w | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/markets/sp30w');
        const json = await res.json();
        if (!res.ok || !isSp30w(json))
          throw new Error(json?.error ?? 'Bad data');
        if (cancelled) return;
        setData(json);
        setFailed(false);
        setStale(false);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
        } catch {
          // localStorage unavailable: just skip saving
        }
      } catch (err) {
        console.error('S&P 500 vs 30-week MA failed to load', err);
        if (cancelled) return;
        setFailed(true);
        // Fall back to the last good result saved in this browser
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          const parsed = saved ? JSON.parse(saved) : null;
          if (isSp30w(parsed)) {
            setData(parsed);
            setStale(true);
          }
        } catch {
          // ignore unreadable saved data
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const status = data ? statusFor(data) : null;
  // Report to the summary only when freshly loaded; loading, errors, and dimmed last-good data report null (skipped)
  const reported = !loading && !failed && !stale && data ? status : null;
  const detail = data
    ? `The S&P 500 is ${Math.abs(data.pctVsSma).toFixed(1)}% ${
        data.pctVsSma < 0 ? 'below' : data.pctVsSma > 0 ? 'above' : 'at'
      } its 30-week average, and the average is ${
        data.slope === 'Rising'
          ? 'rising'
          : data.slope === 'Falling'
            ? 'falling'
            : 'flat'
      }.`
    : '';
  useReportLiveStatus(LIVE_ID, reported, weight, detail);
  const above = data ? data.pointsVsSma >= 0 : false;
  const slopeCls =
    data?.slope === 'Rising'
      ? 'text-green-400'
      : data?.slope === 'Falling'
        ? 'text-red-400'
        : 'text-slate-300';
  const slopeArrow =
    data?.slope === 'Rising' ? '▲' : data?.slope === 'Falling' ? '▼' : '▶';

  // Top bar matches the displayed result; gray while loading or in an error/last-good state
  const barAccent =
    !loading && !failed && !stale && status
      ? STATUS_COLORS[status].bar
      : INACTIVE_BAR;

  return (
    <Card accent="green" barAccent={barAccent} className="!p-4 @container">
      <div className="flex justify-between items-start gap-2 mb-2">
        <CardTitle icon="📈" accent="green">
          <span className="text-sm font-semibold leading-tight">
            S&P 500 vs 30-week MA
          </span>
        </CardTitle>
        {status && (
          <span
            className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium ${STATUS_COLORS[status].pill}`}
          >
            {status}
          </span>
        )}
      </div>

      {loading ? (
        <div className="text-sm opacity-60 animate-pulse">Loading…</div>
      ) : data ? (
        <div className={stale ? 'opacity-50' : ''}>
          {/* The two headline metrics: % vs the 30-week MA, and the MA slope */}
          <div className="grid grid-cols-1 @min-[17rem]:grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="text-xs opacity-60">vs 30-wk MA</div>
              <div
                className={`text-xl font-bold ${above ? 'text-green-400' : 'text-red-400'}`}
              >
                {data.pctVsSma < 0 ? '−' : '+'}
                {Math.abs(data.pctVsSma).toFixed(2)}%
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="text-xs opacity-60">30-wk MA slope</div>
              <div className={`text-xl font-bold ${slopeCls}`}>
                {slopeArrow} {data.slope}
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs opacity-70">
            MA from weekly closes through{' '}
            {formatWeekEnding(data.lastCompletedWeekEnding)}
          </p>
        </div>
      ) : (
        <div className="text-sm opacity-70">No data available</div>
      )}

      {/* Health status line (did the last Yahoo Finance update succeed?) plus this card's weight */}
      <div className="mt-2 flex justify-between items-center gap-2 text-[11px]">
        <div>
          {!loading && (
            <>
              {failed ? (
                <span className="text-red-400">
                  ⚠ Yahoo error
                  {stale && data && (
                    <span className="text-red-300/80">
                      {' '}
                      · showing last good data from {formatMT(data.fetchedAt)}
                    </span>
                  )}
                </span>
              ) : (
                data && (
                  <span className="text-green-400">
                    ✓ Updated {formatMT(data.fetchedAt)}
                  </span>
                )
              )}
            </>
          )}
        </div>
        <span
          className="ml-auto shrink-0 text-slate-400/80"
          title="How much this card counts toward the health score"
        >
          Weight {weight}×
        </span>
      </div>
    </Card>
  );
}
