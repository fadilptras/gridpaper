import { del, get, set } from 'idb-keyval'

const PREFIX = 'photobooth:image:'

export async function saveImageBlob(id: string, blob: Blob): Promise<void> {
  await set(PREFIX + id, blob)
}

export async function loadImageBlob(id: string): Promise<Blob | undefined> {
  return get<Blob>(PREFIX + id)
}

export async function deleteImageBlob(id: string): Promise<void> {
  await del(PREFIX + id)
}
