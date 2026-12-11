// 完成写真の保存場所。
// localStorage は数MBしか入らないので、写真は IndexedDB に作品IDごとに1枚だけ入れる。

const DB = 'hitome', STORE = 'photos'
const MAX_SIDE = 1280 // 長い辺をこの大きさまで縮める
const QUALITY = 0.82

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result as T)
    req.onerror = () => reject(req.error)
  })
}

export const getPhoto = (id: string) => run<Blob | undefined>('readonly', s => s.get(id))
export const putPhoto = (id: string, blob: Blob) => run<IDBValidKey>('readwrite', s => s.put(blob, id))
export const deletePhoto = (id: string) => run<undefined>('readwrite', s => s.delete(id)).catch(() => undefined)

/** スマホの写真は大きいので、縮めて JPEG にする（向きはブラウザが写真の情報どおりに直す） */
export async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k)
    c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return await new Promise<Blob>((resolve, reject) =>
      c.toBlob(b => (b ? resolve(b) : reject(new Error('画像を作れませんでした'))), 'image/jpeg', QUALITY))
  } finally {
    URL.revokeObjectURL(url)
  }
}
