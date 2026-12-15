
'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

const ADMIN_LINKS = [
  { label: 'Users', tab: 'users' },
  { label: 'Flags & Limits', tab: 'flags' },
  { label: 'Pages', tab: 'pages' },
  { label: 'Tabs', tab: 'tabs' },
  { label: 'Usage', tab: 'usage' },
];

export default function AdminHeader() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get('tab') || 'users';

  return (
    <div className="relative z-40 w-full border-b border-slate-200/80 bg-slate-50/95 dark:border-white/10 dark:bg-[#101625]/95">
      <nav className="mx-auto flex h-11 max-w-[1440px] items-center justify-center gap-1 overflow-x-auto px-3">
        {ADMIN_LINKS.map((item) => {
          const active = activeTab === item.tab;

          return (
            <Link
              key={item.tab}
              href={`/admin?tab=${item.tab}`}
              className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/20'
                  : 'text-slate-600 hover:bg-slate-200/80 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
