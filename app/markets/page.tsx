// Markets page: "market health" skeleton. A pinned page header and overall summary card sit above a
// grid of indicator cards that scrolls on its own. Everything shown is hard-coded example data for now;
// nothing is fetched and Supabase is not used.
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';

type Status = 'Bullish' | 'Neutral' | 'Bearish';

// Status pill colors: green / gray / red
const STATUS_CLS: Record<Status, string> = {
  Bullish: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
  Neutral: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
  Bearish: 'bg-red-500/15 text-red-300 border-red-400/30',
};

function StatusBadge({ status }: { status: Status }) {
  return (
    <span
      className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-medium ${STATUS_CLS[status]}`}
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

// Example overall summary (will later be built from the indicators below)
const SUMMARY = {
  status: 'Example: Cautiously Bullish',
  pill: 'Bullish' as Status,
  text: 'The S&P 500 is holding above its 40-week moving average and momentum is positive, though market breadth has narrowed a bit. Volatility is calm and credit (SKOR) is steady, which supports a constructive but not aggressive stance.',
  stats: [
    { label: 'Bullish', value: '6', cls: 'text-emerald-300' },
    { label: 'Neutral', value: '3', cls: 'text-slate-300' },
    { label: 'Bearish', value: '1', cls: 'text-red-300' },
    { label: 'Health score', value: '68 / 100', cls: 'text-white' },
  ],
};

type Indicator = {
  title: string;
  icon: string;
  value: string;
  status: Status;
  note: string;
};

// Example indicator readings (placeholder values only)
const INDICATORS: Indicator[] = [
  {
    title: 'S&P 500 vs 40-week MA',
    icon: '📈',
    value: '+4.2% above',
    status: 'Bullish',
    note: 'Index is above its 40-week average, and the average is rising.',
  },
  {
    title: 'RSI (14)',
    icon: '📊',
    value: '58.3',
    status: 'Bullish',
    note: 'Above 50, not yet overbought (70).',
  },
  {
    title: 'MACD',
    icon: '〰️',
    value: '+12.4',
    status: 'Bullish',
    note: 'MACD line is above its signal line.',
  },
  {
    title: 'Market breadth (MMFI)',
    icon: '🧭',
    value: '54%',
    status: 'Neutral',
    note: 'Just over half of stocks are above their 50-day average.',
  },
  {
    title: '% of stocks above 50-day MA',
    icon: '🧮',
    value: '51%',
    status: 'Neutral',
    note: 'Breadth is roughly even between leaders and laggards.',
  },
  {
    title: 'CNN Fear & Greed Index',
    icon: '😨',
    value: '62 · Greed',
    status: 'Neutral',
    note: 'Sentiment is leaning greedy but not at extremes.',
  },
  {
    title: 'VIX',
    icon: '⚡',
    value: '16.8',
    status: 'Bullish',
    note: 'Below 20, so the market expects calm conditions.',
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
  {
    title: 'SKOR (credit)',
    icon: '🏦',
    value: '$47.08',
    status: 'Bullish',
    note: 'Corporate credit is steady, with no signs of stress.',
  },
];

export default function MarketsPage() {
  return (
    // Viewport-height column: the page itself never scrolls; only the indicator grid does
    <main className="h-dvh overflow-hidden flex flex-col text-white p-4 sm:p-6">
      <div className="shrink-0">
        <PageHeader title="Markets" icon="📈" accent="green" />
      </div>

      {/* Summary card: always stays at the top */}
      <div className="shrink-0 mb-4">
        <Card accent="green">
          <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
            <CardTitle icon="🩺" accent="green">
              <span className="font-semibold">Overall Market Health</span>
            </CardTitle>
            <ExampleTag />
          </div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xl sm:text-2xl font-bold">
              {SUMMARY.status}
            </span>
            <StatusBadge status={SUMMARY.pill} />
          </div>
          <p className="text-sm opacity-80 max-w-3xl">{SUMMARY.text}</p>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SUMMARY.stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2"
              >
                <div className="text-xs opacity-60">{s.label}</div>
                <div className={`text-lg font-semibold ${s.cls}`}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Indicator cards: this is the only part that scrolls */}
      <section
        aria-label="Market indicators"
        className="flex-1 min-h-0 overflow-y-auto pr-1"
      >
        <div className="flex items-center gap-2 mb-3">
          <h2 className="text-sm font-semibold opacity-80">Indicators</h2>
          <ExampleTag />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-2">
          {INDICATORS.map((ind) => (
            <Card key={ind.title} accent="green" className="!p-4">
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
          ))}
        </div>
      </section>
    </main>
  );
}
