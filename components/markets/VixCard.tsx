// Live "VIX" indicator card for the Markets page. Reads /api/markets/vix and keeps the last good
// result in localStorage so it can still be shown (dimmed) if Yahoo Finance fails.
'use client';

import { useEffect, useState } from 'react';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { INACTIVE_BAR, STATUS_COLORS } from '@/components/markets/statusColors';
import {
  useReportLiveStatus,
  type IndicatorGroup,
  type IndicatorStatus,
} from '@/components/markets/LiveIndicatorStatus';

// What the VIX card itself shows (Capitulation is VIX-specific)
type VixStatus = 'Bullish' | 'Neutral' | 'Bearish' | 'Capitulation';

type Vix = {
  level: number;
  lastWeekClose: number;
  lastWeekCloseDate: string;
  changeVsLastWeek: number;
  pctChange: number;
  updatedAt: string | null;
  fetchedAt: string;
};

// Unique id this card reports its status under for its group's summary
const LIVE_ID = 'vix';
const STORAGE_KEY = 'markets-vix-last-good';
const MT = 'America/Denver';

// VIX status rule (Johnny may want to change this). Based on the VIX level only; the weekly change
// is informational and does not affect the status.
//   Bullish:      level < 18
//   Neutral:      18 <= level <= 25
//   Bearish:      25 < level <= 35
//   Capitulation: level > 35
const VIX_STATUS_LEVELS = {
  bullishBelow: 18,
  bearishAbove: 25,
  capitulationAbove: 35,
};

function statusFor(level: number): VixStatus {
  if (level < VIX_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (level > VIX_STATUS_LEVELS.capitulationAbove) return 'Capitulation';
  if (level > VIX_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

// How each VIX display status counts in its group's summary.
// Capitulation COUNTS AS BULLISH (a contrarian signal). Change the mapping here if needed.
const VIX_SCORE_AS: Record<VixStatus, IndicatorStatus> = {
  Bullish: 'Bullish',
  Neutral: 'Neutral',
  Bearish: 'Bearish',
  Capitulation: 'Bullish',
};

const LEVEL_CLS: Record<VixStatus, string> = {
  Bullish: 'text-green-400',
  Neutral: 'text-slate-200',
  Bearish: 'text-red-400',
  Capitulation: 'text-purple-300',
};

const RANGE_TEXT: Record<VixStatus, string> = {
  Bullish: 'in the calm (bullish) range',
  Neutral: 'in the neutral range',
  Bearish: 'in the elevated (bearish) range',
  Capitulation: 'in capitulation territory (counted as bullish)',
};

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
function formatDay(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function isVix(x: unknown): x is Vix {
  const d = x as Vix;
  return (
    !!d &&
    [d.level, d.lastWeekClose, d.changeVsLastWeek, d.pctChange].every(
      (v) => typeof v === 'number' && Number.isFinite(v),
    ) &&
    typeof d.lastWeekCloseDate === 'string' &&
    typeof d.fetchedAt === 'string'
  );
}

export default function VixCard({
  weight = 1,
  group,
}: {
  weight?: number;
  group: IndicatorGroup;
}) {
  const [data, setData] = useState<Vix | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/markets/vix');
        const json = await res.json();
        if (!res.ok || !isVix(json)) throw new Error(json?.error ?? 'Bad data');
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
        console.error('VIX failed to load', err);
        if (cancelled) return;
        setFailed(true);
        // Fall back to the last good result saved in this browser
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          const parsed = saved ? JSON.parse(saved) : null;
          if (isVix(parsed)) {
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

  const status = data ? statusFor(data.level) : null; // display status
  const scoreStatus = status ? VIX_SCORE_AS[status] : null; // status used by the summary
  // Report to the summary only when freshly loaded; loading, errors, and dimmed last-good data report null (skipped)
  const reported = !loading && !failed && !stale && data ? scoreStatus : null;
  const detail =
    data && status
      ? `The VIX is ${data.level.toFixed(1)}, ${RANGE_TEXT[status]}, ${
          data.changeVsLastWeek < 0
            ? `down ${Math.abs(data.changeVsLastWeek).toFixed(2)} points`
            : data.changeVsLastWeek > 0
              ? `up ${data.changeVsLastWeek.toFixed(2)} points`
              : 'unchanged'
        } from last Friday.`
      : '';
  useReportLiveStatus(
    LIVE_ID,
    group,
    reported,
    weight,
    detail,
    status && status !== scoreStatus ? status : undefined,
  );

  const fell = data ? data.changeVsLastWeek < 0 : false;
  const rose = data ? data.changeVsLastWeek > 0 : false;
  // Falling VIX is good for the market (green); rising VIX is bad (red)
  const changeCls = fell
    ? 'text-green-400'
    : rose
      ? 'text-red-400'
      : 'text-slate-200';

  // Top bar matches the displayed result; gray while loading or in an error/last-good state
  const barAccent =
    !loading && !failed && !stale && status
      ? STATUS_COLORS[status].bar
      : INACTIVE_BAR;

  return (
    <Card accent="green" barAccent={barAccent} className="!p-4 @container">
      <div className="flex justify-between items-start gap-2 mb-2">
        <CardTitle icon="⚡" accent="green">
          <span className="text-sm font-semibold leading-tight">VIX</span>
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
      ) : data && status ? (
        <div className={stale ? 'opacity-50' : ''}>
          {/* The two headline metrics: VIX level, and change vs last Friday's close */}
          <div className="grid grid-cols-1 @min-[17rem]:grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="text-xs opacity-60">VIX level</div>
              <div className={`text-xl font-bold ${LEVEL_CLS[status]}`}>
                {data.level.toFixed(2)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="text-xs opacity-60">vs last Friday</div>
              <div className={`text-xl font-bold ${changeCls}`}>
                {fell ? '−' : rose ? '+' : ''}
                {Math.abs(data.changeVsLastWeek).toFixed(2)}{' '}
                <span className="text-sm font-semibold">
                  ({data.pctChange < 0 ? '−' : data.pctChange > 0 ? '+' : ''}
                  {Math.abs(data.pctChange).toFixed(2)}%)
                </span>
              </div>
            </div>
          </div>
          <p className="mt-2 text-xs opacity-70">
            Weekly change vs {formatDay(data.lastWeekCloseDate)} close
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
