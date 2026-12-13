// Markets card: index/commodity quotes with sparklines, refreshed every 2 hours.
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import StatusPill from '@/components/StatusPill';
import CardFooter from '@/components/CardFooter';
import IconButton from '@/components/IconButton';
import Sparkline from '@/components/charts/Sparkline';
import { bandForScore } from '@/components/markets/statusColors';

type StockQuote = {
  name: string;
  price: number;
  change: number;
  changePercent: number;
  history: number[];
};

type GroupScore = { score: number | null; band: string | null };
type Scores = { trend: GroupScore; capitulation: GroupScore };

// One group score line on the home card, e.g. "Trend Score 56 · Mixed", linking to /markets.
// Band text is colored like the /markets headline pills.
function ScoreLine({
  label,
  data,
}: {
  label: string;
  data: GroupScore | null;
}) {
  const band = data ? bandForScore(data.score) : null;
  return (
    <Link href="/markets" className="hover:underline">
      {label}{' '}
      {data == null || data.score == null ? (
        <span className="opacity-70">—</span>
      ) : (
        <>
          <span className="font-semibold text-slate-200">{data.score}</span>
          {band && (
            <>
              {' · '}
              <span
                className={band.pill
                  .split(' ')
                  .find((c) => c.startsWith('text-'))}
              >
                {band.label}
              </span>
            </>
          )}
        </>
      )}
    </Link>
  );
}

export default function MarketsCard() {
  const [stocks, setStocks] = useState<StockQuote[]>([]);
  const [stocksUpdatedAt, setStocksUpdatedAt] = useState<string | null>(null);
  const [scores, setScores] = useState<Scores | null>(null);
  const [scoresLoading, setScoresLoading] = useState(true);

  // Reads /api/markets/summary, which uses the same groups, weights, and rules as /markets
  async function fetchScores() {
    try {
      const res = await fetch('/api/markets/summary');
      const data = await res.json();
      if (!res.ok || !data?.trend || !data?.capitulation)
        throw new Error(data?.error ?? 'Bad data');
      setScores({ trend: data.trend, capitulation: data.capitulation });
    } catch (err) {
      console.error('Failed to load market scores', err);
      setScores(null);
    } finally {
      setScoresLoading(false);
    }
  }

  // Reads our own API route /api/stocks (which pulls from Yahoo Finance)
  async function fetchStocks() {
    try {
      const res = await fetch('/api/stocks');
      const data = await res.json();
      setStocks(data.quotes);
      setStocksUpdatedAt(data.updatedAt);
    } catch (err) {
      console.error('Failed to load stocks', err);
    }
  }

  useEffect(() => {
    fetchStocks();
    fetchScores();
    const interval = setInterval(fetchStocks, 120 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card accent="green" className="sm:row-span-2">
      <div className="flex justify-between items-center mb-3">
        <CardTitle icon="📈" accent="green">
          <Link href="/markets" className="font-semibold hover:underline">
            Markets
          </Link>
        </CardTitle>
        <div className="flex items-center gap-2">
          <StatusPill label="Live" accent="green" live />
          <IconButton onClick={fetchStocks} title="Refresh">
            🔄
          </IconButton>
        </div>
      </div>

      {stocks.length === 0 ? (
        <div className="text-sm opacity-70">Loading...</div>
      ) : (
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center text-xs opacity-60">
            <span />
            <div className="flex items-center">
              <span className="text-right">Day</span>
              <span className="ml-2 w-[60px] text-center">5-day</span>
            </div>
          </div>
          {stocks.map((s) => (
            <div key={s.name} className="flex justify-between items-center">
              <span className="font-medium">{s.name}</span>
              <div className="flex items-center">
                <div className="text-right">
                  <div>
                    {s.price.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}
                  </div>
                  <div
                    className={
                      s.change >= 0 ? 'text-green-400' : 'text-red-400'
                    }
                  >
                    {s.change >= 0 ? '+' : ''}
                    {s.change.toFixed(2)} ({s.changePercent.toFixed(2)}%)
                  </div>
                </div>
                <Sparkline
                  data={s.history}
                  positive={
                    s.history.length < 2 ||
                    s.history[s.history.length - 1] >= s.history[0]
                  }
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {stocksUpdatedAt && (
        <CardFooter>
          Updated {new Date(stocksUpdatedAt).toLocaleTimeString()}
        </CardFooter>
      )}

      {/* Trend Score and Reversal Score (same as /markets), above the Finviz link */}
      <div
        className={`${stocksUpdatedAt ? 'mt-2' : 'mt-3'} flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-400`}
      >
        {scoresLoading ? (
          <span className="opacity-70">Trend Score — · Reversal Score —</span>
        ) : scores ? (
          <>
            <ScoreLine label="Trend Score" data={scores.trend} />
            <span aria-hidden className="opacity-50">
              ·
            </span>
            <ScoreLine label="Reversal Score" data={scores.capitulation} />
          </>
        ) : (
          <span className="opacity-60">scores unavailable</span>
        )}
      </div>

      {/* External link to Finviz futures, moved here from the card title */}
      <div className="mt-1 text-xs text-slate-400">
        <a
          href="https://finviz.com/futures"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          Futures (Finviz) ↗
        </a>
      </div>
    </Card>
  );
}
