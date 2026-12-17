// Shared UI primitives for the /journal sub-page, matching my-dashboard's dark navy glass + blue accent style.
import type { ReactNode } from 'react';
import type { ProjectStatus } from '@/lib/journal';

export const INPUT =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400/60';

export const SELECT =
  'bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-400/60';

export const BTN_PRIMARY =
  'px-3.5 py-2 rounded-lg text-sm font-medium bg-sky-500/80 hover:bg-sky-500 text-white transition disabled:opacity-50 cursor-pointer';

export const BTN_SUBTLE =
  'px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 transition disabled:opacity-50 cursor-pointer';

export function PanelBox({
  accent = 'blue',
  className = '',
  children,
}: {
  accent?: 'blue' | 'emerald' | 'violet' | 'orange' | 'teal' | 'none';
  className?: string;
  children: ReactNode;
}) {
  const stripeMap = {
    blue: 'bg-sky-400',
    emerald: 'bg-emerald-400',
    violet: 'bg-violet-400',
    orange: 'bg-orange-400',
    teal: 'bg-teal-400',
    none: '',
  };
  return (
    <section className={`panel relative p-4 sm:p-5 ${className}`}>
      {accent !== 'none' && (
        <div
          className={`absolute inset-x-0 top-0 h-1 rounded-t-2xl ${stripeMap[accent]}`}
        />
      )}
      {children}
    </section>
  );
}

export function SectionTitle({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
      <div>
        <h2 className="text-base font-semibold text-white">{title}</h2>
        {subtitle && (
          <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
        )}
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </div>
  );
}

export function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
        active
          ? 'bg-sky-500/25 border-sky-400/50 text-sky-200'
          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const styles: Record<ProjectStatus, string> = {
    active: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    planning: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    steady: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
    soon: 'bg-violet-500/15 text-violet-300 border-violet-400/30',
    on_hold: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    completed: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
    archived: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  };
  const labels: Record<ProjectStatus, string> = {
    active: 'Active',
    planning: 'Planning',
    steady: 'Steady',
    soon: 'Soon',
    on_hold: 'On Hold',
    completed: 'Completed',
    archived: 'Archived',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
