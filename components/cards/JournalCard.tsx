// Journal card: links to the /journal sub-page with live Today & Waiting For counts when Supabase tables are ready.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { loadJournalCardSummary } from '@/lib/journal';

export default function JournalCard() {
  const [summary, setSummary] = useState<{
    ready: boolean;
    todayOpen: number | null;
    waitingOpen: number | null;
  }>({ ready: false, todayOpen: null, waitingOpen: null });

  useEffect(() => {
    loadJournalCardSummary()
      .then(setSummary)
      .catch(() => {});
  }, []);

  return (
    <Card accent="blue">
      <CardTitle icon="📓" accent="blue">
        <Link href="/journal" className="font-semibold hover:underline">
          Journal
        </Link>
      </CardTitle>
      <div className="mt-3 flex gap-6 text-sm">
        <div>
          <div className="text-xs text-slate-400">Today open</div>
          <div className="text-lg font-bold">
            {summary.ready && summary.todayOpen !== null
              ? summary.todayOpen
              : '—'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Waiting For</div>
          <div className="text-lg font-bold">
            {summary.ready && summary.waitingOpen !== null
              ? summary.waitingOpen
              : '—'}
          </div>
        </div>
      </div>
      <Link
        href="/journal"
        className="mt-2 inline-block text-sm text-sky-300 hover:underline"
      >
        Open Journal →
      </Link>
    </Card>
  );
}
