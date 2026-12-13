// Live "S&P 500 RSI (14-day)" indicator card for the Markets page. Reads /api/markets/rsi and keeps
// the last good result in localStorage so it can still be shown (dimmed) if Yahoo Finance fails.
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

type Rsi = {
  rsi: number;
  prevRsi: number;
  change: number;
  asOfDate: string;
  prevDate: string;
  price: number;
  updatedAt: string | null;
  fetchedAt: string;
};

// Unique id this card reports its status under for its group's summary
const LIVE_ID = 'rsi14';
const STORAGE_KEY = 'markets-rsi14-last-good';
const MT = 'America/Denver';

// RSI status rule (Johnny may want to change this). Low RSI (oversold) is read as bullish.
//   Bullish: RSI < 30 (oversold)
//   Neutral: 30 <= RSI <= 70 (normal)
//   Bearish: RSI > 70 (overbought)
const RSI_STATUS_LEVELS = {
  bullishBelow: 30,
  bearishAbove: 70,
};

function statusFor(value: number): Status {
  if (value < RSI_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (value > RSI_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

const VALUE_CLS: Record<Status, string> = {
  Bullish: 'text-green-400',
  Neutral: 'text-slate-200',
  Bearish: 'text-red-400',
};

const LABEL: Record<Status, string> = {
  Bullish: 'Oversold',
  Neutral: 'Normal',
  Bearish: 'Overbought',
};

const RANGE_TEXT: Record<Status, string> = {
  Bullish: 'in oversold territory',
  Neutral: 'in the normal range',
  Bearish: 'in overbought territory',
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

function isRsi(x: unknown): x is Rsi {
  const d = x as Rsi;
  return (
    !!d &&
    [d.rsi, d.prevRsi, d.change].every(
      (v) => typeof v === 'number' && Number.isFinite(v),
    ) &&
    typeof d.asOfDate === 'string' &&
    typeof d.fetchedAt === 'string'
  );
}

export default function RsiCard({
  weight = 1,
  group,
}: {
  weight?: number;
  group: IndicatorGroup;
}) {
  const [data, setData] = useState<Rsi | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/markets/rsi');
        const json = await res.json();
        if (!res.ok || !isRsi(json)) throw new Error(json?.error ?? 'Bad data');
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
        console.error('S&P 500 RSI failed to load', err);
        if (cancelled) return;
        setFailed(true);
        // Fall back to the last good result saved in this browser
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          const parsed = saved ? JSON.parse(saved) : null;
          if (isRsi(parsed)) {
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

  const status = data ? statusFor(data.rsi) : null;
  // Report to the summary only when freshly loaded; loading, errors, and dimmed last-good data report null (skipped)
  const reported = !loading && !failed && !stale && data ? status : null;
  const detail =
    data && status
      ? `The S&P 500's 14-day RSI is ${data.rsi.toFixed(1)}, ${RANGE_TEXT[status]}.`
      : '';
  useReportLiveStatus(LIVE_ID, group, reported, weight, detail);

  // Top bar matches the displayed result; gray while loading or in an error/last-good state
  const barAccent =
    !loading && !failed && !stale && status
      ? STATUS_COLORS[status].bar
      : INACTIVE_BAR;
  const dimmed = stale || failed;
  const changeUp = data ? data.change > 0 : false;
  const changeDown = data ? data.change < 0 : false;

  return (
    <Card accent="green" barAccent={barAccent} className="!p-4 @container">
      <div className="flex justify-between items-start gap-2 mb-2">
        <CardTitle icon="📊" accent="green">
          <span className="text-sm font-semibold leading-tight">
            S&P 500 RSI (14-day)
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
            <div className="text-xs opacity-60">RSI (14)</div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`text-xl font-bold ${
                  dimmed ? 'text-slate-300' : VALUE_CLS[status]
                }`}
              >
                {data.rsi.toFixed(1)}
              </span>
              <span className="text-xs opacity-70">{LABEL[status]}</span>
            </div>
          </div>
          <p className="mt-2 text-xs opacity-70">
            vs previous day: {changeUp ? '+' : changeDown ? '−' : ''}
            {Math.abs(data.change).toFixed(1)} (was {data.prevRsi.toFixed(1)})
          </p>
          <p className="mt-1 text-[11px] opacity-50">
            As of {formatDay(data.asOfDate)} · daily closes, Wilder 14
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
