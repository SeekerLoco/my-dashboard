// Generic live "<name> vs 30-week MA" indicator card for the Markets page. Reads a 30-week MA API route
// (lib/ma30w.ts) and keeps the last good result in localStorage so it can still be shown (dimmed) if
// Yahoo Finance fails. With inverse=true the status rule is flipped (e.g. SKOR credit).
'use client';

import { useEffect, useState } from 'react';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { INACTIVE_BAR, STATUS_COLORS } from '@/components/markets/statusColors';
import {
  useReportLiveStatus,
  type IndicatorGroup,
} from '@/components/markets/LiveIndicatorStatus';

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

const MT = 'America/Denver';

// Status rule (Johnny may want to change this):
//   Normal (e.g. S&P 500):
//     Bullish = price above the 30-week MA AND the MA is Rising
//     Bearish = price below the 30-week MA AND the MA is Falling
//   Inverse (e.g. SKOR, a credit/bond ETF: strength there signals risk-off):
//     Bullish = price below the 30-week MA AND the MA is Falling
//     Bearish = price above the 30-week MA AND the MA is Rising
//   Either way: Neutral = anything mixed
function statusFor(d: Sp30w, inverse: boolean): Status {
  const aboveRising = d.price > d.sma30 && d.slope === 'Rising';
  const belowFalling = d.price < d.sma30 && d.slope === 'Falling';
  if (inverse) {
    if (belowFalling) return 'Bullish';
    if (aboveRising) return 'Bearish';
  } else {
    if (aboveRising) return 'Bullish';
    if (belowFalling) return 'Bearish';
  }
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

export type Ma30wCardProps = {
  weight?: number;
  // Which summary group this card counts toward (Trend or Reversal potential)
  group: IndicatorGroup;
  // Unique id this card reports its status under for its group's summary
  id: string;
  // API route returning the 30-week MA JSON (see lib/ma30w.ts)
  apiPath: string;
  title: string;
  icon: string;
  // Name used in the summary paragraph detail, e.g. "The S&P 500" or "SKOR"
  detailName: string;
  // Inverse indicator: below & falling is Bullish, above & rising is Bearish
  inverse?: boolean;
};

export default function Ma30wCard({
  weight = 1,
  group,
  id,
  apiPath,
  title,
  icon,
  detailName,
  inverse = false,
}: Ma30wCardProps) {
  const STORAGE_KEY = `markets-${id}-last-good`;
  const [data, setData] = useState<Sp30w | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiPath);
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
        console.error(`${title} failed to load`, err);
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
  }, [apiPath, STORAGE_KEY, title]);

  const status = data ? statusFor(data, inverse) : null;
  // Report to the summary only when freshly loaded; loading, errors, and dimmed last-good data report null (skipped)
  const reported = !loading && !failed && !stale && data ? status : null;
  const detail = data
    ? `${detailName} is ${Math.abs(data.pctVsSma).toFixed(1)}% ${
        data.pctVsSma < 0 ? 'below' : data.pctVsSma > 0 ? 'above' : 'at'
      } its 30-week average, and the average is ${
        data.slope === 'Rising'
          ? 'rising'
          : data.slope === 'Falling'
            ? 'falling'
            : 'flat'
      }.`
    : '';
  useReportLiveStatus(id, group, reported, weight, detail);
  const above = data ? data.pointsVsSma >= 0 : false;
  // Text colors: green = good for the market. Inverse cards (SKOR) flip them, so below/falling is green.
  const GOOD = 'text-green-400';
  const BAD = 'text-red-400';
  const pctCls = above !== inverse ? GOOD : BAD;
  const slopeCls =
    data?.slope === 'Rising'
      ? inverse
        ? BAD
        : GOOD
      : data?.slope === 'Falling'
        ? inverse
          ? GOOD
          : BAD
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
        <CardTitle icon={icon} accent="green">
          <span className="text-sm font-semibold leading-tight">{title}</span>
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
              <div className={`text-xl font-bold ${pctCls}`}>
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
          {inverse && (
            <p className="mt-1 text-[11px] opacity-50">
              Inverse: below &amp; falling is bullish
            </p>
          )}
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
