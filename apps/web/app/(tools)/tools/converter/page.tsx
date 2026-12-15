'use client';
/* eslint-disable @next/next/no-img-element */
/**
 * app/page.tsx — Single file Image Converter (Premium UI matching reference)
 * Preserves all logic: IndexedDB, duplicate skip, API usage counting, Batch ZIP.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { useUsage } from '@/lib/useUsage';
import { convertImage, formatToExtension, OutputFormat } from '@/lib/convertImage';
import Script from 'next/script';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/* ================================================================== */
/* Static SEO Data                                                    */
/* ================================================================== */
const FAQ = [
  { q: 'Is the image converter free?', a: 'Yes. Guests can convert one image at a time with a daily limit, and logged-in users can convert up to 10 images at a time with no daily limit.' },
  { q: 'Are my images uploaded to a server?', a: 'No. Conversion runs in your browser, so your image files stay on your device. Only the number of conversions is sent to count your usage.' },
  { q: 'Which image formats can I convert to?', a: 'You can convert to JPG, PNG, WebP, AVIF, BMP and PDF. You can upload any image format your browser can open.' },
  { q: 'What image quality should I choose?', a: 'For photos, 80–92% is a good balance between file size and detail. Lower values create smaller files with visible compression. Quality applies to JPG, WebP and AVIF; PNG and BMP are lossless.' },
  { q: 'Will my images disappear if I reload the page?', a: 'No. Your images, settings and conversion status are saved in your browser storage until you remove them or clear your site data.' },
  { q: 'Will converting the same image twice use my daily limit twice?', a: 'No. Images that are already converted with your current settings are skipped, and only new or failed images are counted.' },
];

const FEATURES = [
  { n: 'Private by design', d: 'Images are converted on your device and never uploaded to a server.', icon: 'shield' },
  { n: 'Instant results', d: 'No upload wait: files are converted the moment you click Convert.', icon: 'bolt' },
  { n: 'Full control', d: 'Pick the format, set the quality and resize to exact pixel dimensions.', icon: 'sliders' },
  { n: 'Batch downloads', d: 'Convert several images at once and download them together as one ZIP.', icon: 'download' },
];

/* ================================================================== */
/* Types & Constants                                                  */
/* ================================================================== */
type ResultData = { blob: Blob; name: string; size: number; key: string; format: OutputFormat };
type Stored = { id: string; file: Blob; name: string; type: string; lastModified: number; addedAt: number; error?: string; result?: ResultData };
type Item = { id: string; file: File; url: string; addedAt: number; status: 'idle' | 'converting' | 'error'; error?: string; result?: ResultData & { url: string } };

const FORMATS: { label: string; value: OutputFormat; dot: string }[] = [
  { label: 'JPG', value: 'image/jpeg', dot: 'bg-amber-400' },
  { label: 'PNG', value: 'image/png', dot: 'bg-blue-500' },
  { label: 'WebP', value: 'image/webp', dot: 'bg-emerald-500' },
  { label: 'AVIF', value: 'image/avif', dot: 'bg-purple-400' },
  { label: 'BMP', value: 'image/bmp', dot: 'bg-orange-400' },
  { label: 'PDF', value: 'application/pdf', dot: 'bg-rose-400' },
];
const LOSSY: OutputFormat[] = ['image/jpeg', 'image/webp', 'image/avif'];
const SUPPORTED_INPUT_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp', 'gif']);
const INPUT_ACCEPT = '.jpg,.jpeg,.png,.webp,.avif,.bmp,.gif,image/jpeg,image/png,image/webp,image/avif,image/bmp,image/gif';
const isSupportedInputFile = (file: File) => {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return SUPPORTED_INPUT_EXTENSIONS.has(extension);
};
const QUALITY_PRESETS = [
  { label: 'Compact', value: 60 },
  { label: 'Balanced', value: 80 },
  { label: 'High', value: 92 },
  { label: 'Best', value: 100 },
];
const SIZE_PRESETS = [
  { label: 'Original', w: '' as const },
  { label: '1920', w: 1920 },
  { label: '1280', w: 1280 },
  { label: '800', w: 800 },
];
const MAX_STORED = 50;
const SETTINGS_KEY = 'imgconv:settings:v1';

const fmtLabel = (f: OutputFormat) => FORMATS.find((x) => x.value === f)?.label ?? f;
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`);
const pctSaved = (o: number, n: number) => (o ? Math.round(((o - n) / o) * 100) : 0);
const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const fileSig = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;
const makeKey = (f: OutputFormat, q: number, w: number | '', h: number | '', aspect: boolean) => [f, LOSSY.includes(f) ? q : '-', w || '-', h || '-', w && h ? (aspect ? 1 : 0) : '-'].join('|');

const saveBlob = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/* ================================================================== */
/* IndexedDB wrapper                                                  */
/* ================================================================== */
const DB_NAME = 'image-converter-v2';
const STORE = 'images';
let dbPromise: Promise<IDBDatabase> | null = null;

const openDb = () => {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error); };
    });
  }
  return dbPromise;
};

async function idb<T = unknown>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
const dbAll = () => idb<Stored[]>('readonly', (s) => s.getAll());
const dbPut = (r: Stored) => idb('readwrite', (s) => s.put(r));
const dbDel = (id: string) => idb('readwrite', (s) => s.delete(id));
const dbClear = () => idb('readwrite', (s) => s.clear());

const toStored = (it: Item): Stored => ({
  id: it.id, file: it.file, name: it.file.name, type: it.file.type,
  lastModified: it.file.lastModified, addedAt: it.addedAt, error: it.error,
  result: it.result && { blob: it.result.blob, name: it.result.name, size: it.result.size, key: it.result.key, format: it.result.format },
});

const fromStored = (s: Stored): Item => {
  const file = s.file instanceof File ? s.file : new File([s.file], s.name, { type: s.type, lastModified: s.lastModified });
  return {
    id: s.id, file, url: URL.createObjectURL(file), addedAt: s.addedAt,
    status: s.error ? 'error' : 'idle', error: s.error,
    result: s.result && { ...s.result, url: URL.createObjectURL(s.result.blob) },
  };
};

/* ================================================================== */
/* Icons                                                              */
/* ================================================================== */
const ShieldIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
const BoltIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;
const SlidersIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="21" x2="4" y2="14" /><line x1="4" y1="10" x2="4" y2="3" /><line x1="12" y1="21" x2="12" y2="12" /><line x1="12" y1="8" x2="12" y2="3" /><line x1="20" y1="21" x2="20" y2="16" /><line x1="20" y1="12" x2="20" y2="3" /><line x1="1" y1="14" x2="7" y2="14" /><line x1="9" y1="8" x2="15" y2="8" /><line x1="17" y1="16" x2="23" y2="16" /></svg>;
const DownloadIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>;
const UploadIcon = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>;

const ICONS: Record<string, React.ReactNode> = {
  shield: <ShieldIcon />,
  bolt: <BoltIcon />,
  sliders: <SlidersIcon />,
  download: <DownloadIcon />,
};

/* ================================================================== */
/* Reusable advertisement and notification components                */
/* ================================================================== */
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
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
      catch { /* Ignore duplicate or unavailable ad requests. */ }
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

type ToastState = { id: number; message: string; type: 'success' | 'error' | 'info' };

function Toast({ toast, onClose }: { toast: ToastState | null; onClose: () => void }) {
  if (!toast) return null;
  const styles = toast.type === 'error'
    ? 'border-rose-200 bg-white text-rose-700 dark:border-rose-500/30 dark:bg-[#24151b] dark:text-rose-300'
    : toast.type === 'success'
      ? 'border-emerald-200 bg-white text-emerald-700 dark:border-emerald-500/30 dark:bg-[#10231e] dark:text-emerald-300'
      : 'border-indigo-200 bg-white text-indigo-700 dark:border-indigo-500/30 dark:bg-[#171c31] dark:text-indigo-300';
  return (
    <div className="pointer-events-none fixed inset-x-3 top-3 z-[120] flex justify-center sm:inset-x-auto sm:right-5 sm:top-5 sm:justify-end">
      <div role="status" aria-live="polite" className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-xl shadow-slate-900/10 ${styles}`}>
        <span className="mt-0.5 text-base">{toast.type === 'error' ? '!' : toast.type === 'success' ? '✓' : 'i'}</span>
        <p className="min-w-0 flex-1 leading-5">{toast.message}</p>
        <button onClick={onClose} aria-label="Close notification" className="rounded-md px-1 text-lg leading-none opacity-60 hover:opacity-100">×</button>
      </div>
    </div>
  );
}

function FirstVisitAdPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm lg:hidden" role="dialog" aria-modal="true" aria-label="Sponsored content">
      <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-white/10 dark:bg-[#111827]">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Sponsored</span>
          <button onClick={onClose} aria-label="Close advertisement" className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-lg text-slate-600 dark:bg-white/10 dark:text-slate-200">×</button>
        </div>
        <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs text-slate-400 dark:border-white/15 dark:bg-white/[0.03]" data-ad-slot={process.env.NEXT_PUBLIC_AD_SLOT_MOBILE_POPUP}>
          Mobile popup ad placement
        </div>
        <p className="mt-3 text-center text-[10px] leading-4 text-slate-400">Connect a provider that explicitly permits modal ad placements. AdSense Vignette ads should use Google Auto Ads.</p>
        <button onClick={onClose} className="mt-3 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white">Continue to Image Converter</button>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Main Page Component                                                */
/* ================================================================== */
export default function Page() {
  const { status, refresh } = useUsage();
  const [items, setItems] = useState<Item[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const update = useCallback((fn: (p: Item[]) => Item[]) => {
    itemsRef.current = fn(itemsRef.current);
    setItems(itemsRef.current);
  }, []);

  const [format, setFormat] = useState<OutputFormat>('image/png');
  const [quality, setQuality] = useState(92);
  const [resizeW, setResizeW] = useState<number | ''>('');
  const [resizeH, setResizeH] = useState<number | ''>('');
  const [maintainAspect, setMaintainAspect] = useState(true);
  
  const [hydrated, setHydrated] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [, setStorageOk] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [drag, setDrag] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showMobileAdPopup, setShowMobileAdPopup] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);

  const showToast = useCallback((message: string, type: ToastState['type'] = 'success') => {
    setToast({ id: Date.now(), message, type });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3600);
  }, []);

  const closeMobileAdPopup = useCallback(() => setShowMobileAdPopup(false), []);

  const batchMax = status?.batchMax ?? 1;
  const lossy = LOSSY.includes(format);
  const key = useMemo(() => makeKey(format, quality, resizeW, resizeH, maintainAspect), [format, quality, resizeW, resizeH, maintainAspect]);
  const isDone = useCallback((i: Item) => i.result?.key === key, [key]);
  const pending = items.filter((i) => !isDone(i));
  const doneCount = items.length - pending.length;
  const withResults = items.filter((i) => i.result);
  const currentStep = items.length === 0 ? 1 : withResults.length > 0 ? 3 : 2;

  // Load State
  useEffect(() => {
    let cancelled = false;
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (FORMATS.some((f) => f.value === s.format)) setFormat(s.format);
        if (typeof s.quality === 'number' && s.quality >= 10 && s.quality <= 100) setQuality(s.quality);
        if (s.resizeW === '' || typeof s.resizeW === 'number') setResizeW(s.resizeW);
        if (s.resizeH === '' || typeof s.resizeH === 'number') setResizeH(s.resizeH);
        if (typeof s.maintainAspect === 'boolean') setMaintainAspect(s.maintainAspect);
      }
    } catch {}
    setSettingsLoaded(true);
    (async () => {
      try {
        const rows = await dbAll();
        if (cancelled) return;
        rows.sort((a, b) => a.addedAt - b.addedAt);
        update(() => rows.map(fromStored));
      } catch { if (!cancelled) { setStorageOk(false); showToast('Could not restore saved images from this browser. Check storage permissions or available space.', 'error'); } }
      finally { if (!cancelled) setHydrated(true); }
    })();
    return () => { cancelled = true; };
  }, [update, showToast]);

  useEffect(() => {
    if (!settingsLoaded) return;
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ format, quality, resizeW, resizeH, maintainAspect })); } catch {}
  }, [settingsLoaded, format, quality, resizeW, resizeH, maintainAspect]);

  useEffect(() => {
    const popupEnabled = process.env.NEXT_PUBLIC_MOBILE_POPUP_AD_ENABLED === 'true';
    const popupSlot = process.env.NEXT_PUBLIC_AD_SLOT_MOBILE_POPUP;
    if (!popupEnabled || !popupSlot) return;
    try {
      const isSmallScreen = window.matchMedia('(max-width: 1023px)').matches;
      const alreadySeen = localStorage.getItem('imgconv:mobile-ad-popup-seen:v1') === '1';
      if (isSmallScreen && !alreadySeen) {
        localStorage.setItem('imgconv:mobile-ad-popup-seen:v1', '1');
        setShowMobileAdPopup(true);
      }
    } catch {
      // Do not repeatedly interrupt visitors when browser storage is unavailable.
    }
  }, []);

  useEffect(() => () => {
    itemsRef.current.forEach((i) => { URL.revokeObjectURL(i.url); if (i.result) URL.revokeObjectURL(i.result.url); });
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const persist = useCallback(async (it: Item) => {
    try { await dbPut(toStored(it)); } catch { setStorageOk(false); showToast('Browser storage is unavailable. Your image may not remain after reload.', 'error'); }
  }, [showToast]);
  const patch = (id: string, p: Partial<Item>) => update((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)));

  // Actions
  const addFiles = async (list: FileList | File[] | null) => {
    if (!list || !list.length) return;
    const selected = Array.from(list);
    const incoming = selected.filter(isSupportedInputFile);
    const rejected = selected.filter((file) => !isSupportedInputFile(file));
    setError(''); setNotice('');
    const rejectedNames = rejected.slice(0, 3).map((file) => file.name).join(', ');
    const rejectedMore = rejected.length > 3 ? ` and ${rejected.length - 3} more` : '';
    if (!incoming.length) {
      const message = rejected.length
        ? `Unsupported file${rejected.length > 1 ? 's' : ''}: ${rejectedNames}${rejectedMore}. Supported: JPG, PNG, WebP, AVIF, BMP and GIF. HEIC/HEIF is not supported.`
        : 'No supported images selected. Choose JPG, PNG, WebP, AVIF, BMP or GIF.';
      setError(message); showToast(message, 'error'); return;
    }
    const seen = new Set(itemsRef.current.map((i) => fileSig(i.file)));
    const fresh = incoming.filter((f) => { const s = fileSig(f); if (seen.has(s)) return false; seen.add(s); return true; });
    if (!fresh.length) { const message = 'Those images are already in your list.'; setNotice(message); showToast(message, 'info'); return; }
    if (itemsRef.current.length + fresh.length > MAX_STORED) { const message = `You can keep up to ${MAX_STORED} images. Remove some first.`; setError(message); showToast(message, 'error'); return; }
    const pendingNow = itemsRef.current.filter((i) => i.result?.key !== key).length;
    if (pendingNow + fresh.length > batchMax) { const message = `Your current limit is ${batchMax} image${batchMax > 1 ? 's' : ''} at a time. Remove pending images or convert this batch first.`; setError(message); showToast(message, 'error'); return; }
    const now = Date.now();
    const added: Item[] = fresh.map((file, n) => ({ id: uid(), file, url: URL.createObjectURL(file), addedAt: now + n, status: 'idle' }));
    update((prev) => [...prev, ...added]);
    if (fresh.length < incoming.length) setNotice('Duplicates were skipped.');
    for (const it of added) await persist(it);
    if (rejected.length) {
      showToast(`Added ${added.length} image${added.length > 1 ? 's' : ''}; skipped unsupported: ${rejectedNames}${rejectedMore}. HEIC/HEIF is not supported.`, 'error');
    } else {
      showToast(`${added.length} image${added.length > 1 ? 's' : ''} added successfully.`);
    }
  };

  const removeItem = async (id: string) => {
    const it = itemsRef.current.find((x) => x.id === id);
    if (it) { URL.revokeObjectURL(it.url); if (it.result) URL.revokeObjectURL(it.result.url); }
    update((prev) => prev.filter((x) => x.id !== id));
    setError(''); setNotice('');
    try { await dbDel(id); } catch { setStorageOk(false); showToast('Image removed from this session, but browser storage could not be updated.', 'error'); return; }
    showToast('Image removed.');
  };

  const clearAll = async () => {
    if (!confirmClear) { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 3000); showToast('Tap Clear all again to remove every saved image.', 'info'); return; }
    setConfirmClear(false);
    itemsRef.current.forEach((i) => { URL.revokeObjectURL(i.url); if (i.result) URL.revokeObjectURL(i.result.url); });
    update(() => []); setError(''); setNotice('');
    try { await dbClear(); } catch { setStorageOk(false); showToast('Images cleared from this session, but browser storage could not be cleared.', 'error'); return; }
    showToast('All uploaded and converted images cleared.');
  };

  const run = async () => {
    if (busy) return;
    const todo = itemsRef.current.filter((i) => i.result?.key !== key);
    if (!todo.length) return;
    if (todo.length > batchMax) { const message = `Your current limit is ${batchMax} image${batchMax > 1 ? 's' : ''} at a time.`; setError(message); showToast(message, 'error'); return; }
    setError(''); setNotice(''); setBusy(true); setProgress({ done: 0, total: todo.length });
    
    try { await api.post('/usage/check', { count: todo.length }); }
    catch (e: any) { const message = e.response?.data?.message || e.message || 'Conversion failed'; setError(message); showToast(message, 'error'); setBusy(false); setProgress(null); return; }

    let ok = 0; let failed = 0;
    for (const it of todo) {
      patch(it.id, { status: 'converting', error: undefined });
      try {
        const blob = await convertImage(it.file, { format, quality: quality / 100, width: resizeW ? Number(resizeW) : undefined, height: resizeH ? Number(resizeH) : undefined, maintainAspect });
        const cur = itemsRef.current.find((x) => x.id === it.id);
        if (!cur) continue;
        if (cur.result) URL.revokeObjectURL(cur.result.url);
        const base = it.file.name.replace(/\.[^.]+$/, '');
        const updated: Item = { ...cur, status: 'idle', error: undefined, result: { blob, name: `${base}.${formatToExtension(format)}`, size: blob.size, key, format, url: URL.createObjectURL(blob) } };
        update((prev) => prev.map((x) => (x.id === it.id ? updated : x)));
        await persist(updated); ok++;
      } catch (e: any) {
        failed++;
        const cur = itemsRef.current.find((x) => x.id === it.id);
        if (!cur) continue;
        const updated: Item = { ...cur, status: 'error', error: e?.message || 'Conversion failed' };
        update((prev) => prev.map((x) => (x.id === it.id ? updated : x)));
        await persist(updated);
      }
      setProgress((p) => (p ? { ...p, done: p.done + 1 } : p));
    }
    try { await refresh(); } catch {}
    if (failed) { const message = `${failed} image${failed > 1 ? 's' : ''} failed. Press Convert to retry just those.`; setError(message); showToast(message, 'error'); }
    else if (ok) { const message = `Converted ${ok} image${ok > 1 ? 's' : ''} successfully.`; setNotice(message); showToast(message); }
    setBusy(false); setProgress(null);
  };

  const downloadAll = async () => {
    try {
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    const used = new Set<string>();
    withResults.forEach((i) => {
      let name = i.result!.name; let n = 1;
      while (used.has(name)) name = name.replace(/(\.[^.]+)$/, `-${n++}$1`);
      used.add(name); zip.file(name, i.result!.blob);
    });
    saveBlob(await zip.generateAsync({ type: 'blob' }), 'converted.zip');
    showToast('ZIP download started.');
    } catch (e: any) { showToast(e?.message || 'Could not create the ZIP download.', 'error'); }
  };



  const [compareId, setCompareId] = useState<string | null>(null);

  return (
    <div className="min-h-screen min-w-0 bg-[#f7f8fc] font-sans text-slate-800 dark:bg-[#090d18] dark:text-slate-100">
      <main>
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
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#f1f2ff] via-[#f8f9ff] to-[#f0edff] dark:from-[#15152b] dark:via-[#101626] dark:to-[#1a1530]">
          <div className="pointer-events-none absolute -right-20 top-0 h-80 w-80 rounded-full bg-violet-300/20 blur-3xl dark:bg-violet-500/10" />
          <div className="mx-auto grid max-w-[1120px] items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.25fr_.85fr] lg:py-16">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-100 bg-white/70 px-3 py-1 text-xs font-semibold text-violet-700 dark:border-violet-400/20 dark:bg-white/5 dark:text-violet-300">
                <span>✧</span> Free · No sign-up needed · Runs in your browser
              </div>
              <h1 className="max-w-[690px] text-[clamp(1.9rem,8vw,2.375rem)] font-extrabold leading-[1.08] tracking-[-.04em] text-slate-950 sm:text-5xl lg:text-[46px] dark:text-white">
                Free online image converter <span className="text-violet-600 dark:text-violet-400">for JPG, PNG, WebP, AVIF and BMP</span>
              </h1>
              <p className="mt-5 max-w-[620px] text-base leading-7 text-slate-600 sm:text-[17px] dark:text-slate-300">
                Change formats, fine-tune quality and resize many images at once. Everything runs in your browser, so your files never leave your device.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#converter" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:bg-indigo-700">Start converting <span>→</span></a>
                <a href="#formats" className="rounded-xl border border-slate-300 bg-white/80 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200">See supported formats</a>
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="relative mx-auto max-w-[410px] rounded-[32px] bg-white/45 p-5 dark:bg-white/[0.04]">
                <div className="absolute -right-2 top-2 h-24 w-24 rounded-full bg-violet-200/40 blur-2xl dark:bg-violet-500/10" />
                <div className="relative grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#171d30]">
                    <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-300 to-violet-200">
                      <svg viewBox="0 0 140 90" className="h-full w-full"><circle cx="108" cy="20" r="10" fill="#fff0a8"/><path d="M0 75 42 25 70 56 95 35 140 82v8H0Z" fill="#4437b8"/><path d="m35 90 42-42 63 42Z" fill="#6956e8"/></svg>
                    </div>
                    <span className="mt-2 inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">JPG</span>
                  </div>
                  <div className="mt-5 rounded-2xl border border-white bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#171d30]">
                    <div className="flex h-24 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-300 to-violet-200">
                      <svg viewBox="0 0 140 90" className="h-full w-full"><circle cx="108" cy="20" r="10" fill="#fff0a8"/><path d="M0 75 42 25 70 56 95 35 140 82v8H0Z" fill="#4437b8"/><path d="m35 90 42-42 63 42Z" fill="#6956e8"/></svg>
                    </div>
                    <span className="mt-2 inline-block rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">WebP</span>
                    <span className="float-right mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-xs text-white">✓</span>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-white px-4 py-3 shadow-sm dark:bg-[#171d30]">
                  <div className="flex items-center gap-3 text-xs text-slate-500"><span>Quality</span><div className="h-1.5 flex-1 rounded-full bg-violet-100"><div className="h-1.5 w-4/5 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"/></div><span className="h-4 w-4 rounded-full border-2 border-violet-600 bg-white"/></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Converter */}
        <section id="converter" className="scroll-mt-20 pb-8 pt-8 lg:pt-10">
          <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-start gap-5 px-4 sm:px-6 2xl:grid-cols-[160px_minmax(0,1040px)_160px]">
            <div className="hidden 2xl:block"><AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_LEFT} label="Left advertisement" minHeight={600} /></div>
            <div className="mx-auto w-full max-w-[1040px] overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_18px_55px_rgba(15,23,42,.07)] dark:border-white/10 dark:bg-[#111827] dark:shadow-black/20">
            <div className="flex flex-col items-stretch gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/[0.025] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold sm:gap-3 sm:text-sm">
                <span className={`rounded-full border px-3 py-1.5 ${currentStep > 1 ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300' : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300'}`}>{currentStep > 1 ? '✓' : '1'} <span className="ml-1">Upload</span></span>
                <span className="h-px w-4 bg-slate-300 sm:w-6 dark:bg-white/15"/>
                <span className={`rounded-full border px-3 py-1.5 ${currentStep === 2 ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300' : currentStep > 2 ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300' : 'border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-white/5'}`}>{currentStep > 2 ? '✓' : '2'} <span className="ml-1">Adjust</span></span>
                <span className="h-px w-4 bg-slate-300 sm:w-6 dark:bg-white/15"/>
                <span className={`rounded-full border px-3 py-1.5 ${currentStep === 3 ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300' : 'border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-white/5'}`}>{currentStep === 3 ? '✓' : '3'} <span className="ml-1">Download</span></span>
              </div>
              <div className="w-fit max-w-full rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[10px] font-medium leading-4 text-amber-800 dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300 sm:text-[11px]">
                ◉ {status && !status.isLoggedIn ? `Guest · ${batchMax} at a time · ${status.remaining} left today` : `Signed in · up to ${batchMax} at a time`}
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_368px]">
              {/* Left panel */}
              <div className="order-1 min-w-0 border-b border-slate-100 p-5 dark:border-white/10 sm:p-6 lg:order-1 lg:border-b-0 lg:border-r">
                {items.length > 0 && (
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">Your images</h2>
                      <p className="mt-0.5 text-[11px] text-slate-500">{items.length} of {batchMax} · Saved in this browser</p>
                    </div>
                    <button onClick={clearAll} className="text-xs font-semibold text-rose-500 hover:text-rose-600">{confirmClear ? 'Click again to clear' : '× Clear all'}</button>
                  </div>
                )}
                {!hydrated ? (
                  <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5"/>
                ) : items.length === 0 ? (
                  <label
                    onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
                    className={`flex min-h-[310px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center transition ${drag ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/10' : 'border-slate-300 bg-slate-50/60 hover:border-violet-400 hover:bg-violet-50/40 dark:border-white/15 dark:bg-white/[0.02]'}`}
                  >
                    <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25"><UploadIcon/><span className="absolute -left-3 -top-2 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-800">JPG</span><span className="absolute -bottom-2 -right-3 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">WebP</span></div>
                    <span className="text-base font-bold text-slate-900 dark:text-white">Drop images here</span>
                    <span className="mt-1 text-sm text-slate-500">or <span className="font-semibold text-violet-600 underline underline-offset-2 dark:text-violet-400">browse your device</span></span>
                    <div className="mt-5 flex flex-wrap justify-center gap-1.5">{['JPG','PNG','WebP','AVIF','BMP','GIF'].map(x=><span key={x} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/5">{x}</span>)}</div>
                    <span className="mt-5 text-xs text-slate-500">Up to {batchMax} image{batchMax > 1 ? 's' : ''} per batch · Files stay in your browser</span>
                    <input type="file" accept={INPUT_ACCEPT} multiple={batchMax > 1} className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}/>
                  </label>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      {items.map((it) => {
                        const done = isDone(it);
                        return <div key={it.id} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.035]">
                          <div className="relative aspect-[4/3] overflow-hidden bg-[conic-gradient(#f1f5f9_25%,#e2e8f0_0_50%,#f1f5f9_0_75%,#e2e8f0_0)] bg-[length:16px_16px] dark:bg-[conic-gradient(#27272a_25%,#18181b_0_50%,#27272a_0_75%,#18181b_0)]">
                            <img src={it.url} alt={it.file.name} className="h-full w-full object-contain"/>
                            {done && <span className="absolute left-2 top-2 rounded-full bg-emerald-600 px-2 py-1 text-[9px] font-bold text-white">✓ Converted</span>}
                            <button onClick={() => removeItem(it.id)} aria-label="Remove image" className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-rose-500 hover:text-white">×</button>
                          </div>
                          <div className="p-2.5"><p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{it.file.name}</p><p className="mt-1 text-[10px] text-slate-500">{kb(it.file.size)} · {it.status === 'converting' ? 'Converting…' : it.error || (done ? 'Converted' : 'Ready')}</p></div>
                        </div>;
                      })}
                    </div>
                    {items.length < batchMax && <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-3 text-sm font-medium text-slate-600 transition hover:border-violet-400 hover:bg-violet-50/50 dark:border-white/15 dark:text-slate-300 dark:hover:bg-violet-500/5"><span className="text-lg">＋</span> Add more images<input type="file" accept={INPUT_ACCEPT} multiple={batchMax > 1} className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}/></label>}
                  </>
                )}

                {withResults.length > 0 && (
                  <div className="mt-6 hidden border-t border-slate-100 pt-5 dark:border-white/10 lg:block">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div><h3 className="text-sm font-bold text-slate-900 dark:text-white">Converted files</h3><p className="mt-0.5 text-[11px] text-slate-500">{withResults.length} of {items.length} images converted</p></div>
                      {withResults.length > 1 && <button onClick={downloadAll} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200">⇩ Download all (.zip)</button>}
                    </div>
                    <div className="space-y-3">
                      {withResults.map((it) => {
                        const r = it.result!;
                        const diff = pctSaved(it.file.size, r.size);
                        return <div key={it.id} className="rounded-2xl border border-slate-200 p-3 dark:border-white/10">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50 dark:border-white/10 dark:bg-white/5"><img src={r.url} alt={r.name} className="h-full w-full object-cover"/></div>
                            <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-slate-900 dark:text-white">{r.name}</p><div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500"><span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-white/10">{fmtLabel(it.file.type as OutputFormat)} </span><span>{kb(it.file.size)}</span><span>→</span><span className="font-semibold text-slate-700 dark:text-slate-300">{kb(r.size)}</span><span className={`rounded px-1.5 py-0.5 font-bold ${diff >= 0 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-amber-50 text-amber-700'}`}>{diff >= 0 ? `-${diff}%` : `+${Math.abs(diff)}%`}</span></div></div>
                          </div>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <button onClick={() => setCompareId(compareId === it.id ? null : it.id)} className="rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200">◎ {compareId === it.id ? 'Hide compare' : 'Compare'}</button>
                            <button onClick={() => { saveBlob(r.blob, r.name); showToast("Image download started."); }} className="rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900">⇩ Download</button>
                          </div>
                          {compareId === it.id && <div className="mt-3 grid grid-cols-2 gap-2"><div><p className="mb-1 text-[10px] font-semibold text-slate-500">Original</p><img src={it.url} alt="Original image" className="h-32 w-full rounded-lg bg-slate-100 object-contain dark:bg-white/5"/></div><div><p className="mb-1 text-[10px] font-semibold text-slate-500">Converted</p><img src={r.url} alt="Converted image" className="h-32 w-full rounded-lg bg-slate-100 object-contain dark:bg-white/5"/></div></div>}
                        </div>;
                      })}
                    </div>
                    <p className="mt-3 text-[10px] leading-5 text-slate-500">Results are saved in this browser together with your images, so you can download them again after a reload.</p>
                  </div>
                )}
              </div>

              {/* Settings panel */}
              <aside className="order-2 flex min-w-0 flex-col p-4 sm:p-6 lg:order-2">
                <div className="mb-6">
                  <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">Output format</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {FORMATS.map((f) => <button key={f.value} onClick={() => setFormat(f.value)} className={`relative flex items-center justify-between rounded-xl border px-3 py-3 text-xs font-bold transition ${format === f.value ? 'border-indigo-600 bg-indigo-50 text-slate-900 ring-1 ring-indigo-200 dark:border-violet-400 dark:bg-violet-500/10 dark:text-white dark:ring-violet-500/20' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-200'}`}>{f.label}<span className={`h-1.5 w-1.5 rounded-full ${f.dot}`}>{format === f.value ? <span className="sr-only">Selected</span> : null}</span>{format === f.value && <span className="absolute right-2 top-1 text-[10px] text-indigo-600 dark:text-violet-300">✓</span>}</button>)}
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">{format === 'image/png' ? 'PNG · Lossless, keeps transparency' : format === 'image/jpeg' ? 'JPG · Best for photos' : format === 'application/pdf' ? 'PDF · For printing & sharing' : `${fmtLabel(format)} · Modern image format`}</p>
                </div>
                <div className="mb-6 space-y-2 lg:hidden">
                  <button onClick={run} disabled={busy || pending.length === 0} className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-500">{busy ? `Converting ${progress?.done ?? 0}/${progress?.total ?? 0}…` : pending.length > 0 ? `Convert ${pending.length} image${pending.length > 1 ? 's' : ''}` : '✓ All images converted'}</button>
                  {withResults.length > 0 && <button onClick={() => setDownloadModalOpen(true)} className="w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-100">↓ Download images ({withResults.length})</button>}
                  {busy && progress && <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{width:`${progress.total ? progress.done/progress.total*100 : 0}%`}}/></div>}
                </div>
                <div className={`mb-6 ${lossy ? '' : 'opacity-60'}`}>
                  <div className="mb-2 flex items-center justify-between"><h3 className="text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">Quality</h3>{lossy ? <span className="text-xs font-bold text-indigo-600 dark:text-violet-300">{quality}%</span> : <span className="rounded bg-slate-100 px-2 py-1 text-[10px] text-slate-500 dark:bg-white/10">Not used for {fmtLabel(format)}</span>}</div>
                  <input type="range" min={10} max={100} step={1} value={quality} disabled={!lossy} onChange={(e) => setQuality(Number(e.target.value))} className="h-2 w-full cursor-pointer accent-indigo-600 disabled:cursor-not-allowed"/>
                  <div className="mt-1 flex justify-between text-[10px] text-slate-500"><span>Smaller file</span><span>Higher quality</span></div>
                  <div className="mt-3 grid grid-cols-4 gap-1.5">{QUALITY_PRESETS.map((p)=><button key={p.value} disabled={!lossy} onClick={()=>setQuality(p.value)} className={`rounded-lg border py-2 text-center disabled:cursor-not-allowed ${quality===p.value && lossy ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-violet-400 dark:bg-violet-500/10 dark:text-violet-300' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}><span className="block text-[10px] font-bold">{p.label}</span><span className="text-[9px] opacity-70">{p.value}%</span></button>)}</div>
                  {!lossy && <p className="mt-2 text-[10px] leading-4 text-slate-500">PNG and BMP are lossless, so there is no quality setting to adjust.</p>}
                </div>
                <div className="mb-6">
                  <h3 className="mb-3 text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">Resize <span className="font-normal normal-case tracking-normal">(optional)</span></h3>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Width<div className="mt-1 flex items-center rounded-xl border border-slate-200 px-3 dark:border-white/10"><input type="number" min="1" placeholder="Auto" value={resizeW} onChange={(e)=>setResizeW(e.target.value ? Math.max(1,Number(e.target.value)) : '')} className="w-full min-w-0 bg-transparent py-3 text-sm outline-none dark:text-white"/><span className="text-[10px] text-slate-400">px</span></div></label>
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">Height<div className="mt-1 flex items-center rounded-xl border border-slate-200 px-3 dark:border-white/10"><input type="number" min="1" placeholder="Auto" value={resizeH} onChange={(e)=>setResizeH(e.target.value ? Math.max(1,Number(e.target.value)) : '')} className="w-full min-w-0 bg-transparent py-3 text-sm outline-none dark:text-white"/><span className="text-[10px] text-slate-400">px</span></div></label>
                  </div>
                  <div className="mt-3 flex items-center justify-between"><span className="text-xs font-medium text-slate-700 dark:text-slate-300">Keep aspect ratio</span><button type="button" role="switch" aria-checked={maintainAspect} onClick={()=>setMaintainAspect(!maintainAspect)} className={`relative h-6 w-11 rounded-full transition ${maintainAspect ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-white/20'}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${maintainAspect ? 'left-6' : 'left-1'}`}/></button></div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5"><span className="mr-1 text-[10px] text-slate-500">Fit to width</span>{SIZE_PRESETS.map((p)=><button key={p.label} onClick={()=>{setResizeW(p.w);setResizeH('');}} className={`rounded-full border px-2.5 py-1 text-[10px] font-medium ${resizeW===p.w && resizeH==='' ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-violet-400/40 dark:bg-violet-500/10 dark:text-violet-300' : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'}`}>{p.label}</button>)}</div>
                </div>
                <div className="mt-auto hidden border-t border-slate-100 pt-4 dark:border-white/10 lg:block">
                  <button onClick={run} disabled={busy || pending.length === 0} className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-500">{busy ? `Converting ${progress?.done ?? 0}/${progress?.total ?? 0}…` : pending.length > 0 ? `Convert ${pending.length} image${pending.length > 1 ? 's' : ''}` : '✓ All images converted'}</button>
                  {busy && progress && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{width:`${progress.total ? progress.done/progress.total*100 : 0}%`}}/></div>}
                  {error && <p className="mt-2 text-center text-xs text-rose-500">{error}</p>}
                  {notice && <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-center text-xs text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">{notice}</p>}
                  {doneCount > 0 && !notice && <p className="mt-2 text-center text-[11px] text-slate-500">Converted {doneCount} image{doneCount > 1 ? 's' : ''}.</p>}
                </div>
              </aside>
            </div>
            </div>
            <div className="hidden 2xl:block"><AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_RIGHT} label="Right advertisement" minHeight={600} /></div>
          </div>
        </section>

        {/* Benefits */}
        <section className="mx-auto grid max-w-[1120px] grid-cols-1 gap-3 px-4 py-3 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {FEATURES.map((f)=><div key={f.n} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#111827]"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">{ICONS[f.icon]}</div><div><h3 className="text-sm font-bold text-slate-900 dark:text-white">{f.n}</h3><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{f.d}</p></div></div>)}
        </section>

        <div className="mx-auto my-5 max-w-[1120px] px-4 sm:px-6">
          <AdSlot slot={process.env.NEXT_PUBLIC_AD_SLOT_MIDDLE} label="Middle advertisement" minHeight={100} />
        </div>

        <section id="formats" className="mx-auto max-w-[1120px] scroll-mt-24 px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">Supported image formats</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Choose the format that works best for your images.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{FORMATS.map((f)=><div key={f.value} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#111827]"><span className={`mb-3 block h-2 w-2 rounded-full ${f.dot}`}/><p className="text-sm font-bold text-slate-900 dark:text-white">{f.label}</p><p className="mt-1 text-[11px] text-slate-500">{f.value === 'image/png' ? 'Transparent & lossless' : f.value === 'application/pdf' ? 'Share & print' : 'Image conversion'}</p></div>)}</div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-[1120px] scroll-mt-24 px-4 pb-14 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">How to convert images online</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">{[{n:'1',t:'Add your images',d:'Drag and drop your images or browse your device to select files.'},{n:'2',t:'Choose format and quality',d:'Select an output format, adjust quality and resize to your required dimensions.'},{n:'3',t:'Download your files',d:'Convert your images and download them individually or together as a ZIP.'}].map(x=><div key={x.n} className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-white/10 dark:bg-[#111827]"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">{x.n}</span><h3 className="mt-4 font-bold text-slate-900 dark:text-white">{x.t}</h3><p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{x.d}</p></div>)}</div>
        </section>

        <section id="faq" className="mx-auto max-w-[900px] scroll-mt-24 px-4 pb-20 sm:px-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">Frequently asked questions</h2>
          <div className="mt-6 space-y-3">{FAQ.map((f)=><details key={f.q} className="group rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#111827]"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 dark:text-white">{f.q}<span className="text-slate-400 transition group-open:rotate-180">⌄</span></summary><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{f.a}</p></details>)}</div>
        </section>
      </main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 dark:border-white/10 dark:bg-[#0d1220]">© {new Date().getFullYear()} Image Tools. Your images stay on your device.</footer>
      <Toast toast={toast} onClose={() => setToast(null)} />
      {downloadModalOpen && (
        <div className="fixed inset-0 z-[130] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Download converted images">
          <div className="max-h-[85vh] w-full max-w-lg overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#111827] sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-white/10">
              <div><h2 className="text-base font-bold text-slate-900 dark:text-white">Your converted images</h2><p className="mt-1 text-xs text-slate-500">{withResults.length} image{withResults.length === 1 ? '' : 's'} ready to download</p></div>
              <button onClick={() => setDownloadModalOpen(false)} aria-label="Close download popup" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 dark:bg-white/10 dark:text-slate-200">×</button>
            </div>
            <div className="max-h-[52vh] space-y-2 overflow-y-auto p-4">
              {withResults.map((it) => (
                <div key={it.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-white/10">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-white/5"><img src={it.result!.url} alt={it.result!.name} className="h-full w-full object-cover" /></div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{it.result!.name}</p><p className="text-xs text-slate-500">{kb(it.result!.size)}</p></div>
                  <button onClick={() => { saveBlob(it.result!.blob, it.result!.name); showToast(`Downloading ${it.result!.name}`); }} className="shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">Download</button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-2 border-t border-slate-100 p-4 dark:border-white/10 sm:grid-cols-[1fr_auto]">
              <button onClick={() => void downloadAll()} className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white dark:bg-white dark:text-slate-900">↓ Download all as ZIP</button>
              <button onClick={() => setDownloadModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 dark:border-white/10 dark:text-slate-200">Close</button>
            </div>
          </div>
        </div>
      )}
      <FirstVisitAdPopup open={showMobileAdPopup} onClose={closeMobileAdPopup} />
    </div>
  );
}
