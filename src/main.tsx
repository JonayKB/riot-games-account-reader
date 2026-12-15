import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'

// Cards light up under the cursor: one listener feeds --mx/--my to whatever card is hovered.
const SPOT = '.card, .wrapped-game, .wrapped-hero, .wrapped-banner, .drop, .story-pick-item'
document.addEventListener('pointermove', (e) => {
  const el = (e.target as Element | null)?.closest?.(SPOT) as HTMLElement | null
  if (!el) return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${e.clientX - r.left}px`)
  el.style.setProperty('--my', `${e.clientY - r.top}px`)
}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline support: only in the build, where sw.js exists. It caches the site's files, never the zip.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined)
  })
}
