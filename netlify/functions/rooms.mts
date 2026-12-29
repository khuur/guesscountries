import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { openRooms } from '../lobby'

export default async () =>
  Response.json(await openRooms(blobStore(), Date.now()), { headers: { 'Cache-Control': 'no-store' } })

export const config: Config = {
  path: '/api/rooms',
  method: 'GET',
  // No limit of its own: Netlify's free plan has two for a project, and the functions that write something need them more.
}
