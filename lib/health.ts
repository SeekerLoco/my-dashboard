// Health helpers: date math for Monday-Sunday weeks and the weekly workout count used by the Health page and home card.
import { supabase } from '@/lib/supabase';
import { getLocalDateString, parseLocalDate } from '@/lib/dates';

// Workouts per week the Health page aims for
export const WEEKLY_WORKOUT_GOAL = 3;

export function addDays(dateStr: string, n: number) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + n);
  return getLocalDateString(d);
}

// Monday of the week containing dateStr
export function weekStart(dateStr: string) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return getLocalDateString(d);
}

export function daysBetween(a: string, b: string) {
  return Math.round(
    (parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / 86400000,
  );
}

// 'YYYY-MM-DD' -> 'M/D'
export function shortDate(dateStr: string) {
  const d = parseLocalDate(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export type WeekCount = { week: string; count: number };

// Workouts per week for the last `weeks` weeks (oldest first, last entry = this week).
// Reads Supabase tables workouts and pt_exercise_log; a day with any PT check-off counts as one
// PT workout unless a 'pt' workout was already logged that day.
export async function loadWeeklyWorkoutCounts(
  weeks: number,
): Promise<WeekCount[]> {
  const thisWeek = weekStart(getLocalDateString());
  const first = addDays(thisWeek, -7 * (weeks - 1));
  const [w, pt] = await Promise.all([
    supabase.from('workouts').select('day, type').gte('day', first),
    supabase.from('pt_exercise_log').select('day').gte('day', first),
  ]);
  if (w.error) throw new Error(w.error.message);
  if (pt.error) throw new Error(pt.error.message);

  const counts: Record<string, number> = {};
  const ptWorkoutDays = new Set<string>();
  (w.data || []).forEach((r) => {
    const wk = weekStart(r.day);
    counts[wk] = (counts[wk] || 0) + 1;
    if (r.type === 'pt') ptWorkoutDays.add(r.day);
  });
  new Set((pt.data || []).map((r) => r.day as string)).forEach((day) => {
    if (ptWorkoutDays.has(day)) return;
    const wk = weekStart(day);
    counts[wk] = (counts[wk] || 0) + 1;
  });

  return Array.from({ length: weeks }, (_, i) => {
    const week = addDays(first, 7 * i);
    return { week, count: counts[week] || 0 };
  });
}
