// The four stat tiles on a group summary card on the Markets page: Bullish / Neutral / Bearish counts
// and the group's score (Trend Score / Reversal Score), computed only from live indicator cards that have reported a status.
'use client';

import {
  useLiveSummary,
  type IndicatorGroup,
} from '@/components/markets/LiveIndicatorStatus';

// Score tile label per group (edit here)
const SCORE_LABELS: Record<IndicatorGroup, string> = {
  trend: 'Trend Score',
  capitulation: 'Reversal Score',
};

export default function LiveSummaryTiles({ group }: { group: IndicatorGroup }) {
  const { bullish, neutral, bearish, counted, score } = useLiveSummary(group);
  const tiles = [
    { label: 'Bullish', value: String(bullish), cls: 'text-emerald-300' },
    { label: 'Neutral', value: String(neutral), cls: 'text-slate-300' },
    { label: 'Bearish', value: String(bearish), cls: 'text-red-300' },
    {
      label: SCORE_LABELS[group],
      value: score == null ? '—' : `${score} / 100`,
      cls: 'text-white',
    },
  ];
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4 gap-2">
        {tiles.map((t) => (
          <div
            key={t.label}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
          >
            <div className="text-xs opacity-60">{t.label}</div>
            <div className={`text-lg font-semibold ${t.cls}`}>{t.value}</div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 text-[11px] opacity-60">
        From {counted} live card{counted === 1 ? '' : 's'}
      </div>
    </div>
  );
}
