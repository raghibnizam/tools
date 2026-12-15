'use client';
import { useState } from 'react';
import piexif from 'piexifjs';

const PHONES = [
  {
    label: 'iPhone 14 Pro',
    make: 'Apple',
    model: 'iPhone 14 Pro',
    software: 'iOS 17.0',
    lens: 'iPhone 14 Pro back camera 6.86mm f/1.78',
  },
  {
    label: 'iPhone 15',
    make: 'Apple',
    model: 'iPhone 15',
    software: 'iOS 17.2',
    lens: 'iPhone 15 back camera 5.96mm f/1.6',
  },
  {
    label: 'iPhone 16 Pro Max',
    make: 'Apple',
    model: 'iPhone 16 Pro Max',
    software: 'iOS 18.0',
    lens: 'iPhone 16 Pro Max back camera 6.86mm f/1.78',
  },
  {
    label: 'Samsung Galaxy S24',
    make: 'Samsung',
    model: 'SM-S921B',
    software: 'Android 14',
    lens: 'Samsung S24 back camera 5.4mm f/1.8',
  },
  {
    label: 'Samsung Galaxy S23',
    make: 'Samsung',
    model: 'SM-S911B',
    software: 'Android 13',
    lens: 'Samsung S23 back camera 5.4mm f/1.8',
  },
  {
    label: 'OnePlus 12',
    make: 'OnePlus',
    model: 'CPH2581',
    software: 'Android 14',
    lens: 'OnePlus 12 back camera 6.06mm f/1.6',
  },
  {
    label: 'Google Pixel 8 Pro',
    make: 'Google',
    model: 'Pixel 8 Pro',
    software: 'Android 14',
    lens: 'Pixel 8 Pro back camera 6.9mm f/1.68',
  },
];

const LOCATIONS = [
  {
    label: 'Delhi',
    lat: [28, 1],
    latMin: [36, 1],
    latSec: [50, 1],
    lon: [77, 1],
    lonMin: [12, 1],
    lonSec: [32, 1],
  },
  {
    label: 'Mumbai',
    lat: [19, 1],
    latMin: [4, 1],
    latSec: [33, 1],
    lon: [72, 1],
    lonMin: [52, 1],
    lonSec: [39, 1],
  },
  {
    label: 'Bihar (Patna)',
    lat: [25, 1],
    latMin: [35, 1],
    latSec: [40, 1],
    lon: [85, 1],
    lonMin: [8, 1],
    lonSec: [16, 1],
  },
  {
    label: 'Bangalore',
    lat: [12, 1],
    latMin: [58, 1],
    latSec: [18, 1],
    lon: [77, 1],
    lonMin: [35, 1],
    lonSec: [40, 1],
  },
  {
    label: 'Kolkata',
    lat: [22, 1],
    latMin: [34, 1],
    latSec: [22, 1],
    lon: [88, 1],
    lonMin: [21, 1],
    lonSec: [50, 1],
  },
];

export default function MetadataRemover() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fakeData, setFakeData] = useState(true);
  const [phoneIdx, setPhoneIdx] = useState(0);
  const [locationIdx, setLocationIdx] = useState(0);
  const [error, setError] = useState('');

  const remove = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      // Step 1: Canvas se image clean karo (metadata hatao)
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await new Promise((res) => (img.onload = res));

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      const cleanDataUrl = canvas.toDataURL('image/jpeg', 0.92);

      let finalDataUrl = cleanDataUrl;

      // Step 2: Fake EXIF data inject karo (agar user chahe)
      if (fakeData) {
        const phone = PHONES[phoneIdx];
        const loc = LOCATIONS[locationIdx];

        const zeroth: any = {};
        const exif: any = {};
        const gps: any = {};

        zeroth[piexif.ImageIFD.Make] = phone.make;
        zeroth[piexif.ImageIFD.Model] = phone.model;
        zeroth[piexif.ImageIFD.Software] = phone.software;

        exif[piexif.ExifIFD.DateTimeOriginal] = '2024:06:15 14:30:00';
        exif[piexif.ExifIFD.LensModel] = phone.lens;

        gps[piexif.GPSIFD.GPSLatitudeRef] = 'N';
        gps[piexif.GPSIFD.GPSLatitude] = [loc.lat, loc.latMin, loc.latSec];
        gps[piexif.GPSIFD.GPSLongitudeRef] = 'E';
        gps[piexif.GPSIFD.GPSLongitude] = [loc.lon, loc.lonMin, loc.lonSec];
        gps[piexif.GPSIFD.GPSDateStamp] = '2024:06:15';

        const exifBytes = piexif.dump({ '0th': zeroth, Exif: exif, GPS: gps });
        finalDataUrl = piexif.insert(exifBytes, cleanDataUrl);
      }

      setResult(finalDataUrl);
    } catch (e: any) {
      setError(e.message || 'Processing failed');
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
          setFile(e.target.files?.[0] || null);
          setResult(null);
          setError('');
        }}
      />

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={fakeData}
          onChange={(e) => setFakeData(e.target.checked)}
        />
        Fake camera data daalo
      </label>

      {fakeData && (
        <div className="space-y-2">
          <div>
            <label className="text-sm mr-2">Phone:</label>
            <select
              className="border p-1 rounded"
              value={phoneIdx}
              onChange={(e) => setPhoneIdx(Number(e.target.value))}
            >
              {PHONES.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm mr-2">Location:</label>
            <select
              className="border p-1 rounded"
              value={locationIdx}
              onChange={(e) => setLocationIdx(Number(e.target.value))}
            >
              {LOCATIONS.map((l, i) => (
                <option key={i} value={i}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <button
        onClick={remove}
        disabled={busy || !file}
        className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {busy ? 'Processing...' : 'Process Image'}
      </button>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      {result && (
        <div>
          <p className="text-sm text-green-600 mb-2">Done. Download:</p>
          <a
            href={result}
            download="clean.jpg"
            className="bg-green-600 text-white px-4 py-2 rounded inline-block"
          >
            Download Image
          </a>
        </div>
      )}

      <p className="text-xs text-gray-500">
        Canvas se image re-encode hoti hai — EXIF, GPS, AI tags sab hat jaate hain. Fake data
        checkbox tick karne pe naya camera data daala jaata hai.
      </p>
    </div>
  );
}