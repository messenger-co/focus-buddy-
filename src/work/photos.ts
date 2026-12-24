import { useEffect, useState } from "react";
import { readOwner } from "../account/shelf";

/*
 * Photos of work done on paper. They lie in this browser only (IndexedDB), under the account that
 * took them, and are never sent anywhere. Each one is drawn again smaller before it is kept, which
 * also drops what a camera writes into a file, such as the place.
 */
export type WorkPhoto = { id: string; owner: string; title: string; at: string; type: string; bytes: ArrayBuffer };

export const MOST_PHOTOS = 60;
const LONGEST_SIDE = 1600;
const DB = "focus-buddy-work";
const STORE = "photos";

const changed = new Set<() => void>();
const owner = () => readOwner()?.id ?? "khach";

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

async function smaller(file: Blob): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error("Máy không đọc được ảnh này. Thử một ảnh JPG hoặc PNG.");
  });
  const share = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * share);
  canvas.height = Math.round(picture.height * share);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Chưa lưu được ảnh. Thử lại nhé."))), "image/jpeg", 0.82),
  );
}

export async function addPhoto(file: Blob, title: string): Promise<void> {
  if (typeof indexedDB === "undefined") throw new Error("Trình duyệt này không lưu được ảnh.");
  if ((await readPhotos()).length >= MOST_PHOTOS) throw new Error(`Đã đủ ${MOST_PHOTOS} ảnh. Xóa bớt ảnh cũ rồi thêm ảnh mới.`);
  const image = await smaller(file);
  const photo: WorkPhoto = { id: crypto.randomUUID(), owner: owner(), title, at: new Date().toISOString(), type: image.type, bytes: await image.arrayBuffer() };
  await run("readwrite", (store) => store.add(photo)).catch(() => {
    throw new Error("Máy hết chỗ hoặc đang chặn lưu ảnh nên chưa lưu được.");
  });
  changed.forEach((tell) => tell());
}

export async function removePhoto(id: string): Promise<void> {
  await run("readwrite", (store) => store.delete(id));
  changed.forEach((tell) => tell());
}

export type ShownPhoto = { id: string; title: string; at: string; url: string };

/** The photos as pictures to show, kept up to date. */
export function usePhotos(): ShownPhoto[] {
  const [shown, setShown] = useState<ShownPhoto[]>([]);
  useEffect(() => {
    let live = true;
    let urls: string[] = [];
    const load = () =>
      readPhotos().then(
        (photos) => {
          if (!live) return;
          const before = urls;
          const next = photos.map(({ id, title, at, type, bytes }) => ({ id, title, at, url: URL.createObjectURL(new Blob([bytes], { type })) }));
          urls = next.map((one) => one.url);
          setShown(next);
          before.forEach((url) => URL.revokeObjectURL(url));
        },
        () => {
          /* A browser that keeps nothing: the gallery stays empty. */
        },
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
