// Prerender de las páginas públicas (corre después de `vite build`).
//
// Por qué: la web es una SPA y el HTML llegaba vacío. Google lo renderiza con
// demora y los robots de IA (GPTBot, ClaudeBot, PerplexityBot) no ejecutan JS:
// solo veían el <noscript>. Además todas las rutas compartían título y canonical.
// Ahora cada página pública sale como HTML completo con su propio <head>, y React
// la hidrata en el navegador (main.jsx).
//
// Salida en dist/:
//   index.html, privacidad/index.html, terminos/index.html, eliminar-cuenta/index.html
//   app.html      carcasa vacía de la SPA para las rutas privadas (nginx cae aquí)
//   404.html      página de error real (nginx la sirve con código 404)
//   sitemap.xml   todas las páginas públicas con la fecha del build
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  DESCRIPCION_AURA,
  ORGANIZACION,
  PAGINAS,
  PRECIO_PRO,
  PREGUNTAS_FRECUENTES,
  SITIO,
} from '../src/seo/contenido.js'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(raiz, 'dist')
const distSsr = join(raiz, 'dist-ssr')

// Página -> módulo lazy que la dibuja, para precargar su JS y su CSS. Sin el CSS
// en el <head>, el HTML estático se vería sin estilos hasta que baje el chunk.
const MODULO_DE_RUTA = {
  '/privacidad': 'src/pages/legal/PrivacyNotice.jsx',
  '/terminos': 'src/pages/legal/TermsOfUse.jsx',
  '/eliminar-cuenta': 'src/pages/legal/DeleteAccount.jsx',
}

const escaparAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const escaparTexto = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`

function reemplazar(html, regex, nuevo, nombre) {
  if (!regex.test(html)) throw new Error(`prerender: no encontré ${nombre} en index.html`)
  // Función y no texto: el HTML trae montos con "$" y replace() los tomaría como patrones.
  return html.replace(regex, () => nuevo)
}

function recursosDe(manifest, archivo) {
  const css = new Set()
  const js = new Set()
  const visitar = (clave, esRaiz) => {
    const entrada = manifest[clave]
    if (!entrada) return
    if (!esRaiz) js.add(entrada.file)
    for (const c of entrada.css || []) css.add(c)
    for (const imp of entrada.imports || []) visitar(imp, false)
  }
  if (manifest[archivo]) {
    js.add(manifest[archivo].file)
    visitar(archivo, true)
  }
  return { css: [...css], js: [...js] }
}

const organizacion = {
  '@type': 'Organization',
  '@id': `${SITIO}/#organizacion`,
  name: ORGANIZACION.nombre,
  url: ORGANIZACION.url,
  email: ORGANIZACION.correo,
  logo: `${SITIO}/icon-512.png`,
  address: { '@type': 'PostalAddress', addressCountry: ORGANIZACION.pais },
}

