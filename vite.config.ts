import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** Runs the functions and their storage locally. The other features are not used here. */
async function netlifyDev() {
  const { default: netlify } = await import('@netlify/vite-plugin')
  const off = { enabled: false }
  return netlify({ edgeFunctions: off, database: off, geolocation: off, aiGateway: off, images: off })
}

/**
 * Writes into the page when it was built and from which commit (see src/lib/version.ts).
 * Not into the script: its name would change every time, and players would be asked to refresh for nothing.
 */
const version: Plugin = {
  name: 'version',
  apply: 'build',
  transformIndexHtml: () => {
    // Netlify knows the commit. Elsewhere it is somebody's own copy.
    const { COMMIT_REF } = loadEnv('production', '.', 'COMMIT_REF')
    const content = `${new Date().toISOString()} ${COMMIT_REF?.slice(0, 7) ?? 'local'}`
    return [{ tag: 'meta', attrs: { name: 'version', content }, injectTo: 'head' }]
  },
}

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), version, command === 'serve' && mode === 'development' && netlifyDev()],
}))
