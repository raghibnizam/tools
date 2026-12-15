'use client';
import { Suspense, useEffect } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useSettings } from '@/lib/useSettings';
import PdfEditor from './tabs/PdfEditor';
import PdfMerge from './tabs/PdfMerge';
import PdfCompress from './tabs/PdfCompress';
import PdfSplit from './tabs/PdfSplit';

const ALL_TABS = [
  { key: 'editor', label: 'PDF Editor' },
  { key: 'merge', label: 'Merge PDF' },
  { key: 'compress', label: 'Compress PDF' },
  { key: 'split', label: 'Split PDF' },
] as const;

type TabKey = (typeof ALL_TABS)[number]['key'];

function PdfToolsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const settings = useSettings();

  const urlTab = searchParams.get('tab');
  const currentTab = (urlTab as TabKey) || 'merge';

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
      <h1 className="text-3xl font-bold mb-2">PDF Tools</h1>
      <p className="text-sm text-gray-500 mb-6">
        Edit, merge, compress, aur split PDF — sab browser mein.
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
        {finalTab === 'editor' && <PdfEditor />}
        {finalTab === 'merge' && <PdfMerge />}
        {finalTab === 'compress' && <PdfCompress />}
        {finalTab === 'split' && <PdfSplit />}
      </div>
    </main>
  );
}

export default function PdfToolsPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading...</div>}>
      <PdfToolsContent />
    </Suspense>
  );
}