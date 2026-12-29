import '@fontsource-variable/big-shoulders-display'
import '@fontsource-variable/figtree'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { reloadWhenFilesAreGone } from './lib/version'
import { followViewport } from './lib/viewport'
import { waitForInstall } from './lib/install'
import { followOptions } from './lib/options'
import { unlockSound } from './lib/sound'

followViewport()
followOptions()
reloadWhenFilesAreGone()
waitForInstall()
unlockSound()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
