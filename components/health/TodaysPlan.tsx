// Today's plan: active health_plan_items grouped by category with their targets; checkboxes add/remove today's health_plan_log row.
'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getLocalDateString } from '@/lib/dates';
import { EmptyState, ErrorNote, PanelTitle } from '@/components/health/ui';

type PlanItem = {
  id: string;
  category: string;
  name: string;
  details: string | null;
  target_sets: number | null;
  target_reps: number | null;
  target_seconds: number | null;
  target_distance_m: number | null;
  target_weight_lb: number | null;
  frequency: string | null;
  sort_order: number | null;
  start_date: string | null;
  end_date: string | null;
};

const CATEGORIES: { key: string; label: string }[] = [
  { key: 'strength', label: 'Strength' },
  { key: 'run', label: 'Run' },
  { key: 'pt', label: 'Physical therapy' },
  { key: 'mobility', label: 'Mobility' },
  { key: 'nutrition', label: 'Nutrition' },
  { key: 'other', label: 'Other' },
];

// e.g. "3 × 10 @ 25 lb", "45 s", "1,200 m"
function targetText(i: PlanItem) {
  const parts: string[] = [];
  if (i.target_sets && i.target_reps)
    parts.push(`${i.target_sets} × ${i.target_reps}`);
  else if (i.target_sets) parts.push(`${i.target_sets} sets`);
  else if (i.target_reps) parts.push(`${i.target_reps} reps`);
  if (i.target_seconds) parts.push(`${i.target_seconds} s`);
  if (i.target_distance_m)
    parts.push(`${i.target_distance_m.toLocaleString()} m`);
  if (i.target_weight_lb) parts.push(`@ ${i.target_weight_lb} lb`);
  return parts.join(' · ');
}

export default function TodaysPlan() {
  const today = getLocalDateString();
  const [items, setItems] = useState<PlanItem[] | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  // Reads Supabase tables health_plan_items and health_plan_log
  const load = useCallback(async () => {
    const [it, lg] = await Promise.all([
      supabase
        .from('health_plan_items')
        .select('*')
        .or(`end_date.is.null,end_date.gte.${today}`)
        .order('sort_order'),
      supabase.from('health_plan_log').select('plan_item_id').eq('day', today),
    ]);
    if (it.error || lg.error) {
      setError(it.error?.message || lg.error?.message || 'Could not load');
      return;
    }
    setError(null);
    setItems(
      ((it.data || []) as PlanItem[]).filter(
        (i) => !i.start_date || i.start_date <= today,
      ),
    );
    setDone(new Set((lg.data || []).map((l) => l.plan_item_id as string)));
  }, [today]);

  useEffect(() => {
    load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  // Writes Supabase table health_plan_log (insert or delete today's check-off)
  async function toggle(id: string) {
    const wasDone = done.has(id);
    setDone((prev) => {
      const next = new Set(prev);
      if (wasDone) next.delete(id);
      else next.add(id);
      return next;
    });
    const res = wasDone
      ? await supabase
          .from('health_plan_log')
          .delete()
          .eq('day', today)
          .eq('plan_item_id', id)
      : await supabase
          .from('health_plan_log')
          .insert({ day: today, plan_item_id: id });
    if (res.error) setError(res.error.message);
    load();
  }

  const doneCount = items ? items.filter((i) => done.has(i.id)).length : 0;

  return (
    <section className="panel p-5">
      <PanelTitle
        title="Today's plan"
        right={
          items && items.length > 0
            ? `${doneCount}/${items.length} done`
            : undefined
        }
      />
      {items === null && !error ? (
        <EmptyState>Loading…</EmptyState>
      ) : items && items.length === 0 ? (
        <EmptyState>No plan yet — Coach Dex will add one</EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {CATEGORIES.map((cat) => {
            const rows = (items || []).filter(
              (i) =>
                i.category === cat.key ||
                (cat.key === 'other' &&
                  !CATEGORIES.some((c) => c.key === i.category)),
            );
            if (!rows.length) return null;
            return (
              <div key={cat.key}>
                <div className="text-xs uppercase tracking-wide text-pink-300 mb-2">
                  {cat.label}
                </div>
                <div className="space-y-2">
                  {rows.map((i) => {
                    const checked = done.has(i.id);
                    const target = targetText(i);
                    return (
                      <label
                        key={i.id}
                        className="flex items-start gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(i.id)}
                          className="mt-1 rounded"
                        />
                        <span>
                          <span
                            className={checked ? 'line-through opacity-60' : ''}
                          >
                            {i.name}
                          </span>
                          {target && (
                            <span className="ml-2 text-xs text-pink-200">
                              {target}
                            </span>
                          )}
                          {i.frequency && (
                            <span className="ml-2 text-xs text-slate-400">
                              {i.frequency}
                            </span>
                          )}
                          {i.details && (
                            <span className="block text-xs text-slate-400">
                              {i.details}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <ErrorNote message={error} />
    </section>
  );
}
