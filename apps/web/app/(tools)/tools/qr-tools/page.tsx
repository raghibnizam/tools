'use client';
import { Suspense, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useSettings } from '@/lib/useSettings';
import LinkToQr from './tabs/LinkToQr';
import QrReader from './tabs/QrReader';
import UpiQr from './tabs/UpiQr';

const ALL_TABS = [
  { key: 'link', label: 'Link to QR' },
  { key: 'reader', label: 'QR Reader' },
  { key: 'upi', label: 'UPI QR' },
] as const;

type TabKey = (typeof ALL_TABS)[number]['key'];

function QrToolsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const settings = useSettings();

  const urlTab = searchParams.get('tab');
  const currentTab = (urlTab as TabKey) || 'link';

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

  if (!finalTab) {
    return (
      <main className="p-8 max-w-4xl mx-auto">
        <p className="text-gray-500">Ye tool abhi available nahi hai.</p>
      </main>
    );
  }

  return (
    <main className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">QR Tools</h1>
      <p className="text-sm text-gray-500 mb-6">
        Link se QR banao, QR padho, ya UPI payment QR banao — sab browser mein.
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
        {finalTab === 'link' && <LinkToQr />}
        {finalTab === 'reader' && <QrReader />}
        {finalTab === 'upi' && <UpiQr />}
      </div>
    </main>
  );
}

export default function QrToolsPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <QrToolsContent />
    </Suspense>
  );
}