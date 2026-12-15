'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Upload, Maximize2, X, ZoomIn } from 'lucide-react';
import { api } from '@/lib/api';
import { useUsage } from '@/lib/useUsage';

// Browser-only persistence for Image Resizer and Cropper. Files and Blobs stay in IndexedDB.
const DB_NAME = '87tools-image-edit-local-v1';
const STORE_NAME = 'tool-sessions';

type StoredRecord = { key: string; value: unknown };

function openImageEditDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB is not available in this browser.'));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open local image storage.'));
  });
}

async function readImageEditSession<T>(key: string): Promise<T | null> {
  const db = await openImageEditDB();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key);
    request.onsuccess = () => {
      db.close();
      resolve(((request.result as StoredRecord | undefined)?.value as T) ?? null);
    };
    request.onerror = () => {
      db.close();
      reject(request.error ?? new Error('Could not read local image storage.'));
    };
  });
}

async function writeImageEditSession<T>(key: string, value: T): Promise<void> {
  const db = await openImageEditDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ key, value } satisfies StoredRecord);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Could not save to local image storage.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('Local image storage transaction was aborted.'));
    };
  });
}

type ImageItem = {
  id: string;
  file: File;
  url: string;
};

type ResizeResult = {
  id: string;
  name: string;
  blob: Blob;
  url: string;
  width: number;
  height: number;
};

type Preview = { url: string; name: string; size?: number; label: string };
type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';

const FORMATS: { label: string; value: OutputFormat; ext: string; dot: string; hint: string }[] = [
  { label: 'JPG', value: 'image/jpeg', ext: 'jpg', dot: 'bg-amber-400', hint: 'JPG · Best for photos & small sizes' },
  { label: 'PNG', value: 'image/png', ext: 'png', dot: 'bg-blue-500', hint: 'PNG · Lossless, keeps transparency' },
  { label: 'WebP', value: 'image/webp', ext: 'webp', dot: 'bg-emerald-500', hint: 'WebP · Modern compact web format' },
];

const SIZE_PRESETS = [
  { label: '1920', w: 1920 },
  { label: '1280', w: 1280 },
  { label: '800', w: 800 },
];

