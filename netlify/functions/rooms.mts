import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { openRooms } from '../lobby'

export default async () =>
  Response.json(await openRooms(blobStore(), Date.now()), { headers: { 'Cache-Control': 'no-store' } })

export const config: Config = {
  path: '/api/rooms',
  method: 'GET',
  rateLimit: { windowLimit: 200, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
