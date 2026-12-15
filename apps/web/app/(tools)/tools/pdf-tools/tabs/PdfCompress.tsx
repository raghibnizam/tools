'use client';
import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';

type Level = 'high' | 'medium' | 'low';

export default function PdfCompress() {
  const [file, setFile] = useState<File | null>(null);
  const [level, setLevel] = useState<Level>('medium');
  const [busy, setBusy] = useState(false);
  const [sizes, setSizes] = useState<{ before: number; after: number } | null>(null);

  const compress = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const bytes = await file.arrayBuffer();
      const original = await PDFDocument.load(bytes);
      const newPdf = await PDFDocument.create();

      const pages = await newPdf.copyPages(original, original.getPageIndices());
      pages.forEach((p) => newPdf.addPage(p));

      // Metadata hatao
      newPdf.setTitle('');
      newPdf.setAuthor('');
      newPdf.setSubject('');
      newPdf.setKeywords([]);
      newPdf.setProducer('');
      newPdf.setCreator('');

      // Level ke hisaab se object streams
      const useStreams = level !== 'low';
      const out = await newPdf.save({ useObjectStreams: useStreams });

      const pdfBuffer = new ArrayBuffer(out.length);
      new Uint8Array(pdfBuffer).set(out);
      const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'compressed.pdf';
      a.click();
      URL.revokeObjectURL(url);

      setSizes({ before: file.size, after: out.length });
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

      <div>
        <label className="mr-3">Compression:</label>
        <select
          className="border p-1"
          value={level}
          onChange={(e) => setLevel(e.target.value as Level)}
        >
          <option value="high">High (best quality)</option>
          <option value="medium">Medium</option>
          <option value="low">Low (smallest size)</option>
        </select>
      </div>

      <button
        onClick={compress}
        disabled={busy || !file}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {busy ? 'Compressing...' : 'Compress PDF'}
      </button>

      {sizes && (
        <p className="text-sm">
          {(sizes.before / 1024).toFixed(0)} KB → {(sizes.after / 1024).toFixed(0)} KB
        </p>
      )}

      <p className="text-xs text-gray-500">
        Browser compression limited hai — size kam ho sakta hai, ya kabhi kabhi na bhi ho.
      </p>
    </div>
  );
}