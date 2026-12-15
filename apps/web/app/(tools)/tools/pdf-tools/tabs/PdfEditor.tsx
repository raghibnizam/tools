'use client';
import { useRef, useState } from 'react';

export default function PdfEditorPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [editor, setEditor] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const initEditor = async (file: File) => {
    if (!containerRef.current) return;
    setLoading(true);
    setError('');

    try {
      const { PdfCanvas } = await import('pdfcanvas');

      if (editor) editor.destroy?.();
      containerRef.current.innerHTML = '';

      const ed = new PdfCanvas(containerRef.current, {
        workerSrc: '/pdfjs/pdf.worker.min.mjs',
        cMapUrl: '/pdfjs/cmaps/',
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        wasmUrl: '/pdfjs/wasm/',
        pdfiumWasmUrl: '/pdfium/pdfium.wasm',
        fontAssetsUrl: '/fonts/',
        initialZoom: 'fit-width',
      });

      await ed.load(file);
      ed.setTool('text-edit');
      setEditor(ed);
    } catch (e: any) {
      console.error(e);
      setError(e.message || 'PDF load failed');
    } finally {
      setLoading(false);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) initEditor(file);
  };

  const download = async () => {
    if (!editor) return;
    await editor.download();
  };

  return (
    <main className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-2">PDF Editor</h1>
      <p className="text-sm text-gray-500 mb-4">
        PDF upload karo, text pe click karke edit karo, phir download.
      </p>

      <div className="mb-4 flex gap-3 items-center">
        <input type="file" accept="application/pdf" onChange={onFileChange} />
        {editor && (
          <button onClick={download} className="bg-blue-600 text-white px-4 py-2 rounded">
            Download PDF
          </button>
        )}
      </div>

      {loading && <p className="text-blue-600">Loading PDF...</p>}
      {error && <p className="text-red-500 mb-2">{error}</p>}

      <div
        ref={containerRef}
        style={{ height: '80vh', border: '1px solid #ddd', borderRadius: 8 }}
      />
    </main>
  );
}