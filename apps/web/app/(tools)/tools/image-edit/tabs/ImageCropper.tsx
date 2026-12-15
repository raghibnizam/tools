'use client';
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Crop, Image as ImageIcon, Upload, X, Check, RotateCcw, ZoomIn } from 'lucide-react';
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

type CropRect = { x: number; y: number; w: number; h: number };
type CropFile = { id: string; file: File; url: string; width: number; height: number };
type CropResult = { id: string; name: string; blob: Blob; url: string; width: number; height: number };
type Preview = { url: string; name: string; size?: number; label: string };
type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';
type DragMode = 'move' | 'draw' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

type DragState = {
  mode: DragMode;
  startClientX: number;
  startClientY: number;
  startImgX: number;
  startImgY: number;
  startCrop: CropRect;
  scaleX: number;
  scaleY: number;
  imgW: number;
  imgH: number;
  ratio: number;
};

const FORMATS: { label: string; value: OutputFormat; ext: string; dot: string }[] = [
  { label: 'JPG', value: 'image/jpeg', ext: 'jpg', dot: 'bg-amber-400' },
  { label: 'PNG', value: 'image/png', ext: 'png', dot: 'bg-blue-500' },
  { label: 'WebP', value: 'image/webp', ext: 'webp', dot: 'bg-emerald-500' },
];

const PRESETS = [
  { label: 'Free', ratio: 0 },
  { label: '1:1', ratio: 1 },
  { label: '16:9', ratio: 16 / 9 },
  { label: '9:16', ratio: 9 / 16 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '3:2', ratio: 3 / 2 },
];

