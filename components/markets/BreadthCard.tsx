// Live "Market breadth (MMFI)" indicator card for the Markets page. Reads /api/markets/breadth
// (TradingView INDEX:MMFI) and keeps the last good result in localStorage so it can still be shown
// (dimmed) if TradingView fails or the data is stale.
'use client';

import { useEffect, useState } from 'react';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { INACTIVE_BAR, STATUS_COLORS } from '@/components/markets/statusColors';
import {
  useReportLiveStatus,
  type IndicatorGroup,
} from '@/components/markets/LiveIndicatorStatus';

type Status = 'Bullish' | 'Neutral' | 'Bearish';

type Breadth = {
  value: number;
  asOf: string;
  stale: boolean;
  source: string;
  fetchedAt: string;
};

// Unique id this card reports its status under for its group's summary
const LIVE_ID = 'mmfi';
const STORAGE_KEY = 'markets-mmfi-last-good';
const MT = 'America/Denver';

// MMFI status rule (Johnny may want to change this). Low breadth is a contrarian bullish signal.
//   Bullish: value < 30
//   Neutral: 30 <= value <= 70
//   Bearish: value > 70
const MMFI_STATUS_LEVELS = {
  bullishBelow: 30,
  bearishAbove: 70,
};

function statusFor(value: number): Status {
  if (value < MMFI_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (value > MMFI_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

const VALUE_CLS: Record<Status, string> = {
  Bullish: 'text-green-400',
  Neutral: 'text-slate-200',
  Bearish: 'text-red-400',
};

const RANGE_TEXT: Record<Status, string> = {
  Bullish: 'in the washed-out (bullish) range',
  Neutral: 'in the neutral range',
  Bearish: 'in the stretched (bearish) range',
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

function isBreadth(x: unknown): x is Breadth {
  const d = x as Breadth;
  return (
    !!d &&
    typeof d.value === 'number' &&
    Number.isFinite(d.value) &&
    typeof d.asOf === 'string' &&
    typeof d.fetchedAt === 'string'
  );
}

export default function BreadthCard({
  weight = 1,
  group,
}: {
  weight?: number;
  group: IndicatorGroup;
}) {
  const [data, setData] = useState<Breadth | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);
  const [staleSource, setStaleSource] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadSaved = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : null;
        if (isBreadth(parsed)) {
          setData(parsed);
          setStale(true);
        }
      } catch {
        // ignore unreadable saved data
      }
    };
    (async () => {
      try {
        const res = await fetch('/api/markets/breadth');
        const json = await res.json();
        if (!res.ok || !isBreadth(json))
          throw new Error(json?.error ?? 'Bad data');
        if (cancelled) return;
        if (json.stale) {
          // Source answered, but its latest value is too old: treat like an error
          setFailed(true);
          setStaleSource(true);
          setData(json);
          setStale(true);
          return;
        }
        setData(json);
        setFailed(false);
        setStale(false);
        setStaleSource(false);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
        } catch {
          // localStorage unavailable: just skip saving
        }
      } catch (err) {
        console.error('MMFI breadth failed to load', err);
        if (cancelled) return;
        setFailed(true);
        setStaleSource(false);
        // Fall back to the last good result saved in this browser
        loadSaved();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const status = data ? statusFor(data.value) : null;
  // Report to the summary only when freshly loaded; loading, errors, stale data, and dimmed last-good data report null (skipped)
  const reported = !loading && !failed && !stale && data ? status : null;
  const detail =
    data && status
      ? `Market breadth (MMFI) is ${data.value.toFixed(1)}%, ${RANGE_TEXT[status]}.`
      : '';
  useReportLiveStatus(LIVE_ID, group, reported, weight, detail);

  // Top bar matches the displayed result; gray while loading or in an error/stale/last-good state
  const barAccent =
    !loading && !failed && !stale && status
      ? STATUS_COLORS[status].bar
      : INACTIVE_BAR;
  const dimmed = stale || failed;

  return (
    <Card accent="green" barAccent={barAccent} className="!p-4 @container">
      <div className="flex justify-between items-start gap-2 mb-2">
        <CardTitle icon="🧭" accent="green">
          <span className="text-sm font-semibold leading-tight">
            Market breadth (MMFI)
          </span>
        </CardTitle>
        {status && !loading && (
          <span
            className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium ${
              dimmed ? STATUS_COLORS.Neutral.pill : STATUS_COLORS[status].pill
            }`}
          >
            {status}
          </span>
        )}
      </div>

      {loading ? (
        <div className="text-sm opacity-60 animate-pulse">Loading…</div>
      ) : data && status ? (
        <div className={dimmed ? 'opacity-50' : ''}>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="text-xs opacity-60">% above 50-day average</div>
            <div
              className={`text-xl font-bold ${
                dimmed ? 'text-slate-300' : VALUE_CLS[status]
              }`}
            >
              {data.value.toFixed(1)}%
            </div>
          </div>
          <p className="mt-2 text-xs opacity-70">
            As of {formatDay(data.asOf)} close
          </p>
          <p className="mt-1 text-[11px] opacity-50">
            Source: TradingView INDEX:MMFI (end of day)
          </p>
        </div>
      ) : (
        <div className="text-sm opacity-70">No data available</div>
      )}

      {/* Health status line (did the last TradingView update succeed?) plus this card's weight */}
      <div className="mt-2 flex justify-between items-center gap-2 text-[11px]">
        <div>
          {!loading && (
            <>
              {failed ? (
                <span className="text-red-400">
                  ⚠{' '}
                  {staleSource ? 'TradingView data stale' : 'TradingView error'}
                  {stale && data && (
                    <span className="text-red-300/80">
                      {' '}
                      · showing {staleSource ? 'stale' : 'last good'} data
                      {staleSource
                        ? ` as of ${formatDay(data.asOf)}`
                        : ` from ${formatMT(data.fetchedAt)}`}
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
