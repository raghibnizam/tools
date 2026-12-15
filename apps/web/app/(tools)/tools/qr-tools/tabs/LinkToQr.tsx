'use client';
import { useState } from 'react';
import QRCode from 'qrcode';

export default function LinkToQr() {
  const [text, setText] = useState('');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const generate = async () => {
    if (!text.trim()) return;
    setError('');
    try {
      const url = await QRCode.toDataURL(text, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: 'H',
      });
      setDataUrl(url);
    } catch (e: any) {
      setError(e.message || 'QR generate failed');
    }
  };

  return (
    <div className="space-y-4">
      <input
        className="border p-2 w-full rounded"
        placeholder="Link ya text likho (https://...)"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        onClick={generate}
        disabled={!text.trim()}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        Generate QR
      </button>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      {dataUrl && (
        <div className="space-y-2">
          <img src={dataUrl} alt="QR" className="border rounded" />
          <a
            href={dataUrl}
            download="qr.png"
            className="bg-green-600 text-white px-4 py-2 rounded inline-block"
          >
            Download QR
          </a>
        </div>
      )}
    </div>
  );
}