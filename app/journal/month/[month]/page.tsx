// Full calendar-month Daily Logs view (e.g. /journal/month/2026-12), opened in a new tab from the Daily Logs tab.
import MonthDailyLogsView from '@/components/journal/MonthDailyLogsView';
import { MONTHLY_LOG_MONTHS } from '@/lib/journal';

// Prerender the journal's known months (Oct 2026 – Jan 2028) so the layout's AuthGuard (which reads the pathname) can be prerendered; other months render on demand.
export function generateStaticParams() {
  return MONTHLY_LOG_MONTHS.map((month) => ({ month }));
}

export default async function JournalMonthPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;
  return <MonthDailyLogsView monthParam={month} />;
}