const uid = () => Math.random().toString(36).slice(2, 11);
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`);
const pctSaved = (o: number, n: number) => (o ? Math.round(((o - n) / o) * 100) : 0);

export default function ImageResizer() {
  const { status, refresh } = useUsage();

  const [files, setFiles] = useState<ImageItem[]>([]);
  const [results, setResults] = useState<ResizeResult[]>([]);
  const [width, setWidth] = useState<number | ''>('');
  const [height, setHeight] = useState<number | ''>('');
  const [maintainAspect, setMaintainAspect] = useState(true);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [restored, setRestored] = useState(false);
  const [drag, setDrag] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const batchMax = status?.batchMax ?? 1;
  const firstFile = files[0];
  const currentStep = files.length === 0 ? 1 : results.length > 0 ? 3 : 2;
  const currentFormatMeta = FORMATS.find((f) => f.value === format) ?? FORMATS[0];

  const closePreview = useCallback(() => setPreview(null), []);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview, closePreview]);

  const clearResults = () => {
    results.forEach((item) => URL.revokeObjectURL(item.url));
    setResults([]);
  };

  // Restore this tool's own session from browser IndexedDB (never sent to the backend).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await readImageEditSession<any>('image-resizer');
        if (cancelled) return;
        if (saved) {
          setFiles((saved.files ?? []).map((item: any) => ({ ...item, url: URL.createObjectURL(item.file) })));
          setResults((saved.results ?? []).map((item: any) => ({ ...item, url: URL.createObjectURL(item.blob) })));
          setWidth(saved.settings?.width ?? '');
          setHeight(saved.settings?.height ?? '');
          setMaintainAspect(saved.settings?.maintainAspect ?? true);
          setFormat(saved.settings?.format ?? 'image/jpeg');
        }
      } catch {
        if (!cancelled) setNotice('Could not restore the previous session from this browser.');
      } finally {
        if (!cancelled) setRestored(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!restored) return;
    const timer = window.setTimeout(() => {
      void writeImageEditSession('image-resizer', {
        files: files.map(({ id, file }) => ({ id, file })),
        results: results.map(({ id, name, blob, width, height }) => ({ id, name, blob, width, height })),
        settings: { width, height, maintainAspect, format },
      }).catch(() => setNotice('Local storage is full or unavailable. Download your results to keep a copy.'));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [restored, files, results, width, height, maintainAspect, format]);

  const filesRef = useRef(files);
  const resultsRef = useRef(results);
  filesRef.current = files;
  resultsRef.current = results;
  useEffect(
    () => () => {
      filesRef.current.forEach((item) => URL.revokeObjectURL(item.url));
      resultsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    },
    [],
  );

  const addFiles = (list: FileList | File[] | null) => {
    if (!restored || !list) return;

    const incoming = Array.from(list).filter((file) => file.type.startsWith('image/'));
    setError('');
    setNotice('');

    if (!incoming.length) {
      setError('Please select valid image files.');
      return;
    }

    const spaceLeft = batchMax - files.length;
    if (spaceLeft <= 0) {
      setError(`Your current limit is ${batchMax} image${batchMax > 1 ? 's' : ''} at a time.`);
      return;
    }

    const selected = incoming.slice(0, spaceLeft);
    if (selected.length < incoming.length) {
      setNotice(`Added ${selected.length} image${selected.length > 1 ? 's' : ''}. Maximum ${batchMax} allowed.`);
    }

    const mapped = selected.map((file) => ({
      id: uid(),
      file,
      url: URL.createObjectURL(file),
    }));

    clearResults();
    setFiles((prev) => [...prev, ...mapped]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    const target = files.find((item) => item.id === id);
    if (target) URL.revokeObjectURL(target.url);

    setFiles((prev) => prev.filter((item) => item.id !== id));
    clearResults();
    setError('');
    setNotice('');
  };

  const clearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setConfirmClear(false);
    files.forEach((item) => URL.revokeObjectURL(item.url));
    clearResults();

    setFiles([]);
    setWidth('');
    setHeight('');
    setError('');
    setNotice('');

    if (inputRef.current) inputRef.current.value = '';
  };

  const loadImage = (file: File): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`Could not load ${file.name}`));
      };

      img.src = url;
    });

  const onWidthChange = async (value: number | '') => {
    setWidth(value);
    if (!maintainAspect || !value || !firstFile) return;

    try {
      const img = await loadImage(firstFile.file);
      setHeight(Math.round((img.height / img.width) * Number(value)));
    } catch {
      setError('Could not read image dimensions.');
    }
  };

  const onHeightChange = async (value: number | '') => {
    setHeight(value);
    if (!maintainAspect || !value || !firstFile) return;

    try {
      const img = await loadImage(firstFile.file);
      setWidth(Math.round((img.width / img.height) * Number(value)));
    } catch {
      setError('Could not read image dimensions.');
    }
  };

  const resizeImage = async (item: ImageItem): Promise<ResizeResult> => {
    const img = await loadImage(item.file);

    let outputWidth = Number(width);
    let outputHeight = Number(height);

    if (maintainAspect) {
      const ratio = img.width / img.height;

      if (width && height) {
        const scale = Math.min(Number(width) / img.width, Number(height) / img.height);
        outputWidth = Math.max(1, Math.round(img.width * scale));
        outputHeight = Math.max(1, Math.round(img.height * scale));
      } else if (width) {
        outputHeight = Math.round(Number(width) / ratio);
      } else if (height) {
        outputWidth = Math.round(Number(height) * ratio);
      }
    } else {
      outputWidth = Number(width) || img.width;
      outputHeight = Number(height) || img.height;
    }

    if (!outputWidth || !outputHeight) {
      throw new Error('Please enter a valid width or height.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = outputWidth;
    canvas.height = outputHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported by your browser.');

    ctx.drawImage(img, 0, 0, outputWidth, outputHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error(`Could not resize ${item.file.name}`));
        },
        format,
        0.92,
      );
    });

    const extension = FORMATS.find((item) => item.value === format)?.ext ?? 'jpg';
    const baseName = item.file.name.replace(/\.[^.]+$/, '');

    return {
      id: item.id,
      name: `${baseName}-resized.${extension}`,
      blob,
      url: URL.createObjectURL(blob),
      width: outputWidth,
      height: outputHeight,
    };
  };

  const resize = async () => {
    if (!files.length || (!width && !height) || busy) return;

    setBusy(true);
    setError('');
    setNotice('');
    clearResults();

    try {
      await api.post('/usage/check', { count: files.length });

      const output: ResizeResult[] = [];
      for (const item of files) {
        output.push(await resizeImage(item));
      }

      setResults(output);
      setNotice(`Resized ${output.length} image${output.length > 1 ? 's' : ''} successfully.`);

      try {
        await refresh();
      } catch {
        // The resize result is already available.
      }
    } catch (err: any) {
      const message = err.response?.data?.message || err.message || 'Image resizing failed.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const downloadOne = (item: ResizeResult) => {
    const link = document.createElement('a');
    link.href = item.url;
    link.download = item.name;
    link.click();
  };

  const downloadAll = async () => {
    if (!results.length) return;

    const zip = new JSZip();
    results.forEach((item) => {
      zip.file(item.name, item.blob);
    });

    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'resized-images.zip';
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const actionButton = (
    <button
      type="button"
      onClick={resize}
      disabled={!restored || busy || !files.length || (!width && !height)}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-500"
    >
      <Maximize2 size={16} />
      {!restored
        ? 'Restoring…'
        : busy
          ? 'Resizing…'
          : !files.length
            ? 'Add images to resize'
            : !width && !height
              ? 'Enter width or height'
              : `Resize ${files.length} image${files.length > 1 ? 's' : ''}`}
    </button>
  );

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111827]">
      {/* Header bar: steps + limit (Responsive & Matched 1:1 with ImageCropper) */}
      <div className="flex flex-col items-start justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.025] sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold sm:gap-2.5 sm:text-xs">
          <span
            className={`rounded-full border px-2.5 py-1 sm:px-3 sm:py-1.5 ${
              currentStep > 1
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300'
            }`}
          >
            {currentStep > 1 ? '✓' : '1'} <span className="ml-0.5">Upload</span>
          </span>
          <span className="h-px w-3 bg-slate-300 sm:w-5 dark:bg-white/15" />
          <span
            className={`rounded-full border px-2.5 py-1 sm:px-3 sm:py-1.5 ${
              currentStep === 2
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300'
                : currentStep > 2
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-white/5'
            }`}
          >
            {currentStep > 2 ? '✓' : '2'} <span className="ml-0.5">Adjust</span>
          </span>
          <span className="h-px w-3 bg-slate-300 sm:w-5 dark:bg-white/15" />
          <span
            className={`rounded-full border px-2.5 py-1 sm:px-3 sm:py-1.5 ${
              currentStep === 3
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-violet-400/30 dark:bg-violet-500/10 dark:text-violet-300'
                : 'border-slate-200 bg-white text-slate-500 dark:border-white/10 dark:bg-white/5'
            }`}
          >
            {currentStep === 3 ? '✓' : '3'} <span className="ml-0.5">Download</span>
          </span>
        </div>

        <div className="w-fit max-w-full rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-medium text-amber-800 sm:text-[11px] dark:border-amber-400/20 dark:bg-amber-500/10 dark:text-amber-300">
          ◉{' '}
          {status && !status.isLoggedIn
            ? `Guest · ${batchMax} max · ${status.remaining} left`
            : `Signed in · up to ${batchMax}`}
        </div>
      </div>

      {/* Mobile-only: Action button at top */}
      <div className="border-b border-slate-100 px-4 py-3.5 dark:border-white/10 lg:hidden">
        {actionButton}
        {error && <p className="mt-2 text-center text-xs text-rose-500">{error}</p>}
        {notice && (
          <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-center text-xs text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
            {notice}
          </p>
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)]">
        {/* Left panel: Upload, Queue & Resized Results */}
        <div className="min-w-0 border-b border-slate-100 p-3.5 dark:border-white/10 sm:p-6 lg:border-b-0 lg:border-r">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple={batchMax > 1}
            className="sr-only"
            onChange={(e) => addFiles(e.target.files)}
          />

          {files.length > 0 && (
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Your images</h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {files.length} of {batchMax} · Saved in this browser
                </p>
              </div>
              <button
                type="button"
                onClick={clearAll}
                className="shrink-0 text-xs font-semibold text-rose-500 hover:text-rose-600"
              >
                {confirmClear ? 'Click again to clear' : '× Clear all'}
              </button>
            </div>
          )}

          {!restored ? (
            <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
          ) : files.length === 0 ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDrag(true);
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDrag(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition sm:min-h-[310px] ${
                drag
                  ? 'border-violet-500 bg-violet-50 dark:bg-violet-500/10'
                  : 'border-slate-300 bg-slate-50/60 hover:border-violet-400 hover:bg-violet-50/40 dark:border-white/15 dark:bg-white/[0.02]'
              }`}
            >
              <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25">
                <Upload size={24} />
                <span className="absolute -left-3 -top-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  JPG
                </span>
                <span className="absolute -bottom-2 -right-3 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  WebP
                </span>
              </div>
              <span className="text-base font-bold text-slate-900 dark:text-white">Drop images here</span>
              <span className="mt-1 text-sm text-slate-500">
                or{' '}
                <span className="font-semibold text-violet-600 underline underline-offset-2 dark:text-violet-400">
                  browse your device
                </span>
              </span>
              <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                {['JPG', 'PNG', 'WebP', 'GIF'].map((x) => (
                  <span
                    key={x}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-500 dark:border-white/10 dark:bg-white/5"
                  >
                    {x}
                  </span>
                ))}
              </div>
              <span className="mt-4 text-xs text-slate-500">
                Up to {batchMax} image{batchMax > 1 ? 's' : ''} per batch · Files stay in your browser
              </span>
            </div>
          ) : (
            <>
              <div className="grid min-w-0 grid-cols-2 gap-2 sm:gap-4">
                {files.map((item) => {
                  const done = results.some((r) => r.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.035]"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-[conic-gradient(#f1f5f9_25%,#e2e8f0_0_50%,#f1f5f9_0_75%,#e2e8f0_0)] bg-[length:16px_16px] dark:bg-[conic-gradient(#27272a_25%,#18181b_0_50%,#27272a_0_75%,#18181b_0)]">
                        <img src={item.url} alt={item.file.name} className="h-full w-full object-contain" />
                        {done && (
                          <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white sm:left-2 sm:top-2 sm:py-1">
                            ✓ Resized
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeFile(item.id)}
                          aria-label={`Remove ${item.file.name}`}
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-rose-500 hover:text-white sm:right-2 sm:top-2 sm:h-7 sm:w-7"
                        >
                          <X size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPreview({
                              url: item.url,
                              name: item.file.name,
                              size: item.file.size,
                              label: 'Original image',
                            })
                          }
                          aria-label={`Zoom ${item.file.name}`}
                          className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-full bg-slate-900/80 px-2 py-1 text-[10px] font-semibold text-white shadow hover:bg-slate-900 sm:bottom-2 sm:right-2 sm:px-2.5 sm:py-1.5 sm:text-[11px]"
                        >
                          <ZoomIn size={12} /> <span className="hidden sm:inline">Zoom</span>
                        </button>
                      </div>
                      <div className="p-2 sm:p-2.5">
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {item.file.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {kb(item.file.size)} · {busy ? 'Resizing…' : done ? 'Resized' : 'Ready'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {files.length < batchMax && (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-violet-400 hover:bg-violet-50/50 sm:text-sm dark:border-white/15 dark:text-slate-300 dark:hover:bg-violet-500/5"
                >
                  <span className="text-base">＋</span> Add more images
                </button>
              )}
            </>
          )}

          {/* Resized Files Results List */}
          {results.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-5 dark:border-white/10">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Resized files</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {results.length} image{results.length > 1 ? 's' : ''} ready to download
                  </p>
                </div>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={downloadAll}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
                  >
                    ⇩ Download all (.zip)
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {results.map((r) => {
                  const source = files.find((f) => f.id === r.id);
                  const diff = source ? pctSaved(source.file.size, r.blob.size) : 0;
                  return (
                    <div key={r.id} className="rounded-2xl border border-slate-200 p-3 dark:border-white/10">
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setPreview({
                              url: r.url,
                              name: r.name,
                              size: r.blob.size,
                              label: `Resized (${r.width}×${r.height}px)`,
                            })
                          }
                          aria-label={`Zoom ${r.name}`}
                          className="group/thumb relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50 sm:h-14 sm:w-14 dark:border-white/10 dark:bg-white/5"
                        >
                          <img src={r.url} alt={r.name} className="h-full w-full object-cover" />
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover/thumb:bg-slate-900/40 group-hover/thumb:opacity-100">
                            <ZoomIn size={14} />
                          </span>
                        </button>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{r.name}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-bold dark:bg-white/10">
                              {r.width} × {r.height} px
                            </span>
                            {source && (
                              <>
                                <span>{kb(source.file.size)}</span>
                                <span>→</span>
                              </>
                            )}
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {kb(r.blob.size)}
                            </span>
                            {source && (
                              <span
                                className={`rounded px-1.5 py-0.5 font-bold ${
                                  diff >= 0
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {diff >= 0 ? `-${diff}%` : `+${Math.abs(diff)}%`}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPreview({
                              url: r.url,
                              name: r.name,
                              size: r.blob.size,
                              label: `Resized (${r.width}×${r.height}px)`,
                            })
                          }
                          className="flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
                        >
                          <ZoomIn size={13} /> <span className="truncate">Zoom</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCompareId(compareId === r.id ? null : r.id)}
                          className="truncate rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
                        >
                          {compareId === r.id ? 'Hide' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOne(r)}
                          className="truncate rounded-lg bg-slate-900 px-2 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                        >
                          ⇩ Save
                        </button>
                      </div>

                      {compareId === r.id && source && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div className="min-w-0">
                            <p className="mb-1 truncate text-[11px] font-semibold text-slate-500">Original</p>
                            <img
                              src={source.url}
                              alt="Original image"
                              className="h-28 w-full rounded-lg bg-slate-100 object-contain sm:h-32 dark:bg-white/5"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="mb-1 truncate text-[11px] font-semibold text-slate-500">
                              Resized ({r.width}×{r.height})
                            </p>
                            <img
                              src={r.url}
                              alt="Resized image"
                              className="h-28 w-full rounded-lg bg-slate-100 object-contain sm:h-32 dark:bg-white/5"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right panel: Resize Settings (Responsive & Matched 1:1 with ImageCropper) */}
        <aside className="flex min-w-0 flex-col p-4 sm:p-6">
          <div className="mb-5">
            <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">
              Dimensions
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0 text-xs font-medium text-slate-600 dark:text-slate-300">
                Width
                <div className="mt-1 flex items-center rounded-xl border border-slate-200 px-2.5 dark:border-white/10">
                  <input
                    type="number"
                    min="1"
                    placeholder="Width"
                    value={width}
                    onChange={(e) => onWidthChange(e.target.value ? Math.max(1, Number(e.target.value)) : '')}
                    className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none dark:text-white"
                  />
                  <span className="text-[11px] text-slate-400">px</span>
                </div>
              </label>

              <label className="min-w-0 text-xs font-medium text-slate-600 dark:text-slate-300">
                Height
                <div className="mt-1 flex items-center rounded-xl border border-slate-200 px-2.5 dark:border-white/10">
                  <input
                    type="number"
                    min="1"
                    placeholder="Height"
                    value={height}
                    onChange={(e) => onHeightChange(e.target.value ? Math.max(1, Number(e.target.value)) : '')}
                    className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none dark:text-white"
                  />
                  <span className="text-[11px] text-slate-400">px</span>
                </div>
              </label>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Keep aspect ratio</span>
              <button
                type="button"
                role="switch"
                aria-checked={maintainAspect}
                aria-label="Keep aspect ratio"
                onClick={() => setMaintainAspect(!maintainAspect)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  maintainAspect ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-white/20'
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${
                    maintainAspect ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] text-slate-500">Fit to width</span>
              {SIZE_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => void onWidthChange(p.w)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    width === p.w
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-violet-400/40 dark:bg-violet-500/10 dark:text-violet-300'
                      : 'border-slate-200 text-slate-600 dark:border-white/10 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">
              Output format
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {FORMATS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFormat(f.value)}
                  aria-pressed={format === f.value}
                  className={`relative flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                    format === f.value
                      ? 'border-indigo-600 bg-indigo-50 text-slate-900 ring-1 ring-indigo-200 dark:border-violet-400 dark:bg-violet-500/10 dark:text-white dark:ring-violet-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-200'
                  }`}
                >
                  <span>{f.label}</span>
                  <span className="flex items-center gap-1">
                    {format === f.value && (
                      <span className="text-[11px] text-indigo-600 dark:text-violet-300">✓</span>
                    )}
                    <span className={`h-1.5 w-1.5 rounded-full ${f.dot}`} />
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">{currentFormatMeta.hint}</p>
          </div>

          {/* Desktop: Resize button in sidebar */}
          <div className="mt-auto hidden border-t border-slate-100 pt-4 dark:border-white/10 lg:block">
            {actionButton}
            {error && <p className="mt-2 text-center text-xs text-rose-500">{error}</p>}
            {notice && (
              <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-center text-xs text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                {notice}
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Image Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 z-[125] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Image preview"
          onClick={closePreview}
        >
          <div
            className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-[#111827]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/10">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[.1em] text-violet-600 dark:text-violet-300">
                  {preview.label}
                </p>
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{preview.name}</p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {preview.size !== undefined && (
                  <span className="text-xs text-slate-500">{kb(preview.size)}</span>
                )}
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Close preview"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-xl text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/20"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[conic-gradient(#f1f5f9_25%,#e2e8f0_0_50%,#f1f5f9_0_75%,#e2e8f0_0)] bg-[length:20px_20px] p-3 dark:bg-[conic-gradient(#27272a_25%,#18181b_0_50%,#27272a_0_75%,#18181b_0)]">
              <img src={preview.url} alt={preview.name} className="max-h-[75vh] w-auto max-w-full object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}