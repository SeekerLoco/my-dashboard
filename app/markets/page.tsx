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
import { LiveIndicatorStatusProvider } from '@/components/markets/LiveIndicatorStatus';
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
  {
    title: 'Gold',
    icon: '🥇',
    value: '$3,744',
    status: 'Bullish',
    note: 'Trending higher, near recent highs.',
  },
  {
    title: 'Silver',
    icon: '🥈',
    value: '$43.68',
    status: 'Neutral',
    note: 'Moving sideways after a strong run.',
  },
];

const CAPITULATION_EXAMPLES: Indicator[] = [
  {
    title: 'CNN Fear & Greed Index',
    icon: '😨',
    value: '62 · Greed',
    status: 'Neutral',
    note: 'Sentiment is leaning greedy but not at extremes.',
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
    // Viewport-height column: the page itself never scrolls; only the indicator cards do
    <LiveIndicatorStatusProvider>
      <main className="h-dvh overflow-hidden flex flex-col text-white p-4 sm:p-6">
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
          className="flex-1 min-h-0 overflow-y-auto pr-1"
        >
          {/* Card weights and groups: how much each live card counts, and which summary it counts
              toward (edit here). Each card belongs to exactly one group. */}
          <GroupHeading
            title="Trend"
            description="Which way the market is heading."
          />
          <div className={`${GRID} mb-6`}>
            <Sp30wCard weight={2} group="trend" />
            <SkorCard weight={2.5} group="trend" />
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
            <VixCard weight={1} group="capitulation" />
            <BreadthCard weight={2} group="capitulation" />
            <RsiCard weight={1} group="capitulation" />
            {CAPITULATION_EXAMPLES.map((ind) => (
              <ExampleCard key={ind.title} ind={ind} />
            ))}
          </div>
        </section>
      </main>
    </LiveIndicatorStatusProvider>
  );
}
