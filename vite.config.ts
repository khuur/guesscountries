import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Runs the functions and their storage locally. The other features are not used here. */
async function netlifyDev() {
  const { default: netlify } = await import('@netlify/vite-plugin')
  const off = { enabled: false }
  return netlify({ edgeFunctions: off, database: off, geolocation: off, aiGateway: off, images: off })
}

export default defineConfig(({ command, mode }) => ({
  plugins: [react(), command === 'serve' && mode === 'development' && netlifyDev()],
}))
