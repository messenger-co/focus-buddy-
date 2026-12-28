import { useEffect, useState } from "react";
import { AccountError } from "../account/server";
import { GUEST, readOwner } from "../account/shelf";
import { SAMPLE_PHOTOS, sampleRole } from "../sample/role";
import { removeWork, sendWork, type JoinedClass, type SentWork } from "../streak/server";

/*
 * Photos of work done on paper. They lie in this browser (IndexedDB), under the account that took
 * them. A photo leaves the device only when the student sends it to a class; a smaller copy then
 * goes to the server for that teacher. Each photo is drawn again before it is kept, which also drops
 * what a camera writes into a file, such as the place.
 */

/** A copy on the server: its number there, and the class it went to. */
export type Copy = { id: string; class: string; name: string; teacher: string };
export type WorkPhoto = { id: string; owner: string; title: string; at: string; type: string; bytes: ArrayBuffer; sent?: Copy[] };

export const MOST_PHOTOS = 60;
const LONGEST_SIDE = 1600;
const DB = sampleRole() ? SAMPLE_PHOTOS : "focus-buddy-work";
const STORE = "photos";
/** What the server takes at most, in bytes (supabase/migrations/202612240002_class_works.sql). */
const MOST_BYTES = { image: 420_000, thumb: 40_000 };

const changed = new Set<() => void>();
const tellAll = () => changed.forEach((tell) => tell());
const owner = () => readOwner()?.id ?? GUEST.id;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const asked = indexedDB.open(DB, 1);
    asked.onupgradeneeded = () => asked.result.createObjectStore(STORE, { keyPath: "id" }).createIndex("owner", "owner");
    asked.onsuccess = () => resolve(asked.result);
    asked.onerror = () => reject(asked.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

/** This student's photos, the newest first. */
export async function readPhotos(): Promise<WorkPhoto[]> {
  if (typeof indexedDB === "undefined") return [];
  const all = await run("readonly", (store) => store.index("owner").getAll(owner()) as IDBRequest<WorkPhoto[]>);
  return all.sort((a, b) => b.at.localeCompare(a.at));
}

async function readOne(id: string): Promise<WorkPhoto> {
  const photo = await run("readonly", (store) => store.get(id) as IDBRequest<WorkPhoto | undefined>);
  if (!photo || photo.owner !== owner()) throw new AccountError("Ảnh này không còn trên máy.");
  return photo;
}

/** A guest has made an account and keeps what they did: the photos go along. */
export async function handOver(to: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const left = await run("readonly", (store) => store.index("owner").getAll(GUEST.id) as IDBRequest<WorkPhoto[]>);
  for (const photo of left) await run("readwrite", (store) => store.put({ ...photo, owner: to }));
  if (left.length) tellAll();
}

/** The picture as a JPEG with its longer side no longer than `side`. */
async function redraw(file: Blob, side: number, quality: number): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new AccountError("Máy không đọc được ảnh này. Thử một ảnh JPG hoặc PNG.");
  });
  const share = Math.min(1, side / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(picture.width * share));
  canvas.height = Math.max(1, Math.round(picture.height * share));
  const pen = canvas.getContext("2d")!;
  // JPEG knows no see-through: without paper under it, a picture without a background turns black.
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new AccountError("Chưa lưu được ảnh. Thử lại nhé."))), "image/jpeg", quality),
  );
}

/** Keeps a photo and returns its number on this device. */
export async function addPhoto(file: Blob, title: string): Promise<string> {
  if (typeof indexedDB === "undefined") throw new AccountError("Trình duyệt này không lưu được ảnh.");
  if ((await readPhotos()).length >= MOST_PHOTOS) throw new AccountError(`Đã đủ ${MOST_PHOTOS} ảnh. Xóa bớt ảnh cũ rồi thêm ảnh mới.`);
  const image = await redraw(file, LONGEST_SIDE, 0.82);
  const photo: WorkPhoto = { id: crypto.randomUUID(), owner: owner(), title, at: new Date().toISOString(), type: image.type, bytes: await image.arrayBuffer() };
  await run("readwrite", (store) => store.add(photo)).catch(() => {
    throw new AccountError("Máy hết chỗ hoặc đang chặn lưu ảnh nên chưa lưu được.");
  });
  tellAll();
  return photo.id;
}

