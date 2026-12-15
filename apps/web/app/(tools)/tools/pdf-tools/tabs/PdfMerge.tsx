'use client';
import { useState } from 'react';
import { PDFDocument } from 'pdf-lib';

export default function PdfMerge() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFiles(Array.from(e.target.files || []));
  };

  const merge = async () => {
    if (files.length < 2) return;
    setBusy(true);
    try {
      const mergedPdf = await PDFDocument.create();
      for (const file of files) {
        const bytes = await file.arrayBuffer();
        const pdf = await PDFDocument.load(bytes);
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach((p) => mergedPdf.addPage(p));
      }
      const out = await mergedPdf.save();
      const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'merged.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <input type="file" accept="application/pdf" multiple onChange={onSelect} />
      {files.length > 0 && (
        <p className="text-sm">{files.length} PDF selected</p>
      )}
      <button
        onClick={merge}
        disabled={busy || files.length < 2}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {busy ? 'Merging...' : 'Merge PDFs'}
      </button>
      <p className="text-xs text-gray-500">Kam se kam 2 PDF select karo.</p>
    </div>
  );
}