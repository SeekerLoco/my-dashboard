// Health page: today's plan check-offs, weight, pain, workouts, nutrition and benchmarks.
// Coach Dex fills the plan, targets and food log in Supabase; this page displays them and takes quick entries.
import PageHeader from '@/components/PageHeader';
import TodaysPlan from '@/components/health/TodaysPlan';
import WeightPanel from '@/components/health/WeightPanel';
import PainPanel from '@/components/health/PainPanel';
import WorkoutsPanel from '@/components/health/WorkoutsPanel';
import NutritionPanel from '@/components/health/NutritionPanel';
import BenchmarksPanel from '@/components/health/BenchmarksPanel';

export default function HealthPage() {
  return (
    <main className="min-h-screen text-white p-6">
      <div className="max-w-5xl mx-auto">
        <PageHeader title="Health" icon="❤️" accent="pink" />
        <div className="grid gap-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <TodaysPlan />
          </div>
          <WeightPanel />
          <PainPanel />
          <WorkoutsPanel />
          <div className="md:col-span-2">
            <NutritionPanel />
          </div>
          <div className="md:col-span-2">
            <BenchmarksPanel />
          </div>
        </div>
      </div>
    </main>
  );
}
