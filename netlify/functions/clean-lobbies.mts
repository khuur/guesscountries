import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { cleanUp } from '../lobby'
import { cleanUpTransfers } from '../transfer'

export default async () => {
  console.log(`Removed ${await cleanUp(blobStore(), Date.now())} old lobbies`)
  console.log(`Removed ${await cleanUpTransfers(blobStore('transfers'), Date.now())} old copies of statistics`)
}

export const config: Config = { schedule: '@daily' }
