// Markets page: "market health". A pinned page header and two group summary cards (Trend and
// Capitulation) sit above the indicator cards, which scroll on their own. Each indicator
// belongs to exactly one group, and each summary counts only its own group's live cards.
// Supabase is not used.
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import Sp30wCard from '@/components/markets/Sp30wCard';
import VixCard from '@/components/markets/VixCard';
import BreadthCard from '@/components/markets/BreadthCard';
import SkorCard from '@/components/markets/SkorCard';
import RsiCard from '@/components/markets/RsiCard';
import FearGreedCard from '@/components/markets/FearGreedCard';
import { LiveIndicatorStatusProvider } from '@/components/markets/LiveIndicatorStatus';
import { MARKET_INDICATORS as IND } from '@/lib/marketIndicators';
import SummaryCard from '@/components/markets/SummaryCard';
import { STATUS_COLORS } from '@/components/markets/statusColors';

type Status = 'Bullish' | 'Neutral' | 'Bearish';

function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium ${STATUS_COLORS[status].pill}`}
    >
      {status}
    </span>
  );
}

// Small "Example data" tag so placeholder content is never mistaken for real readings
function ExampleTag() {
  return (
    <span className="px-2 py-0.5 rounded-full border border-amber-400/30 bg-amber-500/10 text-amber-200 text-[11px] font-medium uppercase tracking-wide">
      Example data
    </span>
  );
}

type Indicator = {
  title: string;
  icon: string;
  value: string;
  status: Status;
  note: string;
};

// Example indicator readings (placeholder values only). Examples never count toward a score.
const TREND_EXAMPLES: Indicator[] = [
  {
    title: 'MACD',
    icon: '〰️',
    value: '+12.4',
    status: 'Bullish',
    note: 'MACD line is above its signal line.',
  },
  {
    title: '% of stocks above 50-day MA',
    icon: '🧮',
    value: '51%',
    status: 'Neutral',
    note: 'Breadth is roughly even between leaders and laggards.',
  },
];

function ExampleCard({ ind }: { ind: Indicator }) {
  return (
    <Card
      accent="green"
      barAccent={STATUS_COLORS[ind.status].bar}
      className="!p-4"
    >
      <div className="flex justify-between items-start gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle icon={ind.icon} accent="green">
            <span className="text-sm font-semibold leading-tight">
              {ind.title}
            </span>
          </CardTitle>
          <ExampleTag />
        </div>
        <StatusBadge status={ind.status} />
      </div>
      <div className="text-2xl font-bold">{ind.value}</div>
      <p className="mt-1 text-xs opacity-70">{ind.note}</p>
    </Card>
  );
}

function GroupHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-3">
      <h2 className="text-sm font-semibold opacity-80">{title}</h2>
      <p className="text-xs opacity-60">{description}</p>
    </div>
  );
}

const GRID =
  'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4';

export default function MarketsPage() {
  return (
    // Wide, tall screens: viewport-height column where the page itself never scrolls and only
    // the indicator cards do. Phones and short screens (e.g. landscape phones): the stacked
    // summary cards fill the screen, so the whole page scrolls normally instead.
    <LiveIndicatorStatusProvider>
      <main className="flex flex-col text-white p-4 sm:p-6 md:[@media(min-height:600px)]:h-dvh md:[@media(min-height:600px)]:overflow-hidden">
        <div className="shrink-0">
          <PageHeader title="Markets" icon="📈" accent="green" />
        </div>

        {/* Group summary cards: pinned together at the top, side by side (stacked on mobile) */}
        <div className="shrink-0 mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <SummaryCard group="trend" title="Trend" icon="📈" />
          <SummaryCard group="capitulation" title="Capitulation" icon="↩️" />
        </div>

        {/* Indicator cards: this is the only part that scrolls */}
        <section
          aria-label="Market indicators"
          className="md:[@media(min-height:600px)]:flex-1 md:[@media(min-height:600px)]:min-h-0 md:[@media(min-height:600px)]:overflow-y-auto md:[@media(min-height:600px)]:pr-1"
        >
          {/* Card weights and groups come from lib/marketIndicators.ts (edit there). Each card
              belongs to exactly one group. */}
          <GroupHeading
            title="Trend"
            description="Which way the market is heading."
          />
          <div className={`${GRID} mb-6`}>
            <Sp30wCard weight={IND.sp30w.weight} group={IND.sp30w.group} />
            <SkorCard weight={IND.skor30w.weight} group={IND.skor30w.group} />
            {TREND_EXAMPLES.map((ind) => (
              <ExampleCard key={ind.title} ind={ind} />
            ))}
          </div>

          <GroupHeading
            title="Capitulation"
            description="Whether the market is stretched enough to snap back."
          />
          <div className={`${GRID} pb-2`}>
            {/* Live cards in their previous relative order: VIX, MMFI, RSI */}
            <VixCard weight={IND.vix.weight} group={IND.vix.group} />
            <BreadthCard weight={IND.mmfi.weight} group={IND.mmfi.group} />
            <RsiCard weight={IND.rsi14.weight} group={IND.rsi14.group} />
            {/* Live CNN Fear & Greed card, after RSI */}
            <FearGreedCard
              weight={IND.feargreed.weight}
              group={IND.feargreed.group}
            />
          </div>
        </section>
      </main>
    </LiveIndicatorStatusProvider>
  );
}
