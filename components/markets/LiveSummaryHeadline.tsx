// Live headline and paragraph of the Overall Market Health summary card, built from the live
// indicator cards' reported results.
'use client';

import { useLiveSummary } from '@/components/markets/LiveIndicatorStatus';
import { buildSummaryParagraph } from '@/components/markets/summaryParagraph';

// Headline bands by health score (inclusive). Pill colors: red, light red/orange, gray, light green, green.
const SCORE_BANDS: { max: number; label: string; cls: string }[] = [
  {
    max: 20,
    label: 'Bearish',
    cls: 'bg-red-500/15 text-red-300 border-red-400/30',
  },
  {
    max: 40,
    label: 'Cautiously Bearish',
    cls: 'bg-orange-500/15 text-orange-200 border-orange-400/30',
  },
  {
    max: 60,
    label: 'Mixed',
    cls: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
  },
  {
    max: 80,
    label: 'Cautiously Bullish',
    cls: 'bg-lime-500/15 text-lime-200 border-lime-400/30',
  },
  {
    max: 100,
    label: 'Bullish',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  },
];

export default function LiveSummaryHeadline() {
  const { score, results } = useLiveSummary();
  const band =
    score == null ? null : (SCORE_BANDS.find((b) => score <= b.max) ?? null);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-xl sm:text-2xl font-bold">
          {band ? band.label : 'Waiting on live indicators'}
        </span>
        {band && (
          <span
            className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium ${band.cls}`}
          >
            {score} / 100
          </span>
        )}
      </div>
      <p className="text-sm opacity-80 max-w-3xl">
        {buildSummaryParagraph(results)}
      </p>
    </>
  );
}
