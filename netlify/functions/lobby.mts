import type { Config } from '@netlify/functions'
import type { LobbyError } from '../../src/lib/lobby'
import { blobStore } from '../blob-store'
import { handleLobby } from '../lobby'

const STATUS: Record<LobbyError, number> = { invalid: 400, missing: 404, taken: 409, full: 409, closed: 410, removed: 410, unwatched: 403 }

export default async (req: Request) => {
  let code = ''
  let body = null
  const text = await req.text()
  try {
    code = decodeURIComponent(new URL(req.url).pathname.split('/').at(-1)!)
    // Long enough for a game with every country and every hint.
    if (text.length <= 24_000) body = JSON.parse(text)
  } catch {
    // Not a readable request: answered as invalid below.
  }
  const reply = await handleLobby(blobStore(), code, body, Date.now(), () => crypto.randomUUID())
  return Response.json(reply, {
    status: 'error' in reply ? STATUS[reply.error] : 200,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export const config: Config = {
  path: '/api/lobby/:code',
  method: 'POST',
  // Ten players behind one address send about 400 requests a minute together, when all get the questions at once.
  rateLimit: { windowLimit: 1000, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
