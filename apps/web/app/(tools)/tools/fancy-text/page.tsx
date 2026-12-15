'use client';
import { Suspense, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useSettings } from '@/lib/useSettings';
import { api } from '@/lib/api';
import FancyText from './tabs/FancyText';
import GamingNames from './tabs/GamingNames';
import InstagramBio from './tabs/InstagramBio';
import Symbols from './tabs/Symbols';
import TextDecorator from './tabs/TextDecorator';

const ALL_TABS = [
  { key: 'fancy', label: 'Fancy Text' },
  { key: 'gaming', label: 'Gaming Names' },
  { key: 'bio', label: 'Instagram Bio' },
  { key: 'symbols', label: 'Symbols' },
  { key: 'decorator', label: 'Text Decorator' },
] as const;

type TabKey = (typeof ALL_TABS)[number]['key'];

function FancyTextContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const settings = useSettings();

  const urlTab = searchParams.get('tab');
  const currentTab = (urlTab as TabKey) || 'fancy';

  const pageSettings = settings?.pages.find((p) => p.path === pathname);
  const tabSettings = pageSettings?.tabs || [];

  const enabledTabs = ALL_TABS.filter((t) => {
    const s = tabSettings.find((x) => x.key === t.key);
    return s ? s.enabled : true;
  });

  const finalTab = enabledTabs.find((t) => t.key === currentTab)?.key || enabledTabs[0]?.key;

  useEffect(() => {
    if (!urlTab && enabledTabs.length > 0) {
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', enabledTabs[0].key);
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [urlTab, enabledTabs, pathname, router, searchParams]);

  const setTab = (newTab: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', newTab);
    router.push(`${pathname}?${params.toString()}`);
  };

  const recordUse = async () => {
    try {
      await api.post('/usage/check', { count: 1, tool: 'fancy-text' });
    } catch {
      // ignore
    }
  };

  if (!finalTab) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <p className="text-gray-500">Ye tool abhi available nahi hai.</p>
      </main>
    );
  }

  return (
    <main className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Fancy Text & Nickname Generator</h1>
      <p className="text-sm text-gray-500 mb-6">
        Stylish fonts, gaming names, Instagram bio, symbols — sab browser mein.
      </p>

      <div className="flex flex-wrap gap-2 mb-6 border-b pb-2">
        {enabledTabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-t text-sm font-medium ${
              finalTab === t.key
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        {finalTab === 'fancy' && <FancyText onUse={recordUse} />}
        {finalTab === 'gaming' && <GamingNames onUse={recordUse} />}
        {finalTab === 'bio' && <InstagramBio onUse={recordUse} />}
        {finalTab === 'symbols' && <Symbols onUse={recordUse} />}
        {finalTab === 'decorator' && <TextDecorator onUse={recordUse} />}
      </div>
    </main>
  );
}

export default function FancyTextPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <FancyTextContent />
    </Suspense>
  );
}