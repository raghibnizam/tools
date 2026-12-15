'use client';
import { useState } from 'react';
import exifr from 'exifr';

type Category = 'ai' | 'real' | 'unknown';

const AI_KEYWORDS = [
  'midjourney', 'dall-e', 'dalle', 'stable diffusion', 'firefly', 'openai',
  'ideogram', 'grok', 'synthid', 'c2pa', 'generative', 'ai generated',
  'adobe firefly', 'leonardo', 'playground', 'runway', 'krea', 'flux',
  'bing image creator', 'copilot', 'imagen', 'gemini', 'stable-diffusion',
  'novelai', 'nightcafe', 'artbreeder', 'craiyon', 'wombo',
];

function classify(data: any): Category {
  if (!data || Object.keys(data).length === 0) return 'unknown';

  const joined = [
    data.Software,
    data.Make,
    data.Model,
    data.CreatorTool,
    data.Creator,
    data.Artist,
    data.ProcessingSoftware,
    data.HostComputer,
    data.Comment,
    data.ImageDescription,
    data.XPTitle,
    data.XPComment,
    data.XPSubject,
  ]
    .map((v) => String(v || '').toLowerCase())
    .join(' ');

  if (AI_KEYWORDS.some((k) => joined.includes(k))) return 'ai';

  if (
    data.DigitalSourceType &&
    String(data.DigitalSourceType).includes('trainedAlgorithmicMedia')
  ) {
    return 'ai';
  }

  if (data.Make && data.Model && (data.DateTimeOriginal || data.CreateDate)) {
    return 'real';
  }

  return 'unknown';
}

export default function MetadataReader() {
  const [data, setData] = useState<any>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

 const read = async (file: File) => {
  setBusy(true);
  setData(null);
  setCategory(null);
  try {
    // Pehle poora metadata
    const parsed = await exifr.parse(file, {
      gps: true,
      tiff: true,
      xmp: true,
      icc: false,
      exif: true,
    });

    // GPS alag se decimal mein lo
    let gps: { latitude?: number; longitude?: number } = {};
    try {
      const g = await exifr.gps(file);
      if (g) gps = g;
    } catch {
      // koi GPS nahi
    }

    // GPS ko parsed mein merge karo (decimal numbers ke saath)
    const merged = {
      ...parsed,
      GPSLatitude: gps.latitude,
      GPSLongitude: gps.longitude,
    };

    setData(merged);
    setCategory(classify(merged));
  } catch {
    setData({});
    setCategory('unknown');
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

      {busy && <p className="text-blue-600">Reading...</p>}

      {category === 'ai' && (
        <div className="border border-red-300 bg-red-50 rounded p-4">
          <p className="font-semibold text-red-700">⚠️ AI-Generated Content</p>
          <p className="text-sm text-red-600">
            Ye image AI tool se banayi gayi lagti hai. Metadata mein AI signals mile hain.
          </p>
        </div>
      )}

      {category === 'real' && data && (
        <div className="border border-green-300 bg-green-50 rounded p-4">
          <p className="font-semibold text-green-700">✅ Real Camera Photo</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2 text-sm">
            <p>
              <strong>Device:</strong> {data.Make} {data.Model}
            </p>
            {data.DateTimeOriginal && (
              <p>
                <strong>Time:</strong>{' '}
                {new Date(data.DateTimeOriginal).toLocaleString()}
              </p>
            )}
            {data.LensModel && (
              <p>
                <strong>Lens:</strong> {data.LensModel}
              </p>
            )}
            {data.GPSLatitude && data.GPSLongitude && (
              <p>
                <strong>Location:</strong> {data.GPSLatitude.toFixed(4)},{' '}
                {data.GPSLongitude.toFixed(4)}
              </p>
            )}
          </div>
          {data.GPSLatitude && data.GPSLongitude && (
            <a
              href={`https://www.google.com/maps?q=${data.GPSLatitude},${data.GPSLongitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 text-sm mt-2 inline-block"
            >
              Google Maps pe kholo →
            </a>
          )}
        </div>
      )}

      {category === 'unknown' && (
        <div className="border border-yellow-300 bg-yellow-50 rounded p-4">
          <p className="font-semibold text-yellow-700">⚠️ Unverified / Suspicious</p>
          <p className="text-sm text-yellow-600">
            Metadata khali ya adhoora hai. Ye AI image ho sakti hai, ya WhatsApp/Instagram
            se share ki hui image (jo metadata hata dete hain). Pakka pata karne ke liye
            image ko AI detector se check karo.
          </p>
        </div>
      )}

      {data && Object.keys(data).length > 0 && (
        <details className="border rounded p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Sab metadata dekho
          </summary>
          <table className="w-full text-sm mt-2">
            <tbody>
              {Object.entries(data).map(([k, v]) => (
                <tr key={k} className="border-t">
                  <td className="p-2 font-medium">{k}</td>
                  <td className="p-2 break-all">{String(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}