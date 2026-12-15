'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import Script from 'next/script';
import { Maximize2, Crop, Image as ImageIcon, ShieldCheck, Zap } from 'lucide-react';
import ImageResizer from './tabs/ImageResizer';
import ImageCropper from './tabs/ImageCropper';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const ALL_TABS = [
  { key: 'resize', label: 'Image Resizer', description: 'Resize images to exact dimensions', icon: Maximize2, dot: 'bg-indigo-500' },
  { key: 'crop', label: 'Image Cropper', description: 'Crop images to your preferred size', icon: Crop, dot: 'bg-emerald-500' },
] as const;

type TabKey = (typeof ALL_TABS)[number]['key'];

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Free Online Image Resizer & Cropper',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  description:
    'Resize images to exact pixel dimensions or crop images with custom ratios right in your browser. Free, fast, and private—files never leave your device.',
};

type AdSlotProps = { slot?: string; label?: string; className?: string; minHeight?: number };

function AdSlot({ slot, label = 'Advertisement', className = '', minHeight = 100 }: AdSlotProps) {
  const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';
  const clientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  useEffect(() => {
    if (!adsEnabled || !clientId || !slot) return;
    let requested = false;
    const pushAd = () => {
      if (requested) return;
      requested = true;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        /* Ignore duplicate or unavailable ad requests. */
      }
    };
    if (window.adsbygoogle) pushAd();
    window.addEventListener('adsense-ready', pushAd);
    return () => window.removeEventListener('adsense-ready', pushAd);
  }, [adsEnabled, clientId, slot]);

  if (!adsEnabled || !clientId || !slot) return null;
  return (
    <div className={`w-full overflow-hidden text-center ${className}`} style={{ minHeight }} aria-label={label}>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', minHeight }}
        data-ad-client={clientId}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

function ImageEditContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const urlTab = searchParams.get('tab');
  const currentTab = (urlTab as TabKey) || 'resize';

  // Tabs are controlled locally by the URL. No admin page/tab settings are used here.
  const enabledTabs = ALL_TABS;
  const finalTab = enabledTabs.some((t) => t.key === currentTab) ? currentTab : 'resize';

  useEffect(() => {
    if ((!urlTab || !enabledTabs.some((t) => t.key === urlTab)) && enabledTabs.length > 0) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', enabledTabs[0].key);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [urlTab, pathname, router, searchParams]);

  const setTab = (newTab: TabKey) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', newTab);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  if (!finalTab) {
    return (
      <div className="min-h-[70vh] bg-[#f7f8fc] px-4 py-16 dark:bg-[#090d18]">
        <div className="mx-auto max-w-[1040px] rounded-[28px] border border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-[#111827]">
          <ImageIcon className="mx-auto mb-4 text-slate-400" size={36} />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Tool currently unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            This tool is currently disabled.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#f7f8fc] font-sans text-slate-800 dark:bg-[#090d18] dark:text-slate-100">
      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />

      {process.env.NEXT_PUBLIC_ADS_ENABLED === 'true' && process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID && (
        <Script
          id="google-adsense-loader"
          async
          strategy="afterInteractive"
          crossOrigin="anonymous"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
          onReady={() => {
            window.dispatchEvent(new Event('adsense-ready'));
          }}
        />
      )}

      <div className="mx-auto max-w-[1400px] px-4 pt-3 sm:px-6">
        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_TOP} label="Top advertisement" minHeight={90} className="hidden md:block" />
        <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_MOBILE_TOP} label="Mobile top advertisement" minHeight={90} className="md:hidden" />
      </div>

      {/* Hero (Matched 1:1 with Image Converter UI) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#f1f2ff] via-[#f8f9ff] to-[#f0edff] dark:from-[#15152b] dark:via-[#101626] dark:to-[#1a1530]">
        <div className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-violet-300/20 blur-3xl dark:bg-violet-500/10" />
        <div className="mx-auto grid max-w-[1120px] items-center gap-8 px-4 py-8 sm:px-6 sm:py-16 lg:grid-cols-[1.25fr_.85fr] lg:py-16">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/70 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-400/20 dark:bg-white/5 dark:text-violet-300">
              <span>✧</span> Free · No sign-up needed · Runs in your browser
            </div>

            <h1 className="max-w-[690px] text-[34px] font-extrabold leading-[1.08] tracking-[-.04em] text-slate-950 sm:text-5xl lg:text-[46px] dark:text-white">
              Free online image{' '}
              <span className="text-violet-600 dark:text-violet-400">
                resizer and cropper
              </span>
            </h1>

            <p className="mt-4 max-w-[620px] text-base leading-7 text-slate-600 sm:mt-5 sm:text-[17px] dark:text-slate-300">
              Resize images to exact pixel dimensions or crop them with custom aspect ratios. Everything runs in your browser, so your files never leave your device.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#image-editor"
                onClick={() => setTab('resize')}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:bg-indigo-700"
              >
                Resize image <span>→</span>
              </a>
              <a
                href="#image-editor"
                onClick={() => setTab('crop')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                <Crop size={16} />
                Crop image
              </a>
            </div>
          </div>

          {/* Hero visual (Matched 1:1 with Converter preview card) */}
          <div className="hidden lg:block" aria-hidden="true">
            <div className="relative mx-auto max-w-[410px] rounded-[32px] bg-white/45 p-5 dark:bg-white/[0.04]">
              <div className="absolute -right-2 top-2 h-24 w-24 rounded-full bg-violet-200/40 blur-2xl dark:bg-violet-500/10" />
              <div className="relative grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#171d30]">
                  <div className="relative flex h-24 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-300 to-violet-200">
                    <svg viewBox="0 0 140 90" className="h-full w-full">
                      <circle cx="108" cy="20" r="10" fill="#fff0a8" />
                      <path d="M0 75 42 25 70 56 95 35 140 82v8H0Z" fill="#4437b8" />
                      <path d="m35 90 42-42 63 42Z" fill="#6956e8" />
                    </svg>
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      1920×1080
                    </span>
                  </div>
                  <span className="mt-2 inline-flex items-center gap-1 rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                    <Maximize2 size={11} /> Resize
                  </span>
                </div>

                <div className="mt-5 rounded-2xl border border-white bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#171d30]">
                  <div className="relative flex h-24 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-300 to-violet-200">
                    <svg viewBox="0 0 140 90" className="h-full w-full">
                      <circle cx="108" cy="20" r="10" fill="#fff0a8" />
                      <path d="M0 75 42 25 70 56 95 35 140 82v8H0Z" fill="#4437b8" />
                      <path d="m35 90 42-42 63 42Z" fill="#6956e8" />
                    </svg>
                    <div className="pointer-events-none absolute inset-3 rounded-md border-2 border-dashed border-white/95 shadow-inner" />
                  </div>
                  <span className="mt-2 inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    <Crop size={11} /> Crop
                  </span>
                  <span className="float-right mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-xs text-white">
                    ✓
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-white px-4 py-3 shadow-sm dark:bg-[#171d30]">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                    <ShieldCheck size={15} className="text-emerald-500" />
                    100% Browser based
                  </span>
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    No upload
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editor Card with 2 Tabs */}
      <section id="image-editor" className="scroll-mt-20 pb-8 pt-6 lg:pt-10">
        <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-5 px-4 sm:px-6 2xl:grid-cols-[160px_minmax(0,1040px)_160px]">
          <div className="hidden 2xl:block">
            <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_LEFT} label="Left advertisement" minHeight={600} />
          </div>

          <div className="mx-auto w-full max-w-[1040px] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_55px_rgba(15,23,42,.07)] dark:border-white/10 dark:bg-[#111827] dark:shadow-black/20">
            {/* Top Bar: 2 Tabs + Local Privacy Pill */}
            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.025] sm:px-6 sm:py-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.12em] text-slate-500 dark:text-slate-400">
                  <span>Select Tool</span>
                </div>
                <div className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-medium text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300">
                  ◉ Private · Files stay in your browser
                </div>
              </div>

              <div role="tablist" aria-label="Image editing tools" className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {enabledTabs.map((t) => {
                  const Icon = t.icon;
                  const active = finalTab === t.key;

                  return (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-controls={`panel-${t.key}`}
                      id={`tab-${t.key}`}
                      onClick={() => setTab(t.key)}
                      className={`relative flex items-center gap-3 rounded-2xl border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 sm:p-4 ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/80 shadow-sm ring-1 ring-indigo-200 dark:border-violet-400 dark:bg-violet-500/10 dark:ring-violet-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.025] dark:hover:border-white/20'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                          active
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                            : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300'
                        }`}
                      >
                        <Icon size={19} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block text-xs font-bold sm:text-sm ${
                            active ? 'text-slate-950 dark:text-white' : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {t.label}
                        </span>
                        <span className="mt-0.5 hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">
                          {t.description}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-1.5">
                        {active && (
                          <span className="text-xs font-bold text-indigo-600 dark:text-violet-300">✓</span>
                        )}
                        <span className={`h-2 w-2 rounded-full ${t.dot}`} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Tab Panel */}
            <div
              id={`panel-${finalTab}`}
              role="tabpanel"
              aria-labelledby={`tab-${finalTab}`}
              className="p-4 sm:p-6 lg:p-7"
            >
              {finalTab === 'resize' && <ImageResizer />}
              {finalTab === 'crop' && <ImageCropper />}
            </div>
          </div>

          <div className="hidden 2xl:block">
            <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_RIGHT} label="Right advertisement" minHeight={600} />
          </div>
        </div>
      </section>

      {/* Features (Your 3 existing cards, styled identically to Converter) */}
      <section className="mx-auto grid max-w-[1120px] grid-cols-1 gap-3 px-4 pb-14 pt-2 sm:grid-cols-3 sm:px-6">
        {[
          { icon: ShieldCheck, title: 'Private by design', desc: 'Images are processed locally on your device and never uploaded.' },
          { icon: Zap, title: 'Instant results', desc: 'No upload wait: resize and crop the moment you adjust your image.' },
          { icon: ImageIcon, title: 'Full control', desc: 'Target exact pixel dimensions or lock flexible crop aspect ratios.' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#111827]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
                <Icon size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default function ImageEditPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8fc] p-8 dark:bg-[#090d18]">
          <div className="mx-auto max-w-[1040px] animate-pulse rounded-[28px] border border-slate-200 bg-white p-8 dark:border-white/10 dark:bg-[#111827]">
            <div className="h-8 w-64 rounded bg-slate-200 dark:bg-white/10" />
            <div className="mt-5 h-4 w-96 max-w-full rounded bg-slate-100 dark:bg-white/5" />
            <div className="mt-8 h-64 rounded-2xl bg-slate-100 dark:bg-white/5" />
          </div>
        </div>
      }
    >
      <ImageEditContent />
    </Suspense>
  );
}