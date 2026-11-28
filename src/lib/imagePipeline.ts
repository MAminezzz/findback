export interface BlurRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FlattenedImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  byteSize: number;
}

export const MAX_THUMBNAIL_BYTES = 220_000;
export const MAX_IMAGE_DIMENSION = 640;

export function loadFileToCanvasDimensions(file: File): Promise<{
  bitmap: ImageBitmap;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPEG, or WebP).'));
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const scale = Math.min(
          1,
          MAX_IMAGE_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1),
        );
        const width = Math.max(1, Math.round(img.naturalWidth * scale));
        const height = Math.max(1, Math.round(img.naturalHeight * scale));
        const bitmap = await createImageBitmap(img, {
          resizeWidth: width,
          resizeHeight: height,
        });
        resolve({ bitmap, width, height });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode the selected image in memory.'));
    };
    img.src = url;
  });
}

export function renderBlurredCanvas(
  canvas: HTMLCanvasElement,
  source: ImageBitmap,
  blurRects: BlurRect[],
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  for (const rect of blurRects) {
    const rx = Math.max(0, Math.min(canvas.width, rect.x));
    const ry = Math.max(0, Math.min(canvas.height, rect.y));
    const rw = Math.max(0, Math.min(canvas.width - rx, rect.w));
    const rh = Math.max(0, Math.min(canvas.height - ry, rect.h));
    if (rw < 2 || rh < 2) continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    ctx.filter = 'blur(16px)';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    // Double pass + subtle privacy tint to make blurred regions unreadable
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
  }
}

export function exportFlattenedJpeg(canvas: HTMLCanvasElement): FlattenedImage {
  // Exporting from a fresh canvas strips all EXIF/GPS/camera metadata.
  let quality = 0.78;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length * 0.75 > MAX_THUMBNAIL_BYTES && quality > 0.35) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }
  const base64 = dataUrl.split(',')[1] ?? '';
  const byteSize = Math.round((base64.length * 3) / 4);
  if (byteSize > MAX_THUMBNAIL_BYTES) {
    throw new Error(
      'Compressed thumbnail is still too large. Please crop or choose a simpler photo.',
    );
  }
  return {
    dataUrl,
    base64,
    mimeType: 'image/jpeg',
    width: canvas.width,
    height: canvas.height,
    byteSize,
  };
}
