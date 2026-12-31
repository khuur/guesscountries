import type { Config } from '@netlify/functions'
import { blobStore } from '../blob-store'
import { cleanUpBoards } from '../daily'
import { cleanUp } from '../lobby'
import { cleanUpTransfers } from '../transfer'

export default async () => {
  console.log(`Removed ${await cleanUp(blobStore(), Date.now())} old lobbies`)
  console.log(`Removed ${await cleanUpTransfers(blobStore('transfers'), Date.now())} old copies of statistics`)
  console.log(`Removed ${await cleanUpBoards(blobStore('daily'), Date.now())} old daily boards`)
}

export const config: Config = { schedule: '@daily' }
