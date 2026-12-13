// One group summary card on the Markets page ("Trend" or "Reversal potential"). It counts only the
// live indicator cards in its own group. Its top bar follows the headline band's color (gray while
// waiting on live indicators); the icon tile keeps the page's green accent.
'use client';

import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import {
  useLiveSummary,
  type IndicatorGroup,
} from '@/components/markets/LiveIndicatorStatus';
import { bandForScore, INACTIVE_BAR } from '@/components/markets/statusColors';
import LiveSummaryHeadline from '@/components/markets/LiveSummaryHeadline';
import LiveSummaryTiles from '@/components/markets/LiveSummaryTiles';

export default function SummaryCard({
  group,
  title,
  icon,
}: {
  group: IndicatorGroup;
  title: string;
  icon: string;
}) {
  const { score } = useLiveSummary(group);
  const band = bandForScore(score);
  return (
    <Card accent="green" barAccent={band ? band.bar : INACTIVE_BAR}>
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <CardTitle icon={icon} accent="green">
          <span className="font-semibold">{title}</span>
        </CardTitle>
      </div>
      {/* Live headline (from the group score) and paragraph (from the group's live cards) */}
      <LiveSummaryHeadline group={group} />
      <LiveSummaryTiles group={group} />
    </Card>
  );
}
