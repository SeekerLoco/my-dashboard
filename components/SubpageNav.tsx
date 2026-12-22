// Compact sticky top navigation shown on every sub-page (hidden on the main dashboard and the login page).
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Same order as the cards on the main dashboard (Weather has no page of its own).
const SECTIONS = [
  { href: '/journal', label: 'Journal' },
  { href: '/markets', label: 'Markets' },
  { href: '/transactions', label: 'Checkbook' },
  { href: '/sdlt', label: 'SDLT' },
  { href: '/health', label: 'Health' },
  { href: '/soccer', label: 'Soccer' },
  { href: '/telegraph', label: 'Daily Telegraph' },
  { href: '/time-leave', label: 'Time & Leave' },
  { href: '/tastytrade', label: 'tastytrade' },
];

// Pages that also belong to a section even though they live outside its path.
const SECTION_ALIASES: Record<string, string[]> = {
  '/health': ['/physical-therapy'],
};

function isActive(pathname: string, href: string) {
  const paths = [href, ...(SECTION_ALIASES[href] ?? [])];
  return paths.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

export default function SubpageNav() {
  const pathname = usePathname();

  if (!pathname || pathname === '/' || pathname.startsWith('/login')) {
    return null;
  }

  const linkBase =
    'shrink-0 rounded-lg px-2.5 py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap';

  return (
    <nav
      aria-label="Dashboard sections"
      className="sticky top-0 z-40 border-b border-indigo-300/15 bg-[#0b0e24]/80 text-white backdrop-blur-md"
    >
      <div className="flex h-11 items-center gap-1 overflow-x-auto whitespace-nowrap px-3 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <Link
          href="/"
          className={`${linkBase} flex items-center gap-1 text-slate-200 hover:bg-white/10 hover:text-white`}
        >
          <span aria-hidden="true">⌂</span> Home
        </Link>
        <span
          aria-hidden="true"
          className="mx-1 h-5 w-px shrink-0 bg-white/15"
        />
        {SECTIONS.map((s) => {
          const active = isActive(pathname, s.href);
          return (
            <Link
              key={s.href}
              href={s.href}
              aria-current={active ? 'page' : undefined}
              className={`${linkBase} ${
                active
                  ? 'bg-indigo-400/20 text-white ring-1 ring-indigo-300/30'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {s.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
