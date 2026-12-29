import { getStore } from '@netlify/blobs'
import type { Store } from './lobby'

export function blobStore(name: 'lobbies' | 'transfers' = 'lobbies'): Store {
  // Strong consistency: players have to see each other's last move right away.
  const blobs = getStore({ name, consistency: 'strong' })
  return {
    get: (key) => blobs.getWithMetadata(key, { type: 'json' }),
    set: async (key, value, condition) => (await blobs.setJSON(key, value, condition)).modified,
    delete: (key) => blobs.delete(key).then(() => undefined),
    list: async () => (await blobs.list()).blobs.map((blob) => blob.key),
  }
}
