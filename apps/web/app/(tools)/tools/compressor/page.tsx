'use client';
import { useState } from 'react';
import JSZip from 'jszip';
import { api } from '@/lib/api';
import { useUsage } from '@/lib/useUsage';
import { compressImage } from '@/lib/compressImage';

type Result = {
  name: string;
  blob: Blob;
  originalSize: number;
  compressedSize: number;
};

export default function CompressorPage() {
  const { status, refresh } = useUsage();
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<'quality' | 'target'>('quality');
  const [quality, setQuality] = useState(80);
  const [targetKB, setTargetKB] = useState<number | ''>('');
  const [format, setFormat] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const batchMax = status?.batchMax ?? 1;

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    setError('');
    if (picked.length > batchMax) {
      setError(`Max ${batchMax} images at a time`);
      return;
    }
    setFiles(picked);
    setResults([]);
  };

  const run = async () => {
    setError('');
    setBusy(true);
    try {
     await api.post('/usage/check', { count: files.length, tool: 'compressor' });
      const out: Result[] = [];
      for (const file of files) {
        const blob = await compressImage(file, {
          format,
          quality: quality / 100,
          targetSizeKB: mode === 'target' && targetKB ? Number(targetKB) : undefined,
        });
        const base = file.name.replace(/\.[^.]+$/, '');
        const ext = format === 'image/jpeg' ? 'jpg' : 'webp';
        out.push({
          name: `${base}-compressed.${ext}`,
          blob,
          originalSize: file.size,
          compressedSize: blob.size,
        });
      }
      setResults(out);
      await refresh();
    } catch (e: any) {
      setError(e.response?.data?.message || e.message || 'Compression failed');
    } finally {
      setBusy(false);
    }
  };

  const download = (r: Result) => {
    const url = URL.createObjectURL(r.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = r.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    const zip = new JSZip();
    results.forEach((r) => zip.file(r.name, r.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'compressed.zip';
    a.click();
    URL.revokeObjectURL(url);
  };

  const pct = (orig: number, comp: number) => {
    if (orig === 0) return '0%';
    return `${Math.round(((orig - comp) / orig) * 100)}%`;
  };

  return (
    <main className="p-8 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">Image Compressor</h1>
      <p className="text-sm text-gray-500 mb-6">
        {status
          ? status.isLoggedIn
            ? 'Logged in — max 10 at a time, unlimited daily'
            : `Guest — max 1 at a time, ${status.remaining} remaining today`
          : 'Loading...'}
      </p>

      <div className="border p-4 rounded mb-4 space-y-4">
        <input type="file" accept="image/*" multiple={batchMax > 1} onChange={onSelect} />
        {files.length > 0 && <p className="text-sm">{files.length} file(s) selected</p>}

        <div>
          <label className="mr-2">Output format:</label>
          <select
            className="border p-1"
            value={format}
            onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/webp')}
          >
            <option value="image/jpeg">JPG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>

        <div>
          <label className="mr-2">Compression mode:</label>
          <label className="mr-2">
            <input
              type="radio"
              checked={mode === 'quality'}
              onChange={() => setMode('quality')}
            />{' '}
            Quality slider
          </label>
          <label>
            <input
              type="radio"
              checked={mode === 'target'}
              onChange={() => setMode('target')}
            />{' '}
            Target size
          </label>
        </div>

        {mode === 'quality' && (
          <div>
            <label className="mr-2">Quality: {quality}</label>
            <input
              type="range"
              min={10}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </div>
        )}

        {mode === 'target' && (
          <div>
            <label className="mr-2">Target size (KB):</label>
            <input
              type="number"
              className="border p-1 w-28"
              placeholder="500"
              value={targetKB}
              onChange={(e) => setTargetKB(e.target.value ? Number(e.target.value) : '')}
            />
            <p className="text-xs text-gray-500 mt-1">
              Hum quality adjust karke is size ke aas-paas laane ki koshish karenge.
            </p>
          </div>
        )}

        <button
          onClick={run}
          disabled={busy || files.length === 0}
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {busy ? 'Compressing...' : 'Compress'}
        </button>
      </div>

      {error && <p className="text-red-500 mb-2">{error}</p>}

      {results.length > 0 && (
        <div className="border p-4 rounded">
          <div className="flex justify-between items-center mb-2">
            <h2 className="font-semibold">Results</h2>
            {results.length > 1 && (
              <button onClick={downloadAll} className="text-blue-600 text-sm">
                Download all (ZIP)
              </button>
            )}
          </div>
          {results.map((r, i) => (
            <div key={i} className="border-t py-2">
              <div className="flex items-center justify-between">
                <p className="text-sm">{r.name}</p>
                <button onClick={() => download(r)} className="text-blue-600 text-sm">
                  Download
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Original: {(r.originalSize / 1024).toFixed(1)} KB → Compressed:{' '}
                {(r.compressedSize / 1024).toFixed(1)} KB ({pct(r.originalSize, r.compressedSize)} kam)
              </p>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}