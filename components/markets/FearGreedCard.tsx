// Live "CNN Fear & Greed Index" indicator card for the Markets page. Reads /api/markets/feargreed
// and keeps the last good result in localStorage so it can still be shown (dimmed) if CNN fails.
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

type FearGreed = {
  score: number;
  rating: string;
  timestamp: string;
  previousClose: number | null;
  change: number | null;
  fetchedAt: string;
};

// Unique id this card reports its status under for its group's summary
const LIVE_ID = 'feargreed';
const STORAGE_KEY = 'markets-feargreed-last-good';
const MT = 'America/Denver';

// Fear & Greed status rule (Johnny may want to change this). Contrarian: extreme fear is bullish.
//   Bullish: score < 25 (Extreme Fear)
//   Neutral: 25 <= score <= 75
//   Bearish: score > 75 (Extreme Greed)
const FEAR_GREED_STATUS_LEVELS = {
  bullishBelow: 25,
  bearishAbove: 75,
};

function statusFor(value: number): Status {
  if (value < FEAR_GREED_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (value > FEAR_GREED_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

const VALUE_CLS: Record<Status, string> = {
  Bullish: 'text-green-400',
  Neutral: 'text-slate-200',
  Bearish: 'text-red-400',
};

// "extreme fear" -> "Extreme Fear"
function titleCase(text: string) {
  return text.replace(/\b\w/g, (c) => c.toUpperCase());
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

// "Fri, Dec 11" for the reading's timestamp, in Mountain Time
function formatAsOf(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    timeZone: MT,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function isFearGreed(x: unknown): x is FearGreed {
  const d = x as FearGreed;
  return (
    !!d &&
    typeof d.score === 'number' &&
    Number.isFinite(d.score) &&
    typeof d.rating === 'string' &&
    typeof d.timestamp === 'string' &&
    typeof d.fetchedAt === 'string'
  );
}

export default function FearGreedCard({
  weight = 1,
  group,
}: {
  weight?: number;
  group: IndicatorGroup;
}) {
  const [data, setData] = useState<FearGreed | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/markets/feargreed');
        const json = await res.json();
        if (!res.ok || !isFearGreed(json))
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
        console.error('CNN Fear & Greed failed to load', err);
        if (cancelled) return;
        setFailed(true);
        // Fall back to the last good result saved in this browser
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          const parsed = saved ? JSON.parse(saved) : null;
          if (isFearGreed(parsed)) {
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

  // CNN's displayed score is rounded to a whole number; status uses the same rounded score so the
  // pill always matches the number shown
  const shown = data ? Math.round(data.score) : null;
  const status = shown == null ? null : statusFor(shown);
  const rating = data ? titleCase(data.rating) : '';
  // Report to the summary only when freshly loaded; loading, errors, and dimmed last-good data report null (skipped)
  const reported = !loading && !failed && !stale && data ? status : null;
  const detail =
    shown != null && data
      ? `CNN's Fear & Greed Index is ${shown}, ${data.rating.toLowerCase()}.`
      : '';
  useReportLiveStatus(LIVE_ID, group, reported, weight, detail);

  // Top bar matches the displayed result; gray while loading or in an error/last-good state
  const barAccent =
    !loading && !failed && !stale && status
      ? STATUS_COLORS[status].bar
      : INACTIVE_BAR;
  const dimmed = stale || failed;
  const change = data?.change ?? null;
  const changeUp = change != null && change > 0;
  const changeDown = change != null && change < 0;

  return (
    <Card accent="green" barAccent={barAccent} className="!p-4 @container">
      <div className="flex justify-between items-start gap-2 mb-2">
        <CardTitle icon="😨" accent="green">
          <span className="text-sm font-semibold leading-tight">
            CNN Fear &amp; Greed Index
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
      ) : data && status && shown != null ? (
        <div className={dimmed ? 'opacity-50' : ''}>
          <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
            <div className="text-xs opacity-60">Fear &amp; Greed score</div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`text-xl font-bold ${
                  dimmed ? 'text-slate-300' : VALUE_CLS[status]
                }`}
              >
                {shown}
              </span>
              <span className="text-xs opacity-70">{rating}</span>
            </div>
          </div>
          {change != null && data.previousClose != null && (
            <p className="mt-2 text-xs opacity-70">
              vs previous close: {changeUp ? '+' : changeDown ? '−' : ''}
              {Math.abs(change).toFixed(1)} (was{' '}
              {Math.round(data.previousClose)})
            </p>
          )}
          <p className="mt-1 text-[11px] opacity-50">
            As of {formatAsOf(data.timestamp)} · Source: CNN
          </p>
        </div>
      ) : (
        <div className="text-sm opacity-70">No data available</div>
      )}

      {/* Health status line (did the last CNN update succeed?) plus this card's weight */}
      <div className="mt-2 flex justify-between items-center gap-2 text-[11px]">
        <div>
          {!loading && (
            <>
              {failed ? (
                <span className="text-red-400">
                  ⚠ CNN error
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
