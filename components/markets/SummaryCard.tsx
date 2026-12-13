// Overall Market Health summary card. Its top bar follows the headline band's color (gray while
// waiting on live indicators); the icon tile keeps the page's green accent.
'use client';

import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { useLiveSummary } from '@/components/markets/LiveIndicatorStatus';
import { bandForScore, INACTIVE_BAR } from '@/components/markets/statusColors';
import LiveSummaryHeadline from '@/components/markets/LiveSummaryHeadline';
import LiveSummaryTiles from '@/components/markets/LiveSummaryTiles';

export default function SummaryCard() {
  const { score } = useLiveSummary();
  const band = bandForScore(score);
  return (
    <Card accent="green" barAccent={band ? band.bar : INACTIVE_BAR}>
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <CardTitle icon="🩺" accent="green">
          <span className="font-semibold">Overall Market Health</span>
        </CardTitle>
      </div>
      {/* Live headline (from the health score) and paragraph (from the live cards) */}
      <LiveSummaryHeadline />
      <LiveSummaryTiles />
    </Card>
  );
}
