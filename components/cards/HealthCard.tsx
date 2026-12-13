// Health card: latest weight and this week's workout count vs the weekly goal. The title links to the /health sub-page.
'use client';

import { useState, useEffect } from 'react';
import Card from '@/components/Card';
import CardTitle from '@/components/CardTitle';
import { supabase } from '@/lib/supabase';
import { WEEKLY_WORKOUT_GOAL, loadWeeklyWorkoutCounts } from '@/lib/health';

export default function HealthCard() {
  const [weight, setWeight] = useState<number | null>(null);
  const [workouts, setWorkouts] = useState<number | null>(null);

  useEffect(() => {
    // Reads Supabase tables body_metrics, workouts and pt_exercise_log
    supabase
      .from('body_metrics')
      .select('weight_lb')
      .not('weight_lb', 'is', null)
      .order('day', { ascending: false })
      .limit(1)
      .then(({ data }) => setWeight(data?.[0]?.weight_lb ?? null));
    loadWeeklyWorkoutCounts(1)
      .then((w) => setWorkouts(w[0].count))
      .catch(() => {});
  }, []);

  return (
    <Card accent="pink">
      <CardTitle icon="❤️" accent="pink">
        <a href="/health" className="font-semibold hover:underline">
          Health
        </a>
      </CardTitle>
      <div className="mt-3 flex gap-6 text-sm">
        <div>
          <div className="text-xs text-slate-400">Weight</div>
          <div className="text-lg font-bold">
            {weight !== null ? `${weight} lb` : '—'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Workouts this week</div>
          <div className="text-lg font-bold">
            {workouts !== null ? `${workouts}/${WEEKLY_WORKOUT_GOAL}` : '—'}
          </div>
        </div>
      </div>
      <a
        href="/health"
        className="mt-2 inline-block text-sm text-sky-300 hover:underline"
      >
        Open Health →
      </a>
    </Card>
  );
}
