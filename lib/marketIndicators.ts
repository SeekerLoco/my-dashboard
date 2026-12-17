// ONE source of truth for the Markets indicators: each live indicator's id, summary group, weight,
// API route, and status rule. Used by the /markets page and its cards, and by the
// /api/markets/summary route that feeds the dashboard home Markets card, so both always agree.
// Edit groups and weights here.

export type IndicatorGroup = 'trend' | 'capitulation';
export type IndicatorStatus = 'Bullish' | 'Neutral' | 'Bearish';
export type VixStatus = IndicatorStatus | 'Capitulation';
export type Slope = 'Rising' | 'Falling' | 'Flat';

export type IndicatorId =
  'sp30w' | 'skor30w' | 'vix' | 'mmfi' | 'rsi14' | 'feargreed';

export type IndicatorConfig = {
  id: IndicatorId;
  group: IndicatorGroup;
  weight: number;
  route: string;
};

export const MARKET_INDICATORS: Record<IndicatorId, IndicatorConfig> = {
  sp30w: {
    id: 'sp30w',
    group: 'trend',
    weight: 2,
    route: '/api/markets/sp30w',
  },
  skor30w: {
    id: 'skor30w',
    group: 'trend',
    weight: 2.5,
    route: '/api/markets/skor30w',
  },
  vix: {
    id: 'vix',
    group: 'capitulation',
    weight: 1,
    route: '/api/markets/vix',
  },
  mmfi: {
    id: 'mmfi',
    group: 'capitulation',
    weight: 2,
    route: '/api/markets/breadth',
  },
  rsi14: {
    id: 'rsi14',
    group: 'capitulation',
    weight: 2,
    route: '/api/markets/rsi',
  },
  feargreed: {
    id: 'feargreed',
    group: 'capitulation',
    weight: 1,
    route: '/api/markets/feargreed',
  },
};

// Status points: how many points (out of 100) a live card's status contributes to its group score.
export const STATUS_POINTS: Record<IndicatorStatus, number> = {
  Bullish: 100,
  Neutral: 50,
  Bearish: 0,
};

// Weighted score = Σ(weight × status points) / Σ(weight), rounded; null when nothing counted
export function weightedScore(
  results: { status: IndicatorStatus; weight: number }[],
): number | null {
  const totalWeight = results.reduce((sum, r) => sum + r.weight, 0);
  if (results.length === 0 || totalWeight <= 0) return null;
  return Math.round(
    results.reduce((sum, r) => sum + r.weight * STATUS_POINTS[r.status], 0) /
      totalWeight,
  );
}

// ---- Status rules ----

// 30-week MA rule (Johnny may want to change this):
//   Normal (e.g. S&P 500):
//     Bullish = price above the 30-week MA AND the MA is Rising
//     Bearish = price below the 30-week MA AND the MA is Falling
//   Inverse (e.g. SKOR, a credit/bond ETF: strength there signals risk-off):
//     Bullish = price below the 30-week MA AND the MA is Falling
//     Bearish = price above the 30-week MA AND the MA is Rising
//   Either way: Neutral = anything mixed
export function ma30wStatus(
  d: { price: number; sma30: number; slope: Slope },
  inverse: boolean,
): IndicatorStatus {
  const aboveRising = d.price > d.sma30 && d.slope === 'Rising';
  const belowFalling = d.price < d.sma30 && d.slope === 'Falling';
  if (inverse) {
    if (belowFalling) return 'Bullish';
    if (aboveRising) return 'Bearish';
  } else {
    if (aboveRising) return 'Bullish';
    if (belowFalling) return 'Bearish';
  }
  return 'Neutral';
}

// VIX display status:
//   Bullish:      level < 18
//   Neutral:      18 <= level <= 25
//   Bearish:      25 < level <= 35
//   Capitulation: level > 35
export const VIX_STATUS_LEVELS = {
  bullishBelow: 18,
  bearishAbove: 25,
  capitulationAbove: 35,
};

export function vixDisplayStatus(level: number): VixStatus {
  if (level < VIX_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (level > VIX_STATUS_LEVELS.capitulationAbove) return 'Capitulation';
  if (level > VIX_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

// How each VIX display status counts in its group's summary.
// Capitulation COUNTS AS BULLISH (a contrarian signal). Change the mapping here if needed.
export const VIX_SCORE_AS: Record<VixStatus, IndicatorStatus> = {
  Bullish: 'Bullish',
  Neutral: 'Neutral',
  Bearish: 'Bearish',
  Capitulation: 'Bullish',
};

export function vixScoreStatus(level: number): IndicatorStatus {
  return VIX_SCORE_AS[vixDisplayStatus(level)];
}

// MMFI status rule (Johnny may want to change this). Low breadth is a contrarian bullish signal.
//   Bullish: value < 30
//   Neutral: 30 <= value <= 70
//   Bearish: value > 70
export const MMFI_STATUS_LEVELS = {
  bullishBelow: 30,
  bearishAbove: 70,
};

export function mmfiStatus(value: number): IndicatorStatus {
  if (value < MMFI_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (value > MMFI_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

// RSI status rule (Johnny may want to change this). Low RSI (oversold) is read as bullish.
//   Bullish: RSI < 30 (oversold)
//   Neutral: 30 <= RSI <= 70 (normal)
//   Bearish: RSI > 70 (overbought)
export const RSI_STATUS_LEVELS = {
  bullishBelow: 30,
  bearishAbove: 70,
};

export function rsiStatus(value: number): IndicatorStatus {
  if (value < RSI_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (value > RSI_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}

// Fear & Greed status rule (Johnny may want to change this). Contrarian: extreme fear is bullish.
// Uses CNN's displayed score rounded to a whole number, like the card.
//   Bullish: score < 25 (Extreme Fear)
//   Neutral: 25 <= score <= 75
//   Bearish: score > 75 (Extreme Greed)
export const FEAR_GREED_STATUS_LEVELS = {
  bullishBelow: 25,
  bearishAbove: 75,
};

export function fearGreedStatus(score: number): IndicatorStatus {
  const shown = Math.round(score);
  if (shown < FEAR_GREED_STATUS_LEVELS.bullishBelow) return 'Bullish';
  if (shown > FEAR_GREED_STATUS_LEVELS.bearishAbove) return 'Bearish';
  return 'Neutral';
}
