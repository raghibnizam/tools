'use client';
import { useRef, useState } from 'react';
import jsQR from 'jsqr';

export default function QrReader() {
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const read = async (file: File) => {
    setBusy(true);
    setError('');
    setResult('');
    try {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = canvasRef.current!;
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);

      if (code) {
        setResult(code.data);
      } else {
        setError('QR code nahi mila. Saaf image try karo.');
      }
    } catch (e: any) {
      setError(e.message || 'Reading failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) read(f);
        }}
      />
      <canvas ref={canvasRef} className="hidden" />

      {busy && <p className="text-blue-600">Reading...</p>}
      {error && <p className="text-red-500 text-sm">{error}</p>}

      {result && (
        <div className="border rounded p-4">
          <p className="text-sm font-medium mb-2">QR Content:</p>
          <p className="break-all text-sm">{result}</p>
          <button
            onClick={() => navigator.clipboard.writeText(result)}
            className="mt-2 bg-gray-100 px-3 py-1 rounded text-sm"
          >
            Copy
          </button>
          {result.startsWith('http') && (
            <a
              href={result}
              target="_blank"
              className="ml-2 text-blue-600 text-sm"
            >
              Open link →
            </a>
          )}
        </div>
      )}
    </div>
  );
}