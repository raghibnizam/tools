
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useUsage } from '@/lib/useUsage';
import { useSettings } from '@/lib/useSettings';
import { ThemeToggle } from '@/components/common/providers/theme-toggle';

const NAV_LINKS = [
  { label: 'Converter', path: '/tools/converter' },
  { label: 'Compressor', path: '/tools/compressor' },
  { label: 'Resize / Crop', path: '/tools/image-edit' },
  { label: 'Metadata', path: '/tools/metadata' },
  { label: 'Fancy Text', path: '/tools/fancy-text' },
  { label: 'PDF Tools', path: '/tools/pdf-tools' },
  { label: 'QR Tools', path: '/tools/qr-tools' },
];

type UserHeaderProps = {
  isAdmin?: boolean;
};

export default function UserHeader({ isAdmin = false }: UserHeaderProps) {
  const pathname = usePathname();
  const { status } = useUsage();
  const settings = useSettings();

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const visibleLinks = NAV_LINKS.filter(
    (link) =>
      settings?.pages.find((page) => page.path === link.path)?.enabled !== false
  );

  const isActive = (path: string) =>
    pathname === path || pathname.startsWith(`${path}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-[#090d18]/95">
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

        {/* Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
              <path
                d="M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4 4m-4-4 4-4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>

          <span className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
            87<span className="text-indigo-600 dark:text-violet-400">tools</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 lg:flex">
          {visibleLinks.map((link) => (
            <Link
              key={link.path}
              href={link.path}
              className={`rounded-xl px-3 py-2 text-[13px] font-semibold transition ${
                isActive(link.path)
                  ? 'bg-indigo-50 text-indigo-700 dark:bg-violet-500/10 dark:text-violet-300'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {!isAdmin && status && (
            <div className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300 sm:block">
              {status.isLoggedIn
                ? 'Unlimited usage'
                : `${status.remaining} uses left`}
            </div>
          )}

          {!isAdmin && settings?.loginEnabled && (
            <Link
              href="/auth"
              className="hidden rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700 sm:block"
            >
              {status?.isLoggedIn ? 'Account' : 'Login'}
            </Link>
          )}

          { <ThemeToggle />}

          {/* Mobile Menu */}
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100 dark:border-white/10 dark:text-white dark:hover:bg-white/10 lg:hidden"
          >
            {menuOpen ? (
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 dark:border-white/10 dark:bg-[#0d1220] lg:hidden">
          <nav className="grid gap-1">
            {visibleLinks.map((link) => (
              <Link
                key={link.path}
                href={link.path}
                onClick={() => setMenuOpen(false)}
                className={`rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive(link.path)
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-violet-500/10 dark:text-violet-300'
                    : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {!isAdmin && status && (
            <div className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              {status.isLoggedIn
                ? 'Unlimited usage'
                : `${status.remaining} uses remaining today`}
            </div>
          )}

          {!isAdmin && settings?.loginEnabled && (
            <Link
              href="/auth"
              onClick={() => setMenuOpen(false)}
              className="mt-3 block rounded-xl bg-indigo-600 py-3 text-center text-sm font-bold text-white"
            >
              {status?.isLoggedIn ? 'Account' : 'Login / Sign up'}
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
