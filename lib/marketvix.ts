// Data for API route /api/markets/vix: VIX (^VIX) live level vs the most recent completed week's final close
// ("last Friday's close"), from Yahoo Finance daily bars (cached 15 minutes).
import { type SourceResult } from '@/lib/ma30w';
import { currentWeekInProgress, mondayOf, nyParts } from '@/lib/marketWeeks';

const YAHOO_URL =
  'https://query1.finance.yahoo.com/v8/finance/chart/%5EVIX?interval=1d&range=1mo';

function fail(message: string, status = 502): SourceResult<never> {
  return { ok: false, error: message, status };
}

export async function getVix(): Promise<SourceResult<Record<string, unknown>>> {
  let data: {
    chart?: {
      result?: {
        meta?: { regularMarketPrice?: number; regularMarketTime?: number };
        timestamp?: number[];
        indicators?: { quote?: { close?: (number | null)[] }[] };
      }[];
      error?: { description?: string } | null;
    };
  };
  let yahooDate: string | null = null;
  try {
    // Same Yahoo chart endpoint and fetch style as /api/stocks (cached 15 minutes)
    const res = await fetch(YAHOO_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: 900 },
    });
    yahooDate = res.headers.get('date');
    if (!res.ok) return fail(`Yahoo Finance returned HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    console.error('vix: Yahoo fetch failed', err);
    return fail('Could not reach Yahoo Finance');
  }

  const result = data.chart?.result?.[0];
  if (!result) {
    return fail(
      `Yahoo Finance returned no data${data.chart?.error?.description ? `: ${data.chart.error.description}` : ''}`,
    );
  }
  const meta = result.meta ?? {};
  const level = meta.regularMarketPrice;
  if (typeof level !== 'number' || !Number.isFinite(level)) {
    return fail('Yahoo Finance returned no current VIX level');
  }

  // Daily closes keyed by their New York date (later bars on the same date win)
  const timestamps = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];
  const days = new Map<string, number>();
  timestamps.forEach((t, i) => {
    const c = closes[i];
    if (typeof c !== 'number' || !Number.isFinite(c)) return;
    days.set(nyParts(new Date(t * 1000)).date, c);
  });

  // Keep only days in completed weeks: drop the current week while it is still in progress, and
  // never use a week later than the current one. The latest remaining day is the last trading day
  // of the most recent completed week (Friday, or the last trading day in a holiday week).
  const currentMonday = mondayOf(nyParts(new Date()).date);
  const inProgress = currentWeekInProgress();
  const completed = [...days.entries()]
    .filter(([date]) => {
      const monday = mondayOf(date);
      if (monday > currentMonday) return false;
      if (monday === currentMonday && inProgress) return false;
      return true;
    })
    .sort(([a], [b]) => (a < b ? -1 : 1));

  if (completed.length === 0) {
    return fail('Yahoo Finance returned no completed weekly VIX close');
  }
  const [lastWeekCloseDate, lastWeekClose] = completed[completed.length - 1];
  const changeVsLastWeek = level - lastWeekClose;
  const pctChange = (changeVsLastWeek / lastWeekClose) * 100;
  if (![lastWeekClose, changeVsLastWeek, pctChange].every(Number.isFinite)) {
    return fail('Yahoo Finance VIX data produced invalid values');
  }

  const updatedAt =
    typeof meta.regularMarketTime === 'number'
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : null;

  return {
    ok: true,
    data: {
      level,
      lastWeekClose,
      lastWeekCloseDate,
      changeVsLastWeek,
      pctChange,
      updatedAt,
      // When Yahoo was fetched. The Date header is kept on cache hits, so this stays the real fetch time.
      fetchedAt:
        yahooDate && !Number.isNaN(Date.parse(yahooDate))
          ? new Date(yahooDate).toISOString()
          : new Date().toISOString(),
    },
  };
}
