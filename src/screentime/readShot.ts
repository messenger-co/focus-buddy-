import wordsUrl from "@tesseract.js-data/vie/4.0.0_best_int/vie.traineddata.gz?url";
import plainCoreUrl from "tesseract.js-core/tesseract-core-lstm.wasm.js?url";
import quickCoreUrl from "tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url";
import workerUrl from "tesseract.js/dist/worker.min.js?url";
import type { PSM } from "tesseract.js";
import { together, totalsIn, type Reading } from "./durations";

/*
 * Reads a picture of the phone's screen-time page on the device itself. The reader (Tesseract) and
 * its Vietnamese letters come from this site, about 3 MB once; the picture goes nowhere.
 */

const WIDTH = 1100;
const LSTM_ONLY = 1;
const absolute = (url: string) => new URL(url, window.location.href).href;

/** Whether this browser can do several sums at once (WebAssembly SIMD); the reader for that is much quicker. */
const quick = (): boolean => {
  try {
    return WebAssembly.validate(
      new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]),
    );
  } catch {
    return false;
  }
};

async function open(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw new Error("Không mở được ảnh này. Em chọn ảnh chụp màn hình khác nhé.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Grey, dark on light, and wide enough for small letters: a phone in the dark theme reads like any other. */
function prepare(image: HTMLImageElement): HTMLCanvasElement {
  const scale = WIDTH / image.naturalWidth;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  // Nobody's total stands further down than a few screens.
  canvas.height = Math.min(4000, Math.max(1, Math.round(image.naturalHeight * scale)));
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) throw new Error("Trình duyệt này không đọc được ảnh. Em gõ số phút vào ô dưới nhé.");
  pen.imageSmoothingQuality = "high";
  pen.drawImage(image, 0, 0, WIDTH, image.naturalHeight * scale);
  const picture = pen.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = picture;
  let light = 0;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = Math.round(0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]);
    data[i + 3] = 255;
    light += data[i];
  }
  if (light / (data.length / 4) < 110) for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255 - data[i];
  pen.putImageData(picture, 0, 0);
  return canvas;
}

/** The total on the picture. `onShare` hears how far the work has come, from 0 to 1. */
export async function readShot(file: Blob, onShare: (share: number) => void): Promise<Reading> {
  const picture = prepare(await open(file));
  onShare(0.05);
  let looks = 0;
  const reader = await import("tesseract.js")
    .then(({ createWorker }) =>
      createWorker("vie", LSTM_ONLY, {
        workerPath: absolute(workerUrl),
        corePath: absolute(quick() ? quickCoreUrl : plainCoreUrl),
        // The reader adds "/vie.traineddata.gz" to this. Behind a "#" that changes nothing, and the file keeps the name the build gave it.
        langPath: `${absolute(wordsUrl)}#`,
        workerBlobURL: false,
        cacheMethod: "none",
        logger: ({ status, progress }) => {
          if (status === "loading language traineddata") onShare(0.15 + progress * 0.25);
          if (status === "recognizing text") onShare(0.4 + (looks + progress) * 0.3);
        },
      }),
    )
    .catch(() => {
      throw new Error("Chưa tải được phần đọc ảnh. Em kiểm tra mạng rồi thử lại, hoặc gõ số phút vào ô dưới.");
    });
  /** 11 looks for words anywhere, also inside a ring; 3 looks for the blocks of a page. Each misses things the other sees. */
  const look = async (way: "11" | "3") => {
    await reader.setParameters({ tessedit_pageseg_mode: way as PSM });
    const { data } = await reader.recognize(picture, {}, { blocks: true });
    const lines = (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines));
    return totalsIn(
      lines.map((line) => ({ text: line.text.trim(), height: Math.max(0, ...line.words.map((word) => word.bbox.y1 - word.bbox.y0)) })),
      WIDTH,
    );
  };
  try {
    const first = await look("11");
    looks = 1;
    return together(first, await look("3"));
  } finally {
    void reader.terminate();
  }
}
