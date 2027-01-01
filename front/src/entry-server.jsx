// Entrada del prerender (solo build, corre en Node). Arma el HTML de una página
// pública con el mismo árbol de React que el navegador (AppRoutes), pero con
// StaticRouter. prerenderToNodeStream espera a las páginas con lazy() antes de
// devolver, así el HTML trae el contenido y no el "Cargando Aura...".
import { StrictMode } from 'react'
import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router'

import { AppRoutes } from './App.jsx'

export async function render(url, fechaIso) {
  // La landing dibuja meses de ejemplo con esta fecha (ver useHoy en Home.jsx).
  globalThis.__AURA_FECHA_PRERENDER__ = fechaIso
  const { prelude } = await prerenderToNodeStream(
    <StrictMode>
      <StaticRouter location={url}>
        <AppRoutes />
      </StaticRouter>
    </StrictMode>,
  )
  let html = ''
  for await (const chunk of prelude) html += chunk
  return html
}
