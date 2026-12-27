import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { cleanUp } from '../lobby'

export default async () => {
  console.log(`Removed ${await cleanUp(blobStore(), Date.now())} old lobbies`)
}

export const config: Config = { schedule: '@daily' }
