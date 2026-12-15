'use client';
import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';

export default function PdfSplit() {
  const [file, setFile] = useState<File | null>(null);
  const [range, setRange] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const parsePages = (input: string, total: number): number[] => {
    const pages: number[] = [];
    input.split(',').forEach((part) => {
      part = part.trim();
      if (part.includes('-')) {
        const [s, e] = part.split('-').map(Number);
        for (let i = s; i <= Math.min(e, total); i++) {
          if (i >= 1) pages.push(i - 1);
        }
      } else {
        const n = parseInt(part);
        if (n >= 1 && n <= total) pages.push(n - 1);
      }
    });
    return pages;
  };

  const split = async () => {
    if (!file || !range.trim()) return;
    setBusy(true);
    setError('');
    try {
      const bytes = await file.arrayBuffer();
      const original = await PDFDocument.load(bytes);
      const total = original.getPageCount();
      const indices = parsePages(range, total);

      if (indices.length === 0) {
        setError('Koi valid page nahi mila. Example: 1-3,5');
        setBusy(false);
        return;
      }

      const newPdf = await PDFDocument.create();
      const pages = await newPdf.copyPages(original, indices);
      pages.forEach((p) => newPdf.addPage(p));

      const out = await newPdf.save();
      const blob = new Blob([new Uint8Array(out).buffer as ArrayBuffer], {
        type: 'application/pdf',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'split.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setError(e.message || 'Split failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        accept="application/pdf"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />

      <input
        className="border p-2 w-full rounded"
        placeholder="Pages (jaise: 1-3,5)"
        value={range}
        onChange={(e) => setRange(e.target.value)}
      />

      <button
        onClick={split}
        disabled={busy || !file || !range.trim()}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {busy ? 'Splitting...' : 'Split PDF'}
      </button>

      {error && <p className="text-red-500 text-sm">{error}</p>}
      <p className="text-xs text-gray-500">
        Example: 1-3,5 (pages 1,2,3 aur 5 extract honge).
      </p>
    </div>
  );
}