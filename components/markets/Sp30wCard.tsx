// Live "S&P 500 vs 30-week MA" indicator card for the Markets page (normal, non-inverse rule).
'use client';

import Ma30wCard from '@/components/markets/Ma30wCard';
import type { IndicatorGroup } from '@/components/markets/LiveIndicatorStatus';

export default function Sp30wCard({
  weight = 1,
  group,
}: {
  weight?: number;
  group: IndicatorGroup;
}) {
  return (
    <Ma30wCard
      weight={weight}
      group={group}
      id="sp30w"
      apiPath="/api/markets/sp30w"
      title="S&P 500 vs 30-week MA"
      icon="📈"
      detailName="The S&P 500"
    />
  );
}
