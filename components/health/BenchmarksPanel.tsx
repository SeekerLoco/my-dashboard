// Benchmarks: active goals with latest attempt vs goal and target date, plus a form to log an attempt.
'use client';

import { useState, useEffect, useCallback } from 'react';
import Field from '@/components/Field';
import { supabase } from '@/lib/supabase';
import { getLocalDateString } from '@/lib/dates';
import { daysBetween, shortDate } from '@/lib/health';
import StatusPill from '@/components/StatusPill';
import {
  BUTTON,
  EmptyState,
  ErrorNote,
  INPUT,
  PanelTitle,
} from '@/components/health/ui';

type Benchmark = {
  id: string;
  name: string;
  goal_value: number | null;
  unit: string | null;
  higher_is_better: boolean | null;
  target_date: string | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
};
type Attempt = { benchmark_id: string; day: string; result: number };

export default function BenchmarksPanel() {
  const today = getLocalDateString();
  const [items, setItems] = useState<Benchmark[] | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [pick, setPick] = useState('');
  const [result, setResult] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reads Supabase tables benchmarks and benchmark_attempts
  const load = useCallback(async () => {
    const [b, a] = await Promise.all([
      supabase
        .from('benchmarks')
        .select('*')
        .or(`end_date.is.null,end_date.gte.${today}`)
        .order('target_date', { nullsFirst: false }),
      supabase
        .from('benchmark_attempts')
        .select('benchmark_id, day, result')
        .order('day', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);
    if (b.error || a.error) {
      setError(b.error?.message || a.error?.message || 'Could not load');
      return;
    }
    setError(null);
    setItems(
      ((b.data || []) as Benchmark[]).filter(
        (x) => !x.start_date || x.start_date <= today,
      ),
    );
    setAttempts((a.data || []) as Attempt[]);
  }, [today]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  // Writes Supabase table benchmark_attempts
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const id = pick || items?.[0]?.id;
    const value = parseFloat(result);
    if (!id) return setError('Pick a benchmark');
    if (Number.isNaN(value)) return setError('Enter a result');
    setSaving(true);
    const { error: err } = await supabase.from('benchmark_attempts').insert({
      benchmark_id: id,
      day: today,
      result: value,
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (err) return setError(err.message);
    setError(null);
    setResult('');
    setNotes('');
    load();
  }

  return (
    <section className="panel p-5">
      <PanelTitle title="Benchmarks" />
      {items === null && !error ? (
        <EmptyState>Loading…</EmptyState>
      ) : items && items.length === 0 ? (
        <EmptyState>No benchmarks yet — Coach Dex will propose some</EmptyState>
      ) : (
        <>
          <div className="space-y-3">
            {(items || []).map((b) => {
              const latest = attempts.find((a) => a.benchmark_id === b.id);
              const hib = b.higher_is_better !== false;
              const met =
                latest && b.goal_value !== null
                  ? hib
                    ? latest.result >= b.goal_value
                    : latest.result <= b.goal_value
                  : false;
              const left = b.target_date
                ? daysBetween(today, b.target_date)
                : null;
              return (
                <div
                  key={b.id}
                  className="rounded-lg border border-white/10 bg-white/5 p-3"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <div className="font-medium">{b.name}</div>
                      {b.notes && (
                        <div className="text-xs text-slate-400">{b.notes}</div>
                      )}
                    </div>
                    {met ? (
                      <StatusPill label="Goal met" accent="green" />
                    ) : left !== null ? (
                      <StatusPill
                        label={
                          left < 0
                            ? 'Past target date'
                            : left === 0
                              ? 'Due today'
                              : `${left} days left`
                        }
                        accent={left < 0 ? 'orange' : 'pink'}
                      />
                    ) : null}
                  </div>
                  <div className="mt-2 text-sm flex flex-wrap gap-x-6 gap-y-1">
                    <span>
                      Latest:{' '}
                      <strong>
                        {latest ? `${latest.result} ${b.unit ?? ''}` : '—'}
                      </strong>
                      {latest && (
                        <span className="text-xs text-slate-400">
                          {' '}
                          ({shortDate(latest.day)})
                        </span>
                      )}
                    </span>
                    <span>
                      Goal:{' '}
                      <strong>
                        {b.goal_value !== null
                          ? `${hib ? '≥' : '≤'} ${b.goal_value} ${b.unit ?? ''}`
                          : '—'}
                      </strong>
                    </span>
                    {b.target_date && (
                      <span className="text-slate-400">
                        by {shortDate(b.target_date)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
            <div className="min-w-40 flex-1">
              <Field label="Benchmark">
                <select
                  className={INPUT}
                  value={pick || items?.[0]?.id || ''}
                  onChange={(e) => setPick(e.target.value)}
                >
                  {(items || []).map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="w-28">
              <Field label="Result">
                <input
                  type="number"
                  step="any"
                  className={INPUT}
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                />
              </Field>
            </div>
            <div className="min-w-32 flex-1">
              <Field label="Notes">
                <input
                  className={INPUT}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Field>
            </div>
            <button type="submit" disabled={saving} className={BUTTON}>
              {saving ? 'Saving…' : 'Log attempt'}
            </button>
          </form>
        </>
      )}
      <ErrorNote message={error} />
    </section>
  );
}
