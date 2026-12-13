// Nutrition (display only): daily calories and protein vs the active target for the last 14 days, and today's food_log list.
'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getLocalDateString } from '@/lib/dates';
import { addDays, shortDate } from '@/lib/health';
import GoalBarChart from '@/components/health/GoalBarChart';
import { EmptyState, ErrorNote, PanelTitle } from '@/components/health/ui';

type Food = {
  day: string;
  meal: string | null;
  description: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  confidence: string | null;
  created_at: string;
};
type Target = {
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
};

const DAYS = 14;
const MEAL_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function NutritionPanel() {
  const today = getLocalDateString();
  const [food, setFood] = useState<Food[] | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reads Supabase tables food_log and nutrition_targets
  const load = useCallback(async () => {
    const [f, t] = await Promise.all([
      supabase
        .from('food_log')
        .select('*')
        .gte('day', addDays(today, -(DAYS - 1)))
        .lte('day', today)
        .order('created_at'),
      supabase
        .from('nutrition_targets')
        .select('calories, protein_g, carbs_g, fat_g')
        .lte('start_date', today)
        .order('start_date', { ascending: false })
        .limit(1),
    ]);
    if (f.error || t.error) {
      setError(f.error?.message || t.error?.message || 'Could not load');
      return;
    }
    setError(null);
    setFood((f.data || []) as Food[]);
    setTarget(((t.data || [])[0] as Target) || null);
  }, [today]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  const days = Array.from({ length: DAYS }, (_, i) =>
    addDays(today, i - (DAYS - 1)),
  );
  const sum = (day: string, key: 'calories' | 'protein_g') =>
    (food || [])
      .filter((r) => r.day === day)
      .reduce((s, r) => s + (r[key] || 0), 0);
  const todays = (food || [])
    .filter((r) => r.day === today)
    .sort(
      (a, b) =>
        MEAL_ORDER.indexOf(a.meal || '') - MEAL_ORDER.indexOf(b.meal || ''),
    );
  const hasAny = (food || []).length > 0;
  const todayCal = sum(today, 'calories');
  const todayPro = sum(today, 'protein_g');

  return (
    <section className="panel p-5">
      <PanelTitle
        title="Nutrition"
        right={
          target
            ? `Target ${target.calories ?? '—'} cal · ${target.protein_g ?? '—'} g protein`
            : undefined
        }
      />
      {food === null && !error ? (
        <EmptyState>Loading…</EmptyState>
      ) : (
        <>
          {!target && (
            <div className="text-xs text-slate-400 mb-2">
              No nutrition targets yet — Coach Dex will set them
            </div>
          )}
          {!hasAny ? (
            <EmptyState>No food logged in the last 14 days</EmptyState>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <div className="text-xs text-slate-400 mb-1">Calories</div>
                <GoalBarChart
                  data={days.map((d) => ({
                    key: d,
                    label: shortDate(d),
                    value: sum(d, 'calories'),
                  }))}
                  goal={target?.calories ?? undefined}
                  goalLabel={target?.calories ? 'Target' : undefined}
                  color="#fb923c"
                />
              </div>
              <div>
                <div className="text-xs text-slate-400 mb-1">Protein (g)</div>
                <GoalBarChart
                  data={days.map((d) => ({
                    key: d,
                    label: shortDate(d),
                    value: sum(d, 'protein_g'),
                  }))}
                  goal={target?.protein_g ?? undefined}
                  goalLabel={target?.protein_g ? 'Target' : undefined}
                  color="#34d399"
                />
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-sm font-semibold">Today</h3>
              <span className="text-xs text-slate-400">
                {Math.round(todayCal)} cal · {Math.round(todayPro)} g protein
              </span>
            </div>
            {todays.length === 0 ? (
              <EmptyState>Nothing logged today</EmptyState>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {todays.map((r, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span>
                      <span className="capitalize text-pink-300">{r.meal}</span>{' '}
                      {r.description}
                      {r.confidence && r.confidence !== 'high' && (
                        <span className="text-xs text-slate-400">
                          {' '}
                          (~{r.confidence} confidence)
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-slate-300 whitespace-nowrap">
                      {r.calories ?? '—'} cal · P {r.protein_g ?? '—'} · C{' '}
                      {r.carbs_g ?? '—'} · F {r.fat_g ?? '—'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
      <ErrorNote message={error} />
    </section>
  );
}
