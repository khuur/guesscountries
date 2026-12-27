import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { reloadWhenFilesAreGone } from './lib/version'
import { followViewport } from './lib/viewport'
import { waitForInstall } from './lib/install'
import { unlockSound } from './lib/sound'

followViewport()
reloadWhenFilesAreGone()
waitForInstall()
unlockSound()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