function datosEstructurados(pagina) {
  const sitio = {
    '@type': 'WebSite',
    '@id': `${SITIO}/#sitio`,
    name: 'Aura',
    url: `${SITIO}/`,
    inLanguage: 'es',
    publisher: { '@id': organizacion['@id'] },
  }
  if (pagina.ruta !== '/') {
    return [{
      '@context': 'https://schema.org',
      '@graph': [organizacion, sitio, {
        '@type': 'WebPage',
        name: pagina.titulo,
        description: pagina.descripcion,
        url: `${SITIO}${pagina.ruta}`,
        inLanguage: 'es',
        isPartOf: { '@id': sitio['@id'] },
      }],
    }]
  }
  return [{
    '@context': 'https://schema.org',
    '@graph': [
      organizacion,
      sitio,
      {
        '@type': 'SoftwareApplication',
        name: 'Aura',
        applicationCategory: 'FinanceApplication',
        // Al publicarse en Google Play: sumar "Android" y el enlace de la ficha en sameAs.
        operatingSystem: 'Web',
        url: `${SITIO}/`,
        description: DESCRIPCION_AURA,
        inLanguage: 'es',
        publisher: { '@id': organizacion['@id'] },
        offers: [
          { '@type': 'Offer', name: 'Gratis', price: '0', priceCurrency: 'USD' },
          { '@type': 'Offer', name: 'Pro', price: PRECIO_PRO, priceCurrency: 'USD' },
        ],
        featureList: [
          'Cuánto te queda este mes',
          'Proyección de tu saldo mes a mes',
          'Simulador de compras y préstamos',
          'Aviso de meses en negativo',
          'Gastos fijos, variables, puntuales y a cuotas',
          'Registro por voz o texto con Dile a Aura',
          'Puntaje de salud financiera (Pro)',
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: PREGUNTAS_FRECUENTES.map((p) => ({
          '@type': 'Question',
          name: p.pregunta,
          acceptedAnswer: { '@type': 'Answer', text: p.respuesta },
        })),
      },
    ],
  }]
}

function cabecera(html, pagina, recursos) {
  const url = `${SITIO}${pagina.ruta}`
  let h = html
  h = reemplazar(h, /<title>[\s\S]*?<\/title>/, `<title>${escaparTexto(pagina.titulo)}</title>`, '<title>')
  const metas = [
    [/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escaparAttr(pagina.descripcion)}" />`, 'description'],
    [/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`, 'canonical'],
    [/<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${url}" />`, 'og:url'],
    [/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escaparAttr(pagina.titulo)}" />`, 'og:title'],
    [/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escaparAttr(pagina.descripcion)}" />`, 'og:description'],
    [/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escaparAttr(pagina.titulo)}" />`, 'twitter:title'],
    [/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escaparAttr(pagina.descripcion)}" />`, 'twitter:description'],
  ]
  for (const [re, nuevo, nombre] of metas) h = reemplazar(h, re, nuevo, nombre)
  // Lo que la plantilla ya enlaza (CSS y JS de la entrada) no se repite.
  const yaEsta = (archivo) => html.includes(`/${archivo}"`)
  const extra = [
    ...recursos.css.filter((c) => !yaEsta(c)).map((c) => `<link rel="stylesheet" crossorigin href="/${c}">`),
    ...recursos.js.filter((j) => !yaEsta(j)).map((j) => `<link rel="modulepreload" crossorigin href="/${j}">`),
    ...datosEstructurados(pagina).map(jsonLd),
  ].join('\n    ')
  return h.replace('</head>', () => `    ${extra}\n  </head>`)
}

const RAIZ_SPA = /<div id="root">[\s\S]*?<\/div>\s*(?=<\/body>|<script)/

function escribir(ruta, html) {
  const archivo = ruta === '/' ? join(dist, 'index.html') : join(dist, ruta.slice(1), 'index.html')
  mkdirSync(dirname(archivo), { recursive: true })
  writeFileSync(archivo, html)
  return archivo
}

const plantilla = readFileSync(join(dist, 'index.html'), 'utf8')
if (!RAIZ_SPA.test(plantilla)) throw new Error('prerender: no encontré <div id="root"> en index.html')
const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'))
const { render } = await import(pathToFileURL(join(distSsr, 'entry-server.js')).href)

const ahora = new Date()
const fechaIso = ahora.toISOString()
const dia = fechaIso.slice(0, 10)

// 1. Carcasa de la SPA para rutas privadas: sin contenido y fuera del índice.
const carcasa = plantilla
  .replace('<meta name="robots" content="index,follow" />', '<meta name="robots" content="noindex" />')
  .replace(RAIZ_SPA, () => '<div id="root"></div>\n    ')
writeFileSync(join(dist, 'app.html'), carcasa)

// 2. Páginas públicas.
for (const pagina of PAGINAS) {
  const cuerpo = await render(pagina.ruta, fechaIso)
  if (!cuerpo || cuerpo.includes('Cargando Aura...')) {
    throw new Error(`prerender: ${pagina.ruta} salió vacía o con la pantalla de carga`)
  }
  const recursos = MODULO_DE_RUTA[pagina.ruta] ? recursosDe(manifest, MODULO_DE_RUTA[pagina.ruta]) : { css: [], js: [] }
  let html = cabecera(plantilla, pagina, recursos)
  html = html.replace(RAIZ_SPA, () => `<div id="root" data-prerender="${fechaIso}">${cuerpo}</div>\n    `)
  const archivo = escribir(pagina.ruta, html)
  console.log(`prerender: ${pagina.ruta} -> ${archivo.replace(raiz, '').replace(/\\/g, '/')} (${Math.round(html.length / 1024)} KB)`)
}

// 3. 404 real. Autónoma (sin JS): la CSP permite estilos en línea y la fuente es propia.
writeFileSync(join(dist, '404.html'), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <title>Página no encontrada | Aura</title>
    <link rel="icon" type="image/webp" href="/logo.webp" />
    <style>
      @font-face { font-family: 'Schibsted Grotesk'; src: url('/fonts/schibsted-grotesk-400.woff2') format('woff2'); font-weight: 400; font-display: swap; }
      @font-face { font-family: 'Schibsted Grotesk'; src: url('/fonts/schibsted-grotesk-700.woff2') format('woff2'); font-weight: 700; font-display: swap; }
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #f3f6f5; color: #001a35; font-family: 'Schibsted Grotesk', system-ui, sans-serif; }
      main { max-width: 420px; text-align: center; }
      h1 { margin: 0 0 10px; font-size: 28px; font-weight: 700; }
      p { margin: 0 0 24px; color: #4a5b6e; line-height: 1.55; }
      a { display: inline-block; padding: 12px 20px; border-radius: 12px; background: #04a781; color: #001a35; font-weight: 700; text-decoration: none; }
    </style>
  </head>
  <body>
    <main>
      <h1>Esta página no existe</h1>
      <p>Puede que el enlace esté mal escrito o que la página ya no esté. Desde el inicio llegas a todo Aura.</p>
      <a href="/">Ir al inicio de Aura</a>
    </main>
  </body>
</html>
`)

// 4. Sitemap con la fecha de este build.
const urls = PAGINAS.map((p) => `  <url>\n    <loc>${SITIO}${p.ruta}</loc>\n    <lastmod>${dia}</lastmod>\n    <priority>${p.prioridad}</priority>\n  </url>`)
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)

rmSync(distSsr, { recursive: true, force: true })
console.log(`prerender: listo (${PAGINAS.length} páginas, app.html, 404.html, sitemap.xml)`)
