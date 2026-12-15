export type CompressOptions = {
  quality?: number; // 0..1, jab target size na ho
  targetSizeKB?: number; // jab target size chahiye
  format?: 'image/jpeg' | 'image/webp';
};

export async function compressImage(file: File, opts: CompressOptions): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);

  const format = opts.format || 'image/jpeg';

  const toBlob = (q: number) =>
    new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Compress failed'))),
        format,
        q,
      );
    });

  // Target size nahi diya — seedha quality se compress
  if (!opts.targetSizeKB) {
    return toBlob(opts.quality ?? 0.8);
  }

  // Target size diya — binary search se quality dhoondo
  const targetBytes = opts.targetSizeKB * 1024;
  let low = 0.05;
  let high = 0.95;
  let best: Blob | null = null;

  for (let i = 0; i < 8; i++) {
    const mid = (low + high) / 2;
    const blob = await toBlob(mid);
    if (blob.size <= targetBytes) {
      best = blob;
      low = mid; // aur quality badha sakte hain
    } else {
      high = mid; // quality kam karo
    }
  }

  if (best) return best;
  // Agar 5% quality pe bhi target se bada hai, to sabse kam quality do
  return toBlob(0.05);
}