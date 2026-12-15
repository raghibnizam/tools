'use client';
import { useState } from 'react';
import { generateGamingStyles } from '@/lib/fancyFonts';

export default function GamingNames({ onUse }: { onUse: () => void }) {
  const [text, setText] = useState('');
  const [styles, setStyles] = useState<{ name: string; value: string }[]>([]);
  const [copied, setCopied] = useState('');

  const generate = () => {
    if (!text.trim()) return;
    setStyles(generateGamingStyles(text));
    onUse();
  };

  const copy = async (value: string, name: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(name);
    setTimeout(() => setCopied(''), 1500);
  };

  return (
    <div className="space-y-4">
      <input
        className="border p-2 w-full rounded"
        placeholder="Apna gaming name likho..."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button onClick={generate} className="bg-blue-600 text-white px-4 py-2 rounded">
        Generate
      </button>
      <p className="text-xs text-gray-500">Emoji hata diye jaate hain — Free Fire/BGMI ke liye safe.</p>

      <div className="space-y-2">
        {styles.map((s) => (
          <div key={s.name} className="flex items-center justify-between border p-3 rounded">
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{s.name}</p>
              <p className="text-lg break-all">{s.value}</p>
            </div>
            <button
              onClick={() => copy(s.value, s.name)}
              className="ml-3 shrink-0 bg-gray-100 px-3 py-1 rounded text-sm"
            >
              {copied === s.name ? 'Copied!' : 'Copy'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}