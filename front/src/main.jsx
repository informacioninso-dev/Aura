import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
  })
}

const root = document.getElementById('root')
const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

// Las páginas públicas llegan prerenderizadas (scripts/prerender.mjs): React
// toma ese HTML en vez de volver a dibujarlo. El resto de rutas llega vacío.
if (root.hasAttribute('data-prerender')) hydrateRoot(root, app)
else createRoot(root).render(app)
