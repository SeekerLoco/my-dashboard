// Data for API route /api/markets/feargreed: CNN Fear & Greed Index, read from CNN's public data endpoint
// (cached 15 minutes). Returns the current score, CNN's rating, its timestamp, the previous close,
// and the change vs the previous close.
import { type SourceResult } from '@/lib/ma30w';

const CNN_URL =
  'https://production.dataviz.cnn.io/index/fearandgreed/graphdata';
// CNN rejects requests without a browser-like User-Agent and a cnn.com Referer/Origin
const CNN_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  Accept: 'application/json',
  Referer: 'https://www.cnn.com/',
  Origin: 'https://www.cnn.com',
};

function fail(message: string, status = 502): SourceResult<never> {
  return { ok: false, error: message, status };
}

function isScore(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 100;
}

export async function getFearGreed(): Promise<
  SourceResult<Record<string, unknown>>
> {
  let data: {
    fear_and_greed?: {
      score?: number;
      rating?: string;
      timestamp?: string;
      previous_close?: number;
    };
  };
  let cnnDate: string | null = null;
  try {
    const res = await fetch(CNN_URL, {
      headers: CNN_HEADERS,
      next: { revalidate: 900 },
    });
    cnnDate = res.headers.get('date');
    if (!res.ok) return fail(`CNN returned HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    console.error('feargreed: CNN fetch failed', err);
    return fail('Could not reach CNN');
  }

  const fg = data.fear_and_greed;
  if (!fg || !isScore(fg.score)) {
    return fail('CNN returned no valid Fear & Greed score');
  }
  const rating = typeof fg.rating === 'string' ? fg.rating.trim() : '';
  if (!rating) return fail('CNN returned no Fear & Greed rating');
  const ts = fg.timestamp ? Date.parse(fg.timestamp) : NaN;
  if (Number.isNaN(ts)) return fail('CNN returned no timestamp for the score');

  const previousClose = isScore(fg.previous_close) ? fg.previous_close : null;

  return {
    ok: true,
    data: {
      score: fg.score,
      rating,
      timestamp: new Date(ts).toISOString(),
      previousClose,
      change: previousClose == null ? null : fg.score - previousClose,
      fetchedAt:
        cnnDate && !Number.isNaN(Date.parse(cnnDate))
          ? new Date(cnnDate).toISOString()
          : new Date().toISOString(),
    },
  };
}
