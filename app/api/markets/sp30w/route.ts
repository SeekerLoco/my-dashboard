// API route /api/markets/sp30w: S&P 500 (^GSPC) live price vs its 30-week simple moving average,
// built from completed weekly closes only (Yahoo Finance chart endpoint, cached 15 minutes).
import { NextResponse } from 'next/server';

const YAHOO_URL =
  'https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?interval=1wk&range=2y';
const WEEKS = 30;
const NY = 'America/New_York';

type Slope = 'Rising' | 'Falling' | 'Flat';

// Calendar date (YYYY-MM-DD), weekday, and minutes since midnight in New York
function nyParts(d: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: NY,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday as string,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// Monday (YYYY-MM-DD) of the week containing a YYYY-MM-DD date
function mondayOf(date: string) {
  const dt = new Date(`${date}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
  return dt.toISOString().slice(0, 10);
}

function addDays(date: string, n: number) {
  const dt = new Date(`${date}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

function fail(message: string, status = 502) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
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
    console.error('sp30w: Yahoo fetch failed', err);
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
  const timestamps = result.timestamp ?? [];
  const closes = result.indicators?.quote?.[0]?.close ?? [];

  // One close per week, keyed by the Monday of that week (New York dates). Yahoo dates weekly bars
  // at the Monday start, but sometimes adds a duplicate/partial latest bar stamped with the latest
  // trade time; grouping by week keeps only the latest bar for each week.
  const weeks = new Map<string, number>();
  timestamps.forEach((t, i) => {
    const c = closes[i];
    if (typeof c !== 'number' || !Number.isFinite(c)) return;
    weeks.set(mondayOf(nyParts(new Date(t * 1000)).date), c);
  });

  // Drop the current week while its trading week is still in progress. The week is finished after
  // Friday 4:00 PM New York time, and on Saturday/Sunday the week that just ended counts as completed.
  const now = nyParts(new Date());
  const currentMonday = mondayOf(now.date);
  const isWeekend = now.weekday === 'Sat' || now.weekday === 'Sun';
  const fridayClosed = now.weekday === 'Fri' && now.minutes >= 16 * 60;
  if (!isWeekend && !fridayClosed) weeks.delete(currentMonday);
  // Never use a week later than the current one
  for (const k of weeks.keys()) if (k > currentMonday) weeks.delete(k);

  const ordered = [...weeks.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  if (ordered.length < WEEKS + 1) {
    return fail(
      `Not enough completed weekly closes from Yahoo Finance (got ${ordered.length}, need ${WEEKS + 1})`,
    );
  }

  const completed = ordered.map(([, c]) => c);
  const n = completed.length;
  const avg = (arr: number[]) => arr.reduce((s, x) => s + x, 0) / arr.length;
  const sma30 = avg(completed.slice(n - WEEKS));
  const prevSma30 = avg(completed.slice(n - WEEKS - 1, n - 1));
  const pctVsSma = ((price - sma30) / sma30) * 100;
  if (![sma30, prevSma30, pctVsSma].every(Number.isFinite)) {
    return fail('Yahoo Finance weekly data produced invalid values');
  }

  // Slope compares this week's SMA with last week's; exactly equal is Flat (no tolerance)
  const slope: Slope =
    sma30 > prevSma30 ? 'Rising' : sma30 < prevSma30 ? 'Falling' : 'Flat';

  // Week ending = Friday of the last completed week
  const lastCompletedWeekEnding = addDays(ordered[n - 1][0], 4);

  const updatedAt =
    typeof meta.regularMarketTime === 'number'
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : null;

  return NextResponse.json({
    price,
    sma30,
    prevSma30,
    slope,
    pctVsSma,
    pointsVsSma: price - sma30,
    lastCompletedWeekEnding,
    updatedAt,
    // When Yahoo was fetched. The Date header is kept on cache hits, so this stays the real fetch time.
    fetchedAt:
      yahooDate && !Number.isNaN(Date.parse(yahooDate))
        ? new Date(yahooDate).toISOString()
        : new Date().toISOString(),
  });
}
