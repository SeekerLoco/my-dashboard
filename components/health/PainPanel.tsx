// Pain: chart of check-in score (0-10) over time with one line per body area, plus a small check-in form.
'use client';

import { useState, useEffect, useCallback } from 'react';
import Field from '@/components/Field';
import { supabase } from '@/lib/supabase';
import { getLocalDateString } from '@/lib/dates';
import { addDays, shortDate } from '@/lib/health';
import LineChart from '@/components/health/LineChart';
import {
  BUTTON,
  EmptyState,
  ErrorNote,
  INPUT,
  PanelTitle,
} from '@/components/health/ui';

type Checkin = {
  day: string;
  area: string;
  score: number;
  timing: string | null;
};

const COLORS = [
  '#f472b6',
  '#38bdf8',
  '#fbbf24',
  '#34d399',
  '#a78bfa',
  '#fb923c',
];
const COMMON_AREAS = [
  'Right hip',
  'Left hip',
  'Right knee',
  'Left knee',
  'Right ankle',
  'Left ankle',
];
const TIMINGS = ['general', 'before', 'after'];
const CHART_DAYS = 60;

export default function PainPanel() {
  const today = getLocalDateString();
  const [rows, setRows] = useState<Checkin[] | null>(null);
  const [area, setArea] = useState('');
  const [score, setScore] = useState('0');
  const [timing, setTiming] = useState('general');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reads Supabase table pain_checkins (last ~60 days)
  const load = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('pain_checkins')
      .select('day, area, score, timing')
      .gte('day', addDays(today, -CHART_DAYS))
      .order('day');
    if (err) return setError(err.message);
    setRows((data || []) as Checkin[]);
  }, [today]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  // Writes Supabase table pain_checkins
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!area.trim()) return setError('Enter a body area');
    setSaving(true);
    const { error: err } = await supabase.from('pain_checkins').insert({
      day: today,
      area: area.trim(),
      score: parseInt(score, 10),
      timing,
    });
    setSaving(false);
    if (err) return setError(err.message);
    setError(null);
    load();
  }

  // One series per area; if an area has several check-ins in a day, use the day's highest
  const areas = Array.from(new Set((rows || []).map((r) => r.area)));
  const series = areas.map((a, i) => {
    const byDay = new Map<string, number>();
    (rows || [])
      .filter((r) => r.area === a)
      .forEach((r) =>
        byDay.set(r.day, Math.max(byDay.get(r.day) ?? 0, r.score)),
      );
    return {
      name: a,
      color: COLORS[i % COLORS.length],
      points: Array.from(byDay, ([day, value]) => ({ day, value })),
    };
  });
  const last = rows && rows.length ? rows[rows.length - 1] : null;

  return (
    <section className="panel p-5">
      <PanelTitle
        title="Pain"
        right={
          last
            ? `Last: ${last.area} ${last.score}/10 · ${shortDate(last.day)}`
            : undefined
        }
      />
      {rows === null && !error ? (
        <EmptyState>Loading…</EmptyState>
      ) : series.length === 0 ? (
        <EmptyState>No pain check-ins yet</EmptyState>
      ) : (
        <LineChart series={series} yMin={0} yMax={10} />
      )}
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-36">
          <Field label="Area">
            <input
              list="pain-areas"
              className={INPUT}
              value={area}
              placeholder="e.g. Right knee"
              onChange={(e) => setArea(e.target.value)}
            />
            <datalist id="pain-areas">
              {Array.from(new Set([...COMMON_AREAS, ...areas])).map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </Field>
        </div>
        <div className="w-20">
          <Field label="Score 0-10">
            <select
              className={INPUT}
              value={score}
              onChange={(e) => setScore(e.target.value)}
            >
              {Array.from({ length: 11 }, (_, n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="w-28">
          <Field label="When">
            <select
              className={INPUT}
              value={timing}
              onChange={(e) => setTiming(e.target.value)}
            >
              {TIMINGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <button type="submit" disabled={saving} className={BUTTON}>
          {saving ? 'Saving…' : 'Add check-in'}
        </button>
      </form>
      <ErrorNote message={error} />
    </section>
  );
}
