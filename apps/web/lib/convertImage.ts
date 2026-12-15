import { jsPDF } from 'jspdf';

export type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif' | 'image/bmp' | 'application/pdf';

export type ConvertOptions = {
  format: OutputFormat;
  quality?: number; // 0..1
  width?: number;
  height?: number;
  maintainAspect?: boolean;
};

export async function convertImage(file: File, opts: ConvertOptions): Promise<Blob> {
  const bitmap = await createImageBitmap(file);

  let w = opts.width || bitmap.width;
  let h = opts.height || bitmap.height;

  if (opts.maintainAspect !== false && opts.width && !opts.height) {
    h = Math.round((bitmap.height / bitmap.width) * opts.width);
  } else if (opts.maintainAspect !== false && opts.height && !opts.width) {
    w = Math.round((bitmap.width / bitmap.height) * opts.height);
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);

  if (opts.format === 'application/pdf') {
    const dataUrl = canvas.toDataURL('image/jpeg', opts.quality ?? 0.92);
    const pdf = new jsPDF({
      orientation: w > h ? 'landscape' : 'portrait',
      unit: 'px',
      format: [w, h],
    });
    pdf.addImage(dataUrl, 'JPEG', 0, 0, w, h);
    return pdf.output('blob');
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Conversion failed'))),
      opts.format,
      opts.format === 'image/png' ? undefined : opts.quality ?? 0.92,
    );
  });
}

export function formatToExtension(format: OutputFormat): string {
  if (format === 'image/jpeg') return 'jpg';
  if (format === 'image/png') return 'png';
  if (format === 'image/webp') return 'webp';
  if (format === 'image/avif') return 'avif';
  if (format === 'image/bmp') return 'bmp';
  if (format === 'application/pdf') return 'pdf';
  return 'bin';
}