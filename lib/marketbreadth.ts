// Data for API route /api/markets/breadth: true MMFI (INDEX:MMFI, "Percent of Stocks Above 50-Day Average"),
// read from the daily bar embedded in TradingView's public symbol page (cached 15 minutes).
import { type SourceResult } from '@/lib/ma30w';

const TV_URL = 'https://www.tradingview.com/symbols/INDEX-MMFI/';
// Breadth older than this many days (by its daily bar date) is treated as stale
const STALE_AFTER_DAYS = 4;

function fail(message: string, status = 502): SourceResult<never> {
  return { ok: false, error: message, status };
}

export async function getBreadth(): Promise<
  SourceResult<Record<string, unknown>>
> {
  let html: string;
  let sourceDate: string | null = null;
  try {
    const res = await fetch(TV_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      next: { revalidate: 900 },
    });
    if (!res.ok) return fail(`TradingView returned HTTP ${res.status}`);
    sourceDate = res.headers.get('date');
    html = await res.text();
  } catch (err) {
    console.error('breadth: TradingView fetch failed', err);
    return fail('Could not reach TradingView');
  }

  // The page embeds "daily_bar":{"close":"31.81",...,"time":"1796947200",...}
  const block = html.match(/"daily_bar":\{[^}]*\}/)?.[0];
  if (!block)
    return fail('TradingView page did not include MMFI daily bar data');
  const close = Number(block.match(/"close":"?([0-9.]+)"?/)?.[1]);
  const time = Number(block.match(/"time":"?([0-9]+)"?/)?.[1]);
  if (!Number.isFinite(close) || close < 0 || close > 100) {
    return fail('TradingView returned an invalid MMFI value');
  }
  if (!Number.isFinite(time) || time <= 0) {
    return fail('TradingView returned no date for the MMFI value');
  }

  // Daily bar time is midnight UTC of the trading day
  const asOf = new Date(time * 1000).toISOString().slice(0, 10);
  const ageDays = (Date.now() - time * 1000) / 86400000;

  return {
    ok: true,
    data: {
      value: close,
      asOf,
      stale: ageDays > STALE_AFTER_DAYS + 1, // +1 so the bar day itself counts fully
      source: 'TradingView (INDEX:MMFI)',
      fetchedAt:
        sourceDate && !Number.isNaN(Date.parse(sourceDate))
          ? new Date(sourceDate).toISOString()
          : new Date().toISOString(),
    },
  };
}
