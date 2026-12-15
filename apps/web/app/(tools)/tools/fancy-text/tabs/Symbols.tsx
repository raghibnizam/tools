'use client';
import { useState } from 'react';
import { SYMBOL_CATEGORIES } from '@/lib/fancyFonts';

export default function Symbols({ onUse }: { onUse: () => void }) {
  const [copied, setCopied] = useState('');

  const copy = async (sym: string) => {
    await navigator.clipboard.writeText(sym);
    setCopied(sym);
    onUse();
    setTimeout(() => setCopied(''), 1500);
  };

  return (
    <div className="space-y-6">
      {SYMBOL_CATEGORIES.map((cat) => (
        <div key={cat.name}>
          <h3 className="font-semibold mb-2">{cat.name}</h3>
          <div className="flex flex-wrap gap-2">
            {cat.symbols.map((sym, i) => (
              <button
                key={`${sym}-${i}`}
                onClick={() => copy(sym)}
                className="w-10 h-10 border rounded flex items-center justify-center text-lg hover:bg-gray-100"
                title="Click to copy"
              >
                {copied === sym ? '✓' : sym}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}