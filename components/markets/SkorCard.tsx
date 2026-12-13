// Live "SKOR vs 30-week MA" indicator card for the Markets page. INVERSE indicator: below the
// 30-week MA and falling is Bullish; above and rising is Bearish.
'use client';

import Ma30wCard from '@/components/markets/Ma30wCard';

export default function SkorCard({ weight = 1 }: { weight?: number }) {
  return (
    <Ma30wCard
      weight={weight}
      id="skor30w"
      apiPath="/api/markets/skor30w"
      title="SKOR vs 30-week MA"
      icon="🏦"
      detailName="SKOR"
      inverse
    />
  );
}
