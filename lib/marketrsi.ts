// Data for API route /api/markets/rsi: S&P 500 (^GSPC) 14-day RSI with Wilder's smoothing, from Yahoo Finance
// daily closes (cached 15 minutes). The latest price is used as the current day's bar, as charting
// platforms do during market hours.
import { type SourceResult } from '@/lib/ma30w';
import { nyParts } from '@/lib/marketWeeks';

const YAHOO_URL =
  'https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1d&range=1y';
const PERIOD = 14;

function fail(message: string, status = 502): SourceResult<never> {
  return { ok: false, error: message, status };
}

// Wilder's RSI series. Index i holds the RSI at close i (null before enough data).
function wilderRsi(closes: number[], period: number) {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  const rsi = (g: number, l: number) =>
    l === 0 ? (g === 0 ? 50 : 100) : 100 - 100 / (1 + g / l);
  out[period] = rsi(avgGain, avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(d, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = rsi(avgGain, avgLoss);
  }
  return out;
}

export async function getRsi(): Promise<SourceResult<Record<string, unknown>>> {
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
    const res = await fetch(YAHOO_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: 900 },
    });
    yahooDate = res.headers.get('date');
    if (!res.ok) return fail(`Yahoo Finance returned HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    console.error('rsi: Yahoo fetch failed', err);
    return fail('Could not reach Yahoo Finance');
  }

  const result = data.chart?.result?.[0];
  if (!result) {
    return fail(
      `Yahoo Finance returned no data${data.chart?.error?.description ? `: ${data.chart.error.description}` : ''}`,
    );
  }
  const meta = result.meta ?? {};
  const price = meta.regularMarketPrice;
  if (typeof price !== 'number' || !Number.isFinite(price)) {
    return fail('Yahoo Finance returned no current S&P 500 price');
  }

  // One close per New York trading date (later bars on the same date win)
  const timestamps = result.timestamp ?? [];
  const rawCloses = result.indicators?.quote?.[0]?.close ?? [];
  const days = new Map<string, number>();
  timestamps.forEach((t, i) => {
    const c = rawCloses[i];
    if (typeof c !== 'number' || !Number.isFinite(c)) return;
    days.set(nyParts(new Date(t * 1000)).date, c);
  });
  const ordered = [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  if (ordered.length === 0)
    return fail('Yahoo Finance returned no daily closes');

  // Use the latest price as the current day's bar: replace the last close if it is the same
  // trading day as the latest trade, otherwise append it as a new day.
  const tradeDay =
    typeof meta.regularMarketTime === 'number'
      ? nyParts(new Date(meta.regularMarketTime * 1000)).date
      : ordered[ordered.length - 1][0];
  if (tradeDay === ordered[ordered.length - 1][0]) {
    ordered[ordered.length - 1][1] = price;
  } else if (tradeDay > ordered[ordered.length - 1][0]) {
    ordered.push([tradeDay, price]);
  }

  const closes = ordered.map(([, c]) => c);
  if (closes.length < PERIOD + 2) {
    return fail(
      `Not enough daily closes from Yahoo Finance (got ${closes.length}, need ${PERIOD + 2})`,
    );
  }
  const series = wilderRsi(closes, PERIOD);
  const rsi = series[series.length - 1];
  const prevRsi = series[series.length - 2];
  if (
    typeof rsi !== 'number' ||
    typeof prevRsi !== 'number' ||
    !Number.isFinite(rsi) ||
    !Number.isFinite(prevRsi)
  ) {
    return fail('Yahoo Finance daily data produced invalid RSI values');
  }

  const updatedAt =
    typeof meta.regularMarketTime === 'number'
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : null;

  return {
    ok: true,
    data: {
      rsi,
      prevRsi,
      change: rsi - prevRsi,
      asOfDate: ordered[ordered.length - 1][0],
      prevDate: ordered[ordered.length - 2][0],
      price,
      updatedAt,
      fetchedAt:
        yahooDate && !Number.isNaN(Date.parse(yahooDate))
          ? new Date(yahooDate).toISOString()
          : new Date().toISOString(),
    },
  };
}
