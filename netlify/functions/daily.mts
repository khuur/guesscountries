import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { handleDaily } from '../daily'

export default async (req: Request) => {
  let body: unknown = null
  const text = await req.text()
  try {
    if (text.length <= 2_000) body = JSON.parse(text)
  } catch {
    // Not a readable request: answered as invalid below.
  }
  const reply = await handleDaily(blobStore('daily'), body, Date.now())
  return Response.json(reply, { status: 'error' in reply ? 400 : 200, headers: { 'Cache-Control': 'no-store' } })
}

export const config: Config = {
  path: '/api/daily',
  method: 'POST',
  // No limit of its own: Netlify's free plan has two for a project, and they guard the rooms and the transfers.
}
