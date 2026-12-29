import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { handleTransfer, MAX_SIZE } from '../transfer'

const STATUS = { invalid: 400, missing: 404 }

export default async (req: Request) => {
  let body: unknown = null
  const text = await req.text()
  try {
    if (text.length <= MAX_SIZE) body = JSON.parse(text)
  } catch {
    // Not a readable request: answered as invalid below.
  }
  const reply = await handleTransfer(blobStore('transfers'), body, Date.now())
  return Response.json(reply, {
    status: 'error' in reply ? STATUS[reply.error] : 200,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export const config: Config = {
  path: '/api/transfer',
  method: 'POST',
  // Few enough that nobody can find a code by trying.
  rateLimit: { windowLimit: 15, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
