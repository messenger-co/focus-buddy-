/**
 * Reads QR codes on the teacher's device, from the camera or from a photo.
 * Everything runs in the browser: frames are never stored or sent anywhere.
 */
import jsQR from "jsqr";

/** Frames are scaled down to this longest side before decoding (camera / photo). */
const CAMERA_SIDE = 720;
const PHOTO_SIDE = 1600;

/** The text of the first QR code found in RGBA pixels, or null. */
export function decodePixels(pixels: Uint8ClampedArray, width: number, height: number): string | null {
  return jsQR(pixels, width, height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

function decodeSource(
  source: CanvasImageSource,
  width: number,
  height: number,
  maxSide: number,
  canvas: HTMLCanvasElement,
): string | null {
  const k = Math.min(1, maxSide / Math.max(width, height));
  const w = Math.max(1, Math.round(width * k));
  const h = Math.max(1, Math.round(height * k));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, w, h);
  return decodePixels(ctx.getImageData(0, 0, w, h).data, w, h);
}

/**
 * Checks the video a few times a second. A code held in view is reported once;
 * after it has been out of view for a moment it can be reported again.
 * Returns a function that stops scanning.
 */
export function scanVideo(video: HTMLVideoElement, onText: (text: string) => void, everyMs = 200): () => void {
  const canvas = document.createElement("canvas");
  let stopped = false;
  let timer = 0;
  let last = "";
  let seenAt = 0;
  const tick = () => {
    if (stopped) return;
    if (video.readyState >= 2 && video.videoWidth > 0) {
      const text = decodeSource(video, video.videoWidth, video.videoHeight, CAMERA_SIDE, canvas);
      const now = Date.now();
      if (text) {
        seenAt = now;
        if (text !== last) {
          last = text;
          onText(text);
        }
      } else if (now - seenAt > 1500) {
        last = "";
      }
    }
    if (!stopped) timer = window.setTimeout(tick, everyMs);
  };
  tick();
  return () => {
    stopped = true;
    window.clearTimeout(timer);
  };
}

/** Reads a QR code from a photo the teacher took or picked; null when none is found. */
export async function decodeImageFile(file: Blob): Promise<string | null> {
  const canvas = document.createElement("canvas");
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    try {
      return decodeSource(bitmap, bitmap.width, bitmap.height, PHOTO_SIDE, canvas);
    } finally {
      bitmap.close();
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return decodeSource(image, image.naturalWidth, image.naturalHeight, PHOTO_SIDE, canvas);
  } finally {
    URL.revokeObjectURL(url);
  }
}
