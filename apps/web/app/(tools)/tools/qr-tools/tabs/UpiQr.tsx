'use client';
import { useState } from 'react';
import QRCode from 'qrcode';

export default function UpiQr() {
  const [upiId, setUpiId] = useState('');
  const [name, setName] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [note, setNote] = useState('');
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  const generate = async () => {
    if (!upiId.trim()) return;
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('pa', upiId.trim());
      if (name.trim()) params.set('pn', name.trim());
      if (amount) params.set('am', String(amount));
      if (note.trim()) params.set('tn', note.trim());
      params.set('cu', 'INR');

      const upiUrl = `upi://pay?${params.toString()}`;
      const url = await QRCode.toDataURL(upiUrl, {
        width: 400,
        margin: 2,
        errorCorrectionLevel: 'H',
      });
      setDataUrl(url);
    } catch (e: any) {
      setError(e.message || 'UPI QR generate failed');
    }
  };

  return (
    <div className="space-y-4">
      <input
        className="border p-2 w-full rounded"
        placeholder="UPI ID (jaise name@upi)"
        value={upiId}
        onChange={(e) => setUpiId(e.target.value)}
      />
      <input
        className="border p-2 w-full rounded"
        placeholder="Naam (optional)"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <input
        className="border p-2 w-full rounded"
        placeholder="Amount (optional, ₹)"
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
      />
      <input
        className="border p-2 w-full rounded"
        placeholder="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <button
        onClick={generate}
        disabled={!upiId.trim()}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        Generate UPI QR
      </button>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      {dataUrl && (
        <div className="space-y-2">
          <img src={dataUrl} alt="UPI QR" className="border rounded" />
          <a
            href={dataUrl}
            download="upi-qr.png"
            className="bg-green-600 text-white px-4 py-2 rounded inline-block"
          >
            Download UPI QR
          </a>
        </div>
      )}

      <p className="text-xs text-gray-500">
        UPI QR se koi bhi GPay, PhonePe, Paytm se pay kar sakta hai. Amount optional hai.
      </p>
    </div>
  );
}