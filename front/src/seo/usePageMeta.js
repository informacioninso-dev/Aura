import { useEffect } from 'react'
import { useLocation } from 'react-router'

import { PAGINAS, SITIO } from './contenido'

function setMeta(selector, attr, value) {
  const el = document.head.querySelector(selector)
  if (el) el.setAttribute(attr, value)
}

// El HTML prerenderizado ya trae título, descripción y canonical de cada página
// pública. Al navegar dentro de la web (sin recargar) hay que ponerlos a mano,
// o la pestaña y lo que se comparte siguen diciendo lo de la página anterior.
export function usePageMeta() {
  const { pathname } = useLocation()
  useEffect(() => {
    const pagina = PAGINAS.find((p) => p.ruta === pathname)
    if (!pagina) return
    const url = `${SITIO}${pagina.ruta}`
    document.title = pagina.titulo
    setMeta('meta[name="description"]', 'content', pagina.descripcion)
    setMeta('link[rel="canonical"]', 'href', url)
    setMeta('meta[property="og:url"]', 'content', url)
    setMeta('meta[property="og:title"]', 'content', pagina.titulo)
    setMeta('meta[property="og:description"]', 'content', pagina.descripcion)
    setMeta('meta[name="twitter:title"]', 'content', pagina.titulo)
    setMeta('meta[name="twitter:description"]', 'content', pagina.descripcion)
  }, [pathname])
}
