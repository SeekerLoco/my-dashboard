// Live headline and paragraph of one group summary card on the Markets page, built from that
// group's live indicator cards' reported results.
'use client';

import {
  useLiveSummary,
  type IndicatorGroup,
} from '@/components/markets/LiveIndicatorStatus';
import { buildSummaryParagraph } from '@/components/markets/summaryParagraph';
import { bandForScore } from '@/components/markets/statusColors';

export default function LiveSummaryHeadline({
  group,
}: {
  group: IndicatorGroup;
}) {
  const { score, results } = useLiveSummary(group);
  const band = bandForScore(score);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="text-xl sm:text-2xl font-bold">
          {band ? band.label : 'Waiting on live indicators'}
        </span>
        {band && (
          <span
            className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium ${band.pill}`}
          >
            {score} / 100
          </span>
        )}
      </div>
      <p className="text-sm opacity-80">
        {buildSummaryParagraph(results, group)}
      </p>
    </>
  );
}
