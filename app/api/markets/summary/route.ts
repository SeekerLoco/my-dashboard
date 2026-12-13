// API route /api/markets/summary: the Trend and Capitulation (Reversal Score) group scores for the
// dashboard home Markets card. Uses the same data functions, groups, weights, status rules, and
// scoring as the /markets page (lib/marketIndicators.ts), so the scores match. Live indicators only;
// a source that fails (or MMFI data that is stale) is skipped, like a card that isn't reporting.
import { NextResponse } from 'next/server';
import { getMa30w, type Ma30wData } from '@/lib/ma30w';
import { getVix } from '@/lib/marketvix';
import { getBreadth } from '@/lib/marketbreadth';
import { getRsi } from '@/lib/marketrsi';
import { getFearGreed } from '@/lib/marketfeargreed';
import {
  MARKET_INDICATORS,
  fearGreedStatus,
  ma30wStatus,
  mmfiStatus,
  rsiStatus,
  vixScoreStatus,
  weightedScore,
  type IndicatorGroup,
  type IndicatorId,
  type IndicatorStatus,
} from '@/lib/marketIndicators';
import { bandForScore } from '@/components/markets/statusColors';

export type GroupSummary = {
  score: number | null;
  band: string | null;
  bullish: number;
  neutral: number;
  bearish: number;
  counted: number;
};

async function statuses(): Promise<
  Partial<Record<IndicatorId, IndicatorStatus>>
> {
  const [sp, skor, vix, mmfi, rsi, fg] = await Promise.all([
    getMa30w('^GSPC', 'S&P 500'),
    getMa30w('SKOR', 'SKOR'),
    getVix(),
    getBreadth(),
    getRsi(),
    getFearGreed(),
  ]);
  const out: Partial<Record<IndicatorId, IndicatorStatus>> = {};
  if (sp.ok) out.sp30w = ma30wStatus(sp.data as Ma30wData, false);
  if (skor.ok) out.skor30w = ma30wStatus(skor.data as Ma30wData, true);
  if (vix.ok) out.vix = vixScoreStatus(vix.data.level as number);
  if (mmfi.ok && !mmfi.data.stale)
    out.mmfi = mmfiStatus(mmfi.data.value as number);
  if (rsi.ok) out.rsi14 = rsiStatus(rsi.data.rsi as number);
  if (fg.ok) out.feargreed = fearGreedStatus(fg.data.score as number);
  return out;
}

function summarize(
  group: IndicatorGroup,
  found: Partial<Record<IndicatorId, IndicatorStatus>>,
): GroupSummary {
  const results = Object.values(MARKET_INDICATORS)
    .filter((c) => c.group === group && found[c.id] != null)
    .map((c) => ({ status: found[c.id] as IndicatorStatus, weight: c.weight }));
  const count = (s: IndicatorStatus) =>
    results.filter((r) => r.status === s).length;
  const score = weightedScore(results);
  return {
    score,
    band: bandForScore(score)?.label ?? null,
    bullish: count('Bullish'),
    neutral: count('Neutral'),
    bearish: count('Bearish'),
    counted: results.length,
  };
}

export async function GET() {
  const found = await statuses();
  return NextResponse.json({
    trend: summarize('trend', found),
    capitulation: summarize('capitulation', found),
    statuses: found,
  });
}