const asText = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new AccountError("Chưa gửi được ảnh. Thử lại nhé."));
    reader.readAsDataURL(blob);
  });

/** The largest of these sizes that the server still takes. Handwriting stays readable in the smallest. */
async function fitting(file: Blob, sizes: readonly (readonly [side: number, quality: number])[], most: number): Promise<string> {
  for (const [side, quality] of sizes) {
    const made = await redraw(file, side, quality);
    if (made.size <= most) return asText(made);
  }
  throw new AccountError("Ảnh này nặng quá. Em chụp lại gần trang giấy hơn nhé.");
}

/** Sends a copy to one class. */
export async function sendPhoto(id: string, to: JoinedClass): Promise<void> {
  const photo = await readOne(id);
  const file = new Blob([photo.bytes], { type: photo.type });
  const image = await fitting(file, [[1400, 0.72], [1300, 0.6], [1100, 0.55], [900, 0.5]], MOST_BYTES.image);
  const thumb = await fitting(file, [[420, 0.62], [360, 0.5], [300, 0.4]], MOST_BYTES.thumb);
  const number = await sendWork(to.id, photo.title, image, thumb);
  // Read again: the photo may have been sent to another class in the meantime.
  const now = await readOne(id);
  await run("readwrite", (store) => store.put({ ...now, sent: [...(now.sent ?? []), { id: number, class: to.id, name: to.name, teacher: to.teacher }] }));
  tellAll();
}

/** Takes a copy back from the server; the photo on this device stays. */
export async function takeBackCopy(copy: string): Promise<void> {
  await removeWork(copy);
  for (const photo of await readPhotos())
    if (photo.sent?.some((one) => one.id === copy)) await run("readwrite", (store) => store.put({ ...photo, sent: photo.sent!.filter((one) => one.id !== copy) }));
  tellAll();
}

/** Deletes a photo here and every copy of it at a teacher's: whoever deletes a photo wants it gone. */
export async function removePhoto(id: string, copies: readonly string[]): Promise<void> {
  for (const copy of copies) await removeWork(copy);
  await run("readwrite", (store) => store.delete(id));
  tellAll();
}

/** The copies of a photo that are still there: the teacher may have taken one down, and after 60 days none is left. */
export const copiesOf = (sent: readonly Copy[], known: readonly SentWork[] | null): Copy[] =>
  known ? sent.filter((copy) => known.some((one) => one.id === copy.id)) : [...sent];

export type ShownPhoto = { id: string; title: string; at: string; url: string; sent: readonly Copy[] };

/** The photos as pictures to show, kept up to date. Null until they have been read. */
export function usePhotos(): ShownPhoto[] | null {
  const [shown, setShown] = useState<ShownPhoto[] | null>(null);
  useEffect(() => {
    let live = true;
    const urls = new Map<string, string>();
    const load = () =>
      readPhotos().then(
        (photos) => {
          if (!live) return;
          setShown(
            photos.map(({ id, title, at, type, bytes, sent = [] }) => {
              const url = urls.get(id) ?? URL.createObjectURL(new Blob([bytes], { type }));
              urls.set(id, url);
              return { id, title, at, url, sent };
            }),
          );
          for (const [id, url] of urls)
            if (!photos.some((one) => one.id === id)) {
              URL.revokeObjectURL(url);
              urls.delete(id);
            }
        },
        // A browser that keeps nothing: the gallery stays empty.
        () => live && setShown([]),
      );
    void load();
    changed.add(load);
    return () => {
      live = false;
      changed.delete(load);
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);
  return shown;
}
