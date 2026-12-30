const MAX_SIDE = 800;
const QUALITY = 0.8;

const encode = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));

/**
 * Shrinks a photo in the browser before upload: a phone photo of several MB
 * becomes roughly 100 KB or less. Throws if the browser can't read the file as an image.
 */
export async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file); // Applies the camera's rotation.
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.fillStyle = '#fff'; // JPEG has no transparency.
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Browsers that can't write WebP (Safari) silently return a PNG instead.
  const webp = await encode(canvas, 'image/webp');
  const result = webp?.type === 'image/webp' ? webp : await encode(canvas, 'image/jpeg');
  if (!result) throw new Error('Could not encode the image');
  return result;
}
