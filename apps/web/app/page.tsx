
'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

const TOOLS = [
  {
    name: 'Image Converter',
    description: 'Convert JPG, PNG, WebP, AVIF and other image formats.',
    href: '/tools/converter',
    icon: 'image',
    category: 'Image Tools',
    popular: true,
    color: 'indigo',
  },
  {
    name: 'Image Compressor',
    description: 'Compress images and reduce file size without unnecessary quality loss.',
    href: '/tools/compressor',
    icon: 'minimize',
    category: 'Image Tools',
    popular: true,
    color: 'violet',
  },
  {
    name: 'Image Resizer & Cropper',
    description: 'Resize images to exact dimensions and crop them easily.',
    href: '/tools/image-edit',
    icon: 'crop',
    category: 'Image Tools',
    popular: true,
    color: 'blue',
  },
  {
    name: 'Image Metadata',
    description: 'View image information and metadata.',
    href: '/tools/metadata',
    icon: 'info',
    category: 'Image Tools',
    popular: false,
    color: 'cyan',
  },
  {
    name: 'Fancy Text Generator',
    description: 'Create stylish fonts, symbols and creative text.',
    href: '/tools/fancy-text',
    icon: 'type',
    category: 'Text Tools',
    popular: true,
    color: 'pink',
  },
  {
    name: 'PDF Tools',
    description: 'Work with PDF files using useful PDF utilities.',
    href: '/tools/pdf-tools',
    icon: 'file',
    category: 'PDF Tools',
    popular: true,
    color: 'rose',
  },
  {
    name: 'QR Code Tools',
    description: 'Generate QR codes for links and other information.',
    href: '/tools/qr-tools',
    icon: 'qr',
    category: 'Other Tools',
    popular: true,
    color: 'emerald',
  },
];

const CATEGORIES = ['All Tools', 'Image Tools', 'Text Tools', 'PDF Tools', 'Other Tools'];

const FEATURES = [
  {
    icon: 'shield',
    title: 'Privacy focused',
    description: 'Your files stay on your device when a tool supports browser-based processing.',
  },
  {
    icon: 'zap',
    title: 'Fast processing',
    description: 'Use simple tools without complicated steps or unnecessary waiting.',
  },
  {
    icon: 'sparkles',
    title: 'Easy to use',
    description: 'Clean interfaces designed to make everyday tasks easier.',
  },
  {
    icon: 'monitor',
    title: 'Works everywhere',
    description: 'Use our tools on desktop, tablet and mobile devices.',
  },
];

function ToolIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  const paths: Record<string, React.ReactNode> = {
    image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    minimize: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 12h8M12 8v8" /></>,
    crop: <><path d="M6 3v12a3 3 0 0 0 3 3h12M18 21V9a3 3 0 0 0-3-3H3" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
    type: <><path d="M4 7V4h16v3M9 20h6M12 4v16" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    qr: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v2M17 20h4M20 18v3" /></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>,
    zap: <><path d="m13 2-3 8h8L9 22l3-9H5l8-11Z" /></>,
    sparkles: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
    monitor: <><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  };

  return (
    <svg viewBox="0 0 24 24" className={className} {...common}>
      {paths[name] || paths.sparkles}
    </svg>
  );
}

function getColor(color: string) {
  const colors: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300',
    cyan: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-300',
    pink: 'bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  };

  return colors[color] || colors.indigo;
}

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All Tools');

  const filteredTools = useMemo(() => {
    return TOOLS.filter((tool) => {
      const matchesCategory =
        category === 'All Tools' || tool.category === category;

      const matchesSearch =
        tool.name.toLowerCase().includes(search.toLowerCase()) ||
        tool.description.toLowerCase().includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [search, category]);

  const popularTools = TOOLS.filter((tool) => tool.popular);

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8fc] font-sans text-slate-800 dark:bg-[#090d18] dark:text-slate-100">

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f1f2ff] via-[#f8f9ff] to-[#f0edff] dark:from-[#15152b] dark:via-[#101626] dark:to-[#1a1530]">
        <div className="pointer-events-none absolute -right-32 -top-24 h-96 w-96 rounded-full bg-violet-300/25 blur-3xl dark:bg-violet-500/10" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-indigo-300/20 blur-3xl dark:bg-indigo-500/10" />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.15fr_.85fr] lg:py-24">

          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/70 px-3.5 py-2 text-xs font-semibold text-violet-700 dark:border-violet-400/20 dark:bg-white/5 dark:text-violet-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Simple tools for everyday tasks
            </div>

            <h1 className="max-w-[700px] text-[38px] font-extrabold leading-[1.1] tracking-[-.04em] text-slate-950 sm:text-5xl lg:text-[58px] dark:text-white">
              Everything you need.
              <span className="block bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">
                All in one place.
              </span>
            </h1>

            <p className="mt-6 max-w-[570px] text-base leading-7 text-slate-600 sm:text-lg dark:text-slate-300">
              Convert, compress, resize and manage your files with powerful,
              easy-to-use online tools. No complicated steps. Just get things done.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#tools"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                Explore all tools
                <ToolIcon name="arrow" className="h-4 w-4" />
              </a>

              <Link
                href="/tools/converter"
                className="rounded-xl border border-slate-300 bg-white/80 px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                Try Image Converter
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-2"><ToolIcon name="shield" className="h-4 w-4 text-emerald-500" /> Privacy focused</span>
              <span className="flex items-center gap-2"><ToolIcon name="zap" className="h-4 w-4 text-amber-500" /> Fast and simple</span>
              <span className="flex items-center gap-2"><ToolIcon name="monitor" className="h-4 w-4 text-indigo-500" /> All devices</span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto hidden w-full max-w-[440px] lg:block">
            <div className="absolute inset-8 rounded-full bg-violet-400/20 blur-3xl" />

            <div className="relative rounded-[32px] border border-white/70 bg-white/60 p-5 shadow-2xl shadow-indigo-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04]">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Your workspace</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Everything made simple</p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">READY</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { icon: 'image', title: 'Image Tools', subtitle: 'Convert & edit', color: 'indigo' },
                  { icon: 'file', title: 'PDF Tools', subtitle: 'Manage documents', color: 'rose' },
                  { icon: 'type', title: 'Text Tools', subtitle: 'Create & format', color: 'violet' },
                  { icon: 'qr', title: 'QR Tools', subtitle: 'Generate codes', color: 'emerald' },
                ].map((item) => (
                  <div key={item.title} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#171d30]">
                    <div className={`mb-5 flex h-10 w-10 items-center justify-center rounded-xl ${getColor(item.color)}`}>
                      <ToolIcon name={item.icon} />
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl bg-indigo-50/80 p-4 dark:bg-indigo-500/10">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <ToolIcon name="sparkles" className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">One platform. Many possibilities.</p>
                  <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">Useful tools, right when you need them.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR TOOLS */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:py-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-indigo-600 dark:text-violet-400">GET STARTED</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              Popular tools
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Start with the tools people use most.
            </p>
          </div>
          <a href="#tools" className="text-sm font-bold text-indigo-600 hover:text-indigo-700 dark:text-violet-400">
            View all tools →
          </a>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popularTools.slice(0, 6).map((tool) => (
            <Link
              key={tool.name}
              href={tool.href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/[0.04] dark:border-white/10 dark:bg-[#111827] dark:hover:border-violet-500/30"
            >
              <div className="flex items-start justify-between">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${getColor(tool.color)}`}>
                  <ToolIcon name={tool.icon} className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-white/5 dark:text-slate-400">
                  {tool.category}
                </span>
              </div>

              <h3 className="mt-5 text-base font-bold text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-violet-300">
                {tool.name}
              </h3>
              <p className="mt-2 min-h-10 text-sm leading-6 text-slate-500 dark:text-slate-400">
                {tool.description}
              </p>

              <div className="mt-5 flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-violet-400">
                Open tool
                <ToolIcon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ALL TOOLS */}
      <section id="tools" className="scroll-mt-24 border-y border-slate-200/70 bg-white/60 py-14 dark:border-white/[0.06] dark:bg-white/[0.015] lg:py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="mb-8">
            <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-indigo-600 dark:text-violet-400">TOOL COLLECTION</p>
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
              Explore all tools
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Find the right tool for your task.
            </p>
          </div>

          {/* Search */}
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-500/10 dark:border-white/10 dark:bg-[#111827]">
            <ToolIcon name="search" className="h-5 w-5 shrink-0 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tools..."
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-white">
                Clear
              </button>
            )}
          </div>

          {/* Categories */}
          <div className="mb-7 flex gap-2 overflow-x-auto pb-2">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  category === item
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-500/15'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-violet-500/30'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Tool results */}
          {filteredTools.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTools.map((tool) => (
                <Link
                  key={tool.name}
                  href={tool.href}
                  className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-200 hover:shadow-md dark:border-white/10 dark:bg-[#111827] dark:hover:border-violet-500/30"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getColor(tool.color)}`}>
                    <ToolIcon name={tool.icon} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-violet-300">
                      {tool.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                      {tool.description}
                    </p>
                  </div>
                  <ToolIcon name="arrow" className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-indigo-600 dark:group-hover:text-violet-400" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 py-14 text-center dark:border-white/10">
              <ToolIcon name="search" className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-3 font-bold text-slate-800 dark:text-white">No tools found</p>
              <p className="mt-1 text-sm text-slate-500">Try another search or category.</p>
              <button
                onClick={() => {
                  setSearch('');
                  setCategory('All Tools');
                }}
                className="mt-4 text-sm font-bold text-indigo-600 dark:text-violet-400"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* WHY 87TOOLS */}
      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-indigo-600 dark:text-violet-400">WHY 87TOOLS</p>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Built to make your work easier
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-slate-400">
            Useful online tools with a clean experience, designed around everyday needs.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#111827]">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                <ToolIcon name={feature.icon} />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{feature.title}</h3>
              <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[28px] bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-12 text-center shadow-xl shadow-indigo-900/10 sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <div className="relative">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Ready to get things done?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-indigo-100">
              Explore our collection of online tools and find exactly what you need.
            </p>
            <a
              href="#tools"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50"
            >
              Explore tools
              <ToolIcon name="arrow" className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

    </main>
  );
}
