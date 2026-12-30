// Weight: line chart of body_metrics weight with a 7-day rolling average and waist on a second (right) axis,
// plus dashed target paths from each dated Weight/Waist benchmark (benchmarks table) to its goal on the target date,
// plus a form to log today's weight and/or waist (upsert on day).
'use client';

import { useState, useEffect, useCallback } from 'react';
import Field from '@/components/Field';
import { supabase } from '@/lib/supabase';
import { getLocalDateString } from '@/lib/dates';
import { addDays } from '@/lib/health';
import LineChart from '@/components/health/LineChart';
import {
  BUTTON,
  EmptyState,
  ErrorNote,
  INPUT,
  PanelTitle,
} from '@/components/health/ui';

type Metric = {
  day: string;
  weight_lb: number | null;
  waist_in: number | null;
};
type Benchmark = {
  name: string;
  goal_value: number | null;
  target_date: string | null;
  start_date: string | null;
};

// Dashed target path for a benchmark: from the latest measurement on or before its start date
// (or the first measurement) to the goal on the target date.
function targetPath(
  b: Benchmark,
  measured: { day: string; value: number }[],
): { day: string; value: number }[] | null {
  if (b.goal_value === null || !b.target_date) return null;
  const goal = { day: b.target_date, value: Number(b.goal_value) };
  const before = b.start_date
    ? measured.filter((m) => m.day <= b.start_date!)
    : [];
  const anchor = before.length ? before[before.length - 1] : measured[0];
  return anchor && anchor.day < goal.day ? [anchor, goal] : [goal];
}

export default function WeightPanel() {
  const today = getLocalDateString();
  const [rows, setRows] = useState<Metric[] | null>(null);
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([]);
  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reads Supabase table body_metrics
  const load = useCallback(async () => {
    const [m, b] = await Promise.all([
      supabase
        .from('body_metrics')
        .select('day, weight_lb, waist_in')
        .order('day'),
      // Active benchmarks only, same rule as the Benchmarks panel
      supabase
        .from('benchmarks')
        .select('name, goal_value, target_date, start_date')
        .or(`end_date.is.null,end_date.gte.${today}`)
        .not('target_date', 'is', null)
        .order('target_date'),
    ]);
    if (m.error) return setError(m.error.message);
    setRows((m.data || []) as Metric[]);
    // Targets are optional: if benchmarks fail to load, the chart still shows the measurements
    setBenchmarks(
      b.error
        ? []
        : ((b.data || []) as Benchmark[]).filter(
            (x) => !x.start_date || x.start_date <= today,
          ),
    );
  }, [today]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  // Writes Supabase table body_metrics (one row per day; only the filled-in columns are updated)
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const w = parseFloat(weight);
    const wa = parseFloat(waist);
    if (!(w > 0) && !(wa > 0)) return setError('Enter a weight or a waist');
    const record: { day: string; weight_lb?: number; waist_in?: number } = {
      day: today,
    };
    if (w > 0) record.weight_lb = w;
    if (wa > 0) record.waist_in = wa;
    setSaving(true);
    const { error: err } = await supabase
      .from('body_metrics')
      .upsert(record, { onConflict: 'day' });
    setSaving(false);
    if (err) return setError(err.message);
    setError(null);
    setWeight('');
    setWaist('');
    load();
  }

  const points = (rows || [])
    .filter((r) => r.weight_lb !== null)
    .map((r) => ({ day: r.day, value: Number(r.weight_lb) }));
  const waistPoints = (rows || [])
    .filter((r) => r.waist_in !== null)
    .map((r) => ({ day: r.day, value: Number(r.waist_in) }));
  const latestWaist = waistPoints[waistPoints.length - 1];
  // Average of every entry in the 7 days ending on each date
  const avg = points.map((p) => {
    const from = addDays(p.day, -6);
    const win = points.filter((q) => q.day >= from && q.day <= p.day);
    return {
      day: p.day,
      value:
        Math.round((win.reduce((s, q) => s + q.value, 0) / win.length) * 10) /
        10,
    };
  });
  const latest = points[points.length - 1];
  const named = (word: string) =>
    benchmarks.filter((b) => b.name.toLowerCase().includes(word));
  const targets = [
    ...named('weight').map((b) => ({
      b,
      axis: 'left' as const,
      color: '#f9a8d4',
      unit: 'lb',
      measured: points,
    })),
    ...(waistPoints.length
      ? named('waist').map((b) => ({
          b,
          axis: 'right' as const,
          color: '#a3e635',
          unit: 'in',
          measured: waistPoints,
        }))
      : []),
  ].flatMap((t) => {
    const path = targetPath(t.b, t.measured);
    return path
      ? [
          {
            name: `${t.b.name} target ${Number(t.b.goal_value)} ${t.unit}`,
            color: t.color,
            points: path,
            axis: t.axis,
            dashed: true,
            hollow: true,
            dots: 'last' as const,
            interpolated: true,
            tooltipLabel: `${t.b.name} target`,
            unit: t.unit,
          },
        ]
      : [];
  });

  return (
    <section className="panel p-5">
      <PanelTitle
        title="Weight"
        right={
          [
            latest && `Latest ${latest.value} lb`,
            latestWaist && `${latestWaist.value} in waist`,
          ]
            .filter(Boolean)
            .join(' · ') || undefined
        }
      />
      {rows === null && !error ? (
        <EmptyState>Loading…</EmptyState>
      ) : points.length === 0 && waistPoints.length === 0 ? (
        <EmptyState>No weigh-ins yet</EmptyState>
      ) : (
        <LineChart
          leftLabel="lb"
          rightLabel={waistPoints.length ? 'in' : undefined}
          series={[
            {
              name: 'Weight (lb)',
              color: '#f9a8d4',
              points,
              tooltipLabel: 'Weight',
              unit: 'lb',
              showMissing: true,
            },
            {
              name: '7-day average',
              color: '#38bdf8',
              points: avg,
              dots: false,
              unit: 'lb',
              showMissing: true,
            },
            ...(waistPoints.length
              ? [
                  {
                    name: 'Waist (in)',
                    color: '#a3e635',
                    points: waistPoints,
                    axis: 'right' as const,
                    tooltipLabel: 'Waist',
                    unit: 'in',
                    showMissing: true,
                  },
                ]
              : []),
            ...targets,
          ]}
        />
      )}
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-28">
          <Field label="Weight (lb)">
            <input
              type="number"
              step="0.1"
              min="0"
              className={INPUT}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </Field>
        </div>
        <div className="w-28">
          <Field label="Waist (in, optional)">
            <input
              type="number"
              step="0.1"
              min="0"
              className={INPUT}
              value={waist}
              onChange={(e) => setWaist(e.target.value)}
            />
          </Field>
        </div>
        <button type="submit" disabled={saving} className={BUTTON}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </form>
      <ErrorNote message={error} />
    </section>
  );
}
