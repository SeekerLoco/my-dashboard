// Small shared pieces for the Health page panels: input styling, panel title row, and status/empty messages.
import type { ReactNode } from 'react';

export const INPUT =
  'w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-sm text-white placeholder-slate-400';

export const BUTTON =
  'px-3 py-1.5 rounded-md text-sm bg-indigo-500/70 hover:bg-indigo-500 disabled:opacity-50';

export function PanelTitle({
  title,
  right,
}: {
  title: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex justify-between items-center mb-3 gap-3">
      <h2 className="font-semibold">{title}</h2>
      {right && <div className="text-xs text-slate-400">{right}</div>}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="text-sm opacity-70">{children}</div>;
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return <div className="text-xs text-red-300 mt-2">{message}</div>;
}