const MIN_CROP_PX = 24;
const uid = () => Math.random().toString(36).slice(2, 11);
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(2)} MB` : `${(n / 1024).toFixed(1)} KB`);
const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

export default function ImageCropper() {
  const { status, refresh } = useUsage();
  const [files, setFiles] = useState<CropFile[]>([]);
  const [activeId, setActiveId] = useState('');
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 1, h: 1 });
  const [results, setResults] = useState<CropResult[]>([]);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [restored, setRestored] = useState(false);
  const [preset, setPreset] = useState('Free');
  const [isDragging, setIsDragging] = useState(false);
  const [dragUpload, setDragUpload] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const batchMax = status?.batchMax ?? 1;
  const active = files.find((item) => item.id === activeId) ?? files[0];
  const currentStep = files.length === 0 ? 1 : results.length > 0 ? 3 : 2;
  const activeRatio = PRESETS.find((p) => p.label === preset)?.ratio ?? 0;

  const closePreview = useCallback(() => setPreview(null), []);

  useEffect(() => {
    if (!preview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview, closePreview]);

  // Smooth Pointer Dragging (Move, Draw, Corners & Edges)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const st = dragRef.current;
      if (!st) return;
      if (e.cancelable) e.preventDefault();

      const dx = (e.clientX - st.startClientX) * st.scaleX;
      const dy = (e.clientY - st.startClientY) * st.scaleY;
      const minW = Math.min(MIN_CROP_PX, st.imgW);
      const minH = Math.min(MIN_CROP_PX, st.imgH);
      const { startCrop, imgW, imgH, ratio, mode } = st;

      if (mode === 'move') {
        const nx = clamp(Math.round(startCrop.x + dx), 0, Math.max(0, imgW - startCrop.w));
        const ny = clamp(Math.round(startCrop.y + dy), 0, Math.max(0, imgH - startCrop.h));
        setCrop({ x: nx, y: ny, w: startCrop.w, h: startCrop.h });
        return;
      }

      if (mode === 'draw') {
        const curX = clamp(st.startImgX + dx, 0, imgW);
        const curY = clamp(st.startImgY + dy, 0, imgH);
        const anchorX = st.startImgX;
        const anchorY = st.startImgY;

        if (ratio <= 0) {
          let x = Math.min(anchorX, curX);
          let y = Math.min(anchorY, curY);
          const w = Math.max(minW, Math.abs(curX - anchorX));
          const h = Math.max(minH, Math.abs(curY - anchorY));
          if (x + w > imgW) x = Math.max(0, imgW - w);
          if (y + h > imgH) y = Math.max(0, imgH - h);
          setCrop({
            x: Math.round(x),
            y: Math.round(y),
            w: Math.round(Math.min(w, imgW)),
            h: Math.round(Math.min(h, imgH)),
          });
        } else {
          const dirX = curX >= anchorX ? 1 : -1;
          const dirY = curY >= anchorY ? 1 : -1;
          const maxW = dirX > 0 ? imgW - anchorX : anchorX;
          const maxH = dirY > 0 ? imgH - anchorY : anchorY;
          let w = Math.max(minW, Math.abs(curX - anchorX));
          let h = w / ratio;
          if (h > maxH) {
            h = maxH;
            w = h * ratio;
          }
          if (w > maxW) {
            w = maxW;
            h = w / ratio;
          }
          w = Math.max(1, w);
          h = Math.max(1, h);
          const x = dirX > 0 ? anchorX : anchorX - w;
          const y = dirY > 0 ? anchorY : anchorY - h;
          setCrop({
            x: clamp(Math.round(x), 0, Math.max(0, imgW - 1)),
            y: clamp(Math.round(y), 0, Math.max(0, imgH - 1)),
            w: Math.max(1, Math.round(w)),
            h: Math.max(1, Math.round(h)),
          });
        }
        return;
      }

      let left = startCrop.x;
      let top = startCrop.y;
      let right = startCrop.x + startCrop.w;
      let bottom = startCrop.y + startCrop.h;

      if (ratio <= 0) {
        if (mode.includes('w')) left = clamp(left + dx, 0, right - minW);
        if (mode.includes('e')) right = clamp(right + dx, left + minW, imgW);
        if (mode.includes('n')) top = clamp(top + dy, 0, bottom - minH);
        if (mode.includes('s')) bottom = clamp(bottom + dy, top + minH, imgH);
        setCrop({
          x: Math.round(left),
          y: Math.round(top),
          w: Math.max(1, Math.round(right - left)),
          h: Math.max(1, Math.round(bottom - top)),
        });
        return;
      }

      if (mode === 'se' || mode === 'nw' || mode === 'ne' || mode === 'sw') {
        const anchorX = mode.includes('w') ? right : left;
        const anchorY = mode.includes('n') ? bottom : top;
        const dirX = mode.includes('w') ? -1 : 1;
        const dirY = mode.includes('n') ? -1 : 1;

        const maxW = dirX > 0 ? imgW - anchorX : anchorX;
        const maxH = dirY > 0 ? imgH - anchorY : anchorY;

        const targetW = startCrop.w + dirX * dx;
        const targetH = startCrop.h + dirY * dy;
        let w = Math.abs(dx) >= Math.abs(dy) ? targetW : targetH * ratio;

        w = Math.max(minW, minH * ratio, w);
        let h = w / ratio;

        if (w > maxW) {
          w = maxW;
          h = w / ratio;
        }
        if (h > maxH) {
          h = maxH;
          w = h * ratio;
        }

        w = Math.max(1, w);
        h = Math.max(1, h);
        const nx = dirX > 0 ? anchorX : anchorX - w;
        const ny = dirY > 0 ? anchorY : anchorY - h;

        setCrop({
          x: clamp(Math.round(nx), 0, Math.max(0, imgW - 1)),
          y: clamp(Math.round(ny), 0, Math.max(0, imgH - 1)),
          w: Math.max(1, Math.round(w)),
          h: Math.max(1, Math.round(h)),
        });
      } else if (mode === 'e' || mode === 'w') {
        const anchorX = mode === 'w' ? right : left;
        const centerY = top + startCrop.h / 2;
        const dirX = mode === 'w' ? -1 : 1;
        const maxWByX = dirX > 0 ? imgW - anchorX : anchorX;
        const maxHByY = Math.min(centerY, imgH - centerY) * 2;

        let w = Math.max(minW, minH * ratio, startCrop.w + dirX * dx);
        w = Math.min(w, maxWByX, maxHByY * ratio);
        w = Math.max(1, w);
        const h = Math.max(1, w / ratio);
        const nx = dirX > 0 ? anchorX : anchorX - w;
        const ny = clamp(centerY - h / 2, 0, Math.max(0, imgH - h));

        setCrop({
          x: clamp(Math.round(nx), 0, Math.max(0, imgW - 1)),
          y: Math.round(ny),
          w: Math.round(w),
          h: Math.round(h),
        });
      } else if (mode === 'n' || mode === 's') {
        const anchorY = mode === 'n' ? bottom : top;
        const centerX = left + startCrop.w / 2;
        const dirY = mode === 'n' ? -1 : 1;
        const maxHByY = dirY > 0 ? imgH - anchorY : anchorY;
        const maxWByX = Math.min(centerX, imgW - centerX) * 2;

        let h = Math.max(minH, minW / ratio, startCrop.h + dirY * dy);
        h = Math.min(h, maxHByY, maxWByX / ratio);
        h = Math.max(1, h);
        const w = Math.max(1, h * ratio);
        const ny = dirY > 0 ? anchorY : anchorY - h;
        const nx = clamp(centerX - w / 2, 0, Math.max(0, imgW - w));

        setCrop({
          x: Math.round(nx),
          y: clamp(Math.round(ny), 0, Math.max(0, imgH - 1)),
          w: Math.round(w),
          h: Math.round(h),
        });
      }
    };

    const onPointerUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setIsDragging(false);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const beginDrag = (e: React.PointerEvent, mode: DragMode) => {
    if (!active || !imageRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = imageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const scaleX = active.width / rect.width;
    const scaleY = active.height / rect.height;
    const startImgX = clamp((e.clientX - rect.left) * scaleX, 0, active.width);
    const startImgY = clamp((e.clientY - rect.top) * scaleY, 0, active.height);

    setIsDragging(true);
    dragRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startImgX,
      startImgY,
      startCrop: mode === 'draw' ? { x: Math.round(startImgX), y: Math.round(startImgY), w: 1, h: 1 } : { ...crop },
      scaleX,
      scaleY,
      imgW: active.width,
      imgH: active.height,
      ratio: activeRatio,
    };

    if (mode === 'draw') {
      setCrop({
        x: clamp(Math.round(startImgX), 0, Math.max(0, active.width - 1)),
        y: clamp(Math.round(startImgY), 0, Math.max(0, active.height - 1)),
        w: Math.min(MIN_CROP_PX, active.width),
        h: Math.min(MIN_CROP_PX, active.height),
      });
    }
  };

  const clearResults = () => {
    results.forEach((item) => URL.revokeObjectURL(item.url));
    setResults([]);
  };

  // Restore session from IndexedDB
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await readImageEditSession<any>('image-cropper');
        if (cancelled) return;
        if (saved) {
          const restoredFiles = (saved.files ?? []).map((item: any) => ({
            ...item,
            url: URL.createObjectURL(item.file),
          }));
          const restoredResults = (saved.results ?? []).map((item: any) => ({
            ...item,
            url: URL.createObjectURL(item.blob),
          }));
          setFiles(restoredFiles);
          setResults(restoredResults);
          setActiveId(saved.settings?.activeId ?? restoredFiles[0]?.id ?? '');
          setCrop(saved.settings?.crop ?? { x: 0, y: 0, w: 1, h: 1 });
          setPreset(saved.settings?.preset === 'Square 1:1' ? '1:1' : (saved.settings?.preset ?? 'Free'));
          if (saved.settings?.format) setFormat(saved.settings.format);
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
      void writeImageEditSession('image-cropper', {
        files: files.map(({ id, file, width, height }) => ({ id, file, width, height })),
        results: results.map(({ id, name, blob, width, height }) => ({ id, name, blob, width, height })),
        settings: { activeId, crop, preset, format },
      }).catch(() => setNotice('Local storage is full or unavailable. Download your results to keep a copy.'));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [restored, files, results, activeId, crop, preset, format]);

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

  const makeInitialCrop = (width: number, height: number, ratio = 0): CropRect => {
    if (ratio <= 0) {
      const w = Math.max(1, Math.round(width * 0.82));
      const h = Math.max(1, Math.round(height * 0.82));
      return { x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), w, h };
    }
    let w = Math.round(width * 0.88);
    let h = Math.round(height * 0.88);
    if (w / h > ratio) w = Math.max(1, Math.round(h * ratio));
    else h = Math.max(1, Math.round(w / ratio));
    return { x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), w, h };
  };

  const addFiles = async (list: FileList | File[] | null) => {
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
    const mapped: CropFile[] = [];
    for (const file of selected) {
      try {
        const url = URL.createObjectURL(file);
        const dimensions = await new Promise<{ width: number; height: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
          img.onerror = () => reject(new Error(`Could not load ${file.name}`));
          img.src = url;
        });
        mapped.push({ id: uid(), file, url, ...dimensions });
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load image.');
      }
    }
    if (selected.length < incoming.length) {
      setNotice(`Added ${mapped.length} image${mapped.length > 1 ? 's' : ''}. Maximum ${batchMax} allowed.`);
    }
    if (mapped.length) {
      clearResults();
      setFiles((prev) => [...prev, ...mapped]);
      if (!activeId) {
        setActiveId(mapped[0].id);
        const first = mapped[0];
        setCrop(makeInitialCrop(first.width, first.height, 0));
        setPreset('Free');
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    const target = files.find((item) => item.id === id);
    if (target) URL.revokeObjectURL(target.url);
    const next = files.filter((item) => item.id !== id);
    setFiles(next);
    clearResults();
    if (activeId === id) {
      const nextActive = next[0];
      setActiveId(nextActive?.id ?? '');
      if (nextActive) {
        setCrop(makeInitialCrop(nextActive.width, nextActive.height, 0));
        setPreset('Free');
      }
    }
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
    setActiveId('');
    setError('');
    setNotice('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const selectActive = (item: CropFile) => {
    setActiveId(item.id);
    setCrop(makeInitialCrop(item.width, item.height, activeRatio));
  };

  const applyPreset = (label: string, ratio: number) => {
    if (!active) return;
    setPreset(label);
    setCrop(makeInitialCrop(active.width, active.height, ratio));
  };

  const updateCrop = (key: keyof CropRect, value: number) => {
    if (!active) return;
    const next = { ...crop, [key]: Math.max(0, Math.round(value)) };
    next.x = Math.min(next.x, Math.max(0, active.width - 1));
    next.y = Math.min(next.y, Math.max(0, active.height - 1));
    next.w = Math.max(1, Math.min(next.w, active.width - next.x));
    next.h = Math.max(1, Math.min(next.h, active.height - next.y));
    setCrop(next);
    setPreset('Free');
  };

  const cropOne = async (item: CropFile): Promise<CropResult> => {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not load ${item.file.name}`));
      el.src = item.url;
    });
    const targetRatio = crop.w > 0 && crop.h > 0 ? crop.w / crop.h : 1;
    const rect = item.id === active?.id ? crop : makeInitialCrop(item.width, item.height, targetRatio);
    const x = Math.max(0, Math.min(item.width - 1, Math.round(rect.x)));
    const y = Math.max(0, Math.min(item.height - 1, Math.round(rect.y)));
    const w = Math.max(1, Math.min(item.width - x, Math.round(rect.w)));
    const h = Math.max(1, Math.min(item.height - y, Math.round(rect.h)));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported by your browser.');
    ctx.drawImage(img, x, y, w, h, 0, 0, w, h);

    const ext = FORMATS.find((f) => f.value === format)?.ext ?? 'jpg';
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error(`Could not crop ${item.file.name}`))),
        format,
        0.92,
      ),
    );
    const base = item.file.name.replace(/\.[^.]+$/, '');
    return {
      id: item.id,
      name: `${base}-cropped.${ext}`,
      blob,
      url: URL.createObjectURL(blob),
      width: w,
      height: h,
    };
  };

  const cropImages = async () => {
    if (!files.length || !active || crop.w < 1 || crop.h < 1 || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    clearResults();
    try {
      await api.post('/usage/check', { count: files.length });
      const output: CropResult[] = [];
      for (const item of files) output.push(await cropOne(item));
      setResults(output);
      setNotice(`Cropped ${output.length} image${output.length > 1 ? 's' : ''} successfully.`);
      try {
        await refresh();
      } catch {
        /* Results are already ready. */
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Image cropping failed.');
    } finally {
      setBusy(false);
    }
  };

  const downloadOne = (item: CropResult) => {
    const link = document.createElement('a');
    link.href = item.url;
    link.download = item.name;
    link.click();
  };

  const downloadAll = async () => {
    if (!results.length) return;
    const zip = new JSZip();
    results.forEach((item) => zip.file(item.name, item.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cropped-images.zip';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const actionButton = (
    <button
      type="button"
      onClick={cropImages}
      disabled={!restored || busy || !files.length || !active || crop.w < 1 || crop.h < 1}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-500"
    >
      <Crop size={16} />
      {!restored
        ? 'Restoring…'
        : busy
          ? 'Cropping…'
          : !files.length
            ? 'Add images to crop'
            : `Crop ${files.length} image${files.length > 1 ? 's' : ''}`}
    </button>
  );

  // Percentage coordinates keep the crop box 100% responsive across every screen resize
  const pctLeft = active ? (crop.x / active.width) * 100 : 0;
  const pctTop = active ? (crop.y / active.height) * 100 : 0;
  const pctWidth = active ? (crop.w / active.width) * 100 : 100;
  const pctHeight = active ? (crop.h / active.height) * 100 : 100;

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#111827]">
      {/* Header bar: steps + limit */}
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

      {/* Mobile-only: Crop button at top */}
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
        {/* Left panel: Upload, Sleek Crop Stage & Results */}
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
          ) : !active ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragUpload(true);
              }}
              onDragLeave={() => setDragUpload(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragUpload(false);
                addFiles(e.dataTransfer.files);
              }}
              className={`flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition sm:min-h-[310px] ${
                dragUpload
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
                  1:1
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
            <div className="space-y-3.5">
              {/* Thumbnail selector bar when batch > 1 */}
              {files.length > 1 && (
                <div className="max-h-[170px] divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 bg-white dark:divide-white/5 dark:border-white/10 dark:bg-white/[0.02]">
                  {files.map((item) => (
                    <div
                      key={item.id}
                      className={`flex min-w-0 items-center gap-2.5 p-2.5 ${
                        active.id === item.id ? 'bg-indigo-50/70 dark:bg-violet-500/10' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => selectActive(item)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <img
                          src={item.url}
                          alt={item.file.name}
                          className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-white/10"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {item.file.name}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-500">
                            {item.width} × {item.height} px · {kb(item.file.size)}
                          </span>
                        </span>
                        {active.id === item.id && (
                          <Check size={15} className="shrink-0 text-indigo-600 dark:text-violet-300" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        aria-label={`Remove ${item.file.name}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-500/10"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Sleek Responsive Drag-to-Crop Stage */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/[0.025]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 dark:border-white/10">
                  <div className="flex min-w-0 items-center gap-2">
                    <ImageIcon size={14} className="shrink-0 text-indigo-600 dark:text-violet-400" />
                    <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {active.file.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-[10px] text-slate-500 sm:gap-2 sm:text-[11px]">
                    <span>
                      {active.width} × {active.height}
                    </span>
                    {files.length === 1 && (
                      <button
                        type="button"
                        onClick={() => removeFile(active.id)}
                        aria-label="Remove image"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white dark:bg-white/10 dark:text-slate-300"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Responsive Canvas Stage */}
                <div className="flex min-h-[190px] w-full min-w-0 items-center justify-center bg-[conic-gradient(#f1f5f9_25%,#e2e8f0_0_50%,#f1f5f9_0_75%,#e2e8f0_0)] bg-[length:16px_16px] p-3 sm:min-h-[300px] sm:p-5 dark:bg-[conic-gradient(#27272a_25%,#18181b_0_50%,#27272a_0_75%,#18181b_0)]">
                  <div
                    onPointerDown={(e) => beginDrag(e, 'draw')}
                    className="relative inline-flex max-w-full cursor-crosshair touch-none select-none overflow-hidden rounded-md shadow-sm"
                  >
                    <img
                      ref={imageRef}
                      src={active.url}
                      alt="Crop preview"
                      className="pointer-events-none block h-auto max-h-[52vh] w-auto max-w-full object-contain sm:max-h-[440px]"
                      draggable={false}
                    />

                    {/* Percentage-Anchored Crop Box (Never breaks on mobile or window resize) */}
                    <div
                      onPointerDown={(e) => beginDrag(e, 'move')}
                      className="absolute cursor-move touch-none border border-white/95 shadow-[0_0_0_9999px_rgba(15,23,42,0.56)]"
                      style={{
                        left: `${pctLeft}%`,
                        top: `${pctTop}%`,
                        width: `${pctWidth}%`,
                        height: `${pctHeight}%`,
                      }}
                    >
                      {/* Subtle Rule-of-Thirds Grid (Brightens smoothly only while dragging) */}
                      <div
                        className={`pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity duration-150 ${
                          isDragging ? 'opacity-90' : 'opacity-35'
                        }`}
                      >
                        <div className="border-b border-r border-white/50" />
                        <div className="border-b border-r border-white/50" />
                        <div className="border-b border-white/50" />
                        <div className="border-b border-r border-white/50" />
                        <div className="border-b border-r border-white/50" />
                        <div className="border-b border-white/50" />
                        <div className="border-r border-white/50" />
                        <div className="border-r border-white/50" />
                        <div />
                      </div>

                      {/* Live Dimension Pill inside box while actively dragging */}
                      {isDragging && crop.w > 40 && crop.h > 30 && (
                        <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                          {crop.w} × {crop.h}
                        </span>
                      )}

                      {/* Sleek Corner L-Brackets (28px touch area, crisp 12px visual corner) */}
                      <div
                        onPointerDown={(e) => beginDrag(e, 'nw')}
                        className="absolute -left-3 -top-3 flex h-7 w-7 cursor-nwse-resize items-center justify-center"
                      >
                        <span className="h-3 w-3 border-l-[2.5px] border-t-[2.5px] border-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                      <div
                        onPointerDown={(e) => beginDrag(e, 'ne')}
                        className="absolute -right-3 -top-3 flex h-7 w-7 cursor-nesw-resize items-center justify-center"
                      >
                        <span className="h-3 w-3 border-r-[2.5px] border-t-[2.5px] border-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                      <div
                        onPointerDown={(e) => beginDrag(e, 'sw')}
                        className="absolute -bottom-3 -left-3 flex h-7 w-7 cursor-nesw-resize items-center justify-center"
                      >
                        <span className="h-3 w-3 border-b-[2.5px] border-l-[2.5px] border-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                      <div
                        onPointerDown={(e) => beginDrag(e, 'se')}
                        className="absolute -bottom-3 -right-3 flex h-7 w-7 cursor-nwse-resize items-center justify-center"
                      >
                        <span className="h-3 w-3 border-b-[2.5px] border-r-[2.5px] border-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>

                      {/* Minimal Edge Bars (Slim 14px × 2.5px white ticks with 24px touch target) */}
                      <div
                        onPointerDown={(e) => beginDrag(e, 'n')}
                        className="absolute -top-3 left-1/2 flex h-6 w-8 -translate-x-1/2 cursor-ns-resize items-center justify-center"
                      >
                        <span className="h-[2.5px] w-3.5 rounded-full bg-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                      <div
                        onPointerDown={(e) => beginDrag(e, 's')}
                        className="absolute -bottom-3 left-1/2 flex h-6 w-8 -translate-x-1/2 cursor-ns-resize items-center justify-center"
                      >
                        <span className="h-[2.5px] w-3.5 rounded-full bg-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                      <div
                        onPointerDown={(e) => beginDrag(e, 'w')}
                        className="absolute -left-3 top-1/2 flex h-8 w-6 -translate-y-1/2 cursor-ew-resize items-center justify-center"
                      >
                        <span className="h-3.5 w-[2.5px] rounded-full bg-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                      <div
                        onPointerDown={(e) => beginDrag(e, 'e')}
                        className="absolute -right-3 top-1/2 flex h-8 w-6 -translate-y-1/2 cursor-ew-resize items-center justify-center"
                      >
                        <span className="h-3.5 w-[2.5px] rounded-full bg-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.6)]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3.5 py-2.5 text-[11px] text-slate-500 dark:border-white/10">
                  <span>
                    Crop:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {crop.w} × {crop.h} px
                    </strong>
                  </span>
                  <span>Ratio: {preset}</span>
                </div>
              </div>

              {files.length < batchMax && (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-violet-400 hover:bg-violet-50/50 sm:text-sm dark:border-white/15 dark:text-slate-300 dark:hover:bg-violet-500/5"
                >
                  <span className="text-base">＋</span> Add more images
                </button>
              )}
            </div>
          )}

          {/* Cropped Files Results List */}
          {results.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-5 dark:border-white/10">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Cropped files</h3>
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
                {results.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-slate-200 p-3 dark:border-white/10">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setPreview({
                            url: r.url,
                            name: r.name,
                            size: r.blob.size,
                            label: `Cropped (${r.width}×${r.height}px)`,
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
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {kb(r.blob.size)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreview({
                            url: r.url,
                            name: r.name,
                            size: r.blob.size,
                            label: `Cropped (${r.width}×${r.height}px)`,
                          })
                        }
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
                      >
                        <ZoomIn size={13} /> Zoom
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadOne(r)}
                        className="rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                      >
                        ⇩ Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right panel: Crop Settings */}
        <aside className="flex min-w-0 flex-col p-4 sm:p-6">
          <div className="mb-5">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">
                Aspect ratio
              </h3>
              {active && (
                <button
                  type="button"
                  onClick={() => {
                    setCrop(makeInitialCrop(active.width, active.height, 0));
                    setPreset('Free');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline dark:text-violet-300"
                >
                  <RotateCcw size={11} /> Reset
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              {PRESETS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  disabled={!active}
                  onClick={() => applyPreset(item.label, item.ratio)}
                  aria-pressed={preset === item.label}
                  className={`relative flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    preset === item.label && active
                      ? 'border-indigo-600 bg-indigo-50 text-slate-900 ring-1 ring-indigo-200 dark:border-violet-400 dark:bg-violet-500/10 dark:text-white dark:ring-violet-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-white/[0.025] dark:text-slate-200'
                  }`}
                >
                  <span>{item.label}</span>
                  {preset === item.label && active && (
                    <span className="text-[11px] text-indigo-600 dark:text-violet-300">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className={`mb-5 ${active ? '' : 'opacity-50'}`}>
            <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">
              Crop size &amp; position <span className="font-normal normal-case tracking-normal">(px)</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {(['w', 'h', 'x', 'y'] as const).map((key) => (
                <label key={key} className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {key === 'w' ? 'Width' : key === 'h' ? 'Height' : `Offset ${key.toUpperCase()}`}
                  <div className="mt-1 flex items-center rounded-xl border border-slate-200 px-2.5 dark:border-white/10">
                    <input
                      type="number"
                      disabled={!active}
                      min={key === 'x' || key === 'y' ? 0 : 1}
                      max={key === 'x' ? active?.width : key === 'y' ? active?.height : undefined}
                      value={active ? crop[key] : ''}
                      placeholder="0"
                      onChange={(e) => updateCrop(key, Number(e.target.value))}
                      className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none disabled:cursor-not-allowed dark:text-white"
                    />
                    <span className="text-[11px] text-slate-400">px</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-[.13em] text-slate-500">
              Output format
            </h3>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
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
          </div>

          {/* Desktop: Crop button in sidebar */}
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