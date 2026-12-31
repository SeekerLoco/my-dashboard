// Workouts: workouts per week for the last 8 weeks (logged workouts plus PT days) against a goal of 3, and a form to log one.
'use client';

import { useState, useEffect, useCallback } from 'react';
import Field from '@/components/Field';
import { supabase } from '@/lib/supabase';
import { getLocalDateString } from '@/lib/dates';
import {
  WEEKLY_WORKOUT_GOAL,
  loadWeeklyWorkoutCounts,
  shortDate,
  type WeekCount,
} from '@/lib/health';
import GoalBarChart from '@/components/health/GoalBarChart';
import {
  BUTTON,
  EmptyState,
  ErrorNote,
  INPUT,
  PanelTitle,
} from '@/components/health/ui';

const WEEKS = 8;
const TYPES = ['strength', 'run', 'conditioning', 'pt', 'referee', 'other'];

export default function WorkoutsPanel() {
  const today = getLocalDateString();
  const [weeks, setWeeks] = useState<WeekCount[] | null>(null);
  const [type, setType] = useState('strength');
  const [minutes, setMinutes] = useState('');
  const [effort, setEffort] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reads Supabase tables workouts and pt_exercise_log
  const load = useCallback(async () => {
    try {
      setWeeks(await loadWeeklyWorkoutCounts(WEEKS));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load');
    }
  }, []);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  // Writes Supabase table workouts
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const mins = parseInt(minutes, 10);
    if (!(mins > 0)) return setError('Enter the minutes');
    setSaving(true);
    const { error: err } = await supabase.from('workouts').insert({
      day: today,
      type,
      minutes: mins,
      effort: effort ? parseInt(effort, 10) : null,
      notes: notes.trim() || null,
    });
    setSaving(false);
    if (err) return setError(err.message);
    setError(null);
    setMinutes('');
    setEffort('');
    setNotes('');
    load();
  }

  const thisWeek = weeks ? weeks[weeks.length - 1].count : 0;

  return (
    <section className="panel p-5">
      <PanelTitle
        title="Workouts per week"
        right={
          weeks ? `This week ${thisWeek}/${WEEKLY_WORKOUT_GOAL}` : undefined
        }
      />
      {weeks === null && !error ? (
        <EmptyState>Loading…</EmptyState>
      ) : weeks ? (
        <GoalBarChart
          data={weeks.map((w) => ({
            key: w.week,
            label: shortDate(w.week),
            value: w.count,
          }))}
          goal={WEEKLY_WORKOUT_GOAL}
          goalLabel={`Goal ${WEEKLY_WORKOUT_GOAL}`}
        />
      ) : null}
      <div className="text-xs text-slate-400 mt-1">
        Weeks start Monday. PT check-off days count as workouts.
      </div>
      <form onSubmit={save} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="w-36">
          <Field label="Type">
            <select
              className={INPUT}
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="w-20">
          <Field label="Minutes">
            <input
              type="number"
              min="1"
              className={INPUT}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
            />
          </Field>
        </div>
        <div className="w-24">
          <Field label="Effort 1-10">
            <select
              className={INPUT}
              value={effort}
              onChange={(e) => setEffort(e.target.value)}
            >
              <option value="">—</option>
              {Array.from({ length: 10 }, (_, n) => (
                <option key={n + 1} value={n + 1}>
                  {n + 1}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="flex-1 min-w-32">
          <Field label="Notes">
            <input
              className={INPUT}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>
        </div>
        <button type="submit" disabled={saving} className={BUTTON}>
          {saving ? 'Saving…' : 'Log workout'}
        </button>
      </form>
      <ErrorNote message={error} />
    </section>
  );
}
