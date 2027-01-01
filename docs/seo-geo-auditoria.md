# Auditoría SEO y GEO de aura.binnso.com

Revisión del 1 de enero de 2027. Se midió lo que producción sirve hoy (no el código local), se buscó a la competencia con las búsquedas que haría alguien en Ecuador y se revisaron sus páginas.

- **SEO**: aparecer en Google.
- **GEO** (Generative Engine Optimization): que ChatGPT, Gemini, Perplexity y las respuestas con IA de Google recomienden o citen a Aura.

---

## 1. Resumen

Aura tiene buena base técnica (HTTPS, compresión, caché, CSP, velocidad aceptable), pero **para Google y para las IAs casi no existe**:

1. **Hay una sola página indexable.** Todas las rutas devuelven el mismo HTML, con el mismo título y un `canonical` que apunta a la portada. Privacidad, Términos y Eliminar cuenta se leen como copias de la portada.
2. **Las IAs no ven la landing.** La web se arma con JavaScript en el navegador. Los robots de IA (GPTBot, ClaudeBot, PerplexityBot) casi nunca ejecutan JavaScript: de toda la landing solo leen el bloque `<noscript>` (un título, un párrafo y 5 viñetas).
3. **Aura no sale buscando su propio nombre.** "Aura app finanzas personales" devuelve Aura Finance (EE. UU.), Auri, Aurio y "Expenses Aura", nada de aura.binnso.com. "Aura" es un nombre muy usado, así que la página tiene que decir "app de finanzas personales" y "Ecuador" junto al nombre.
4. **La competencia gana con contenido, no con su portada.** En "apps para controlar gastos en Ecuador" los que aparecen son guías comparativas (Piggy, Jackito, Primicias, Seguros del Pichincha). En "simulador de crédito Ecuador" aparecen calculadoras con preguntas frecuentes (Hacé Cuentas, Ecuador Legal Online, elyex, los bancos). Aura no tiene ninguna página así.
5. **Lo que diferencia a Aura no aparece en ningún lado.** Ninguna guía de Ecuador menciona una app que proyecte tu saldo de los próximos meses y te deje simular un préstamo antes de pedirlo. Ese es el espacio libre.

---

## 2. Competencia

### 2.1 Competidores directos (lo que la gente compara con Aura)

| App | Qué hace | Cómo se registra | Enfoque Ecuador | Se parece a Aura en |
|---|---|---|---|---|
| **Wallet** (BudgetBakers) | Presupuestos, cuentas, planificación | Manual + conexión bancaria (de pago) | Multimoneda; no confirma bancos locales | Planificación |
| **Monefy** | Anotar gastos rápido | Manual | Ninguno | Sencillez |
| **Spendee** | Gastos y presupuestos | Manual o bancos | Funciona sin banco | Presupuestos |
| **Money Manager** | Gastos, cuentas | Manual | Ninguno | — |
| **Fintonic** | Agrega bancos (España, México) | Automático | No tiene bancos de Ecuador | — |
| **YNAB** | Presupuesto base cero, de pago | Manual o bancos de EE. UU. | Ninguno | Pensar antes de gastar |
| **Piggy** (Argentina) | Gastos, tarjetas, dividir gastos | Manual, Mercado Pago | Tiene guía para Ecuador | — |
| **Jackito** (antes Chanchito, Perú) | Registra por WhatsApp | Chat | Ninguno | Registrar hablando (como Dile a Aura) |
| **Cashflows Pro** (iOS) | Saldo futuro con meses en negativo | Manual | Ninguno | **La proyección**: es lo más parecido a Aura |
| **Raíz**, **Alba** | Gastos; Raíz lee facturas del SRI (iPhone) | Manual / SRI | Raíz sí | — |
| **Apps de los bancos** (Pichincha, Guayaquil) | Movimientos y simulador de crédito del banco | Automático | Total | El simulador |

**Conclusión**: nadie en Ecuador junta las tres cosas de Aura: cuánto te queda, cómo vienen tus meses y qué pasa si pides ese préstamo. Los bancos tienen simulador, pero solo te dicen la cuota, no si te alcanza con tus gastos.

### 2.2 Quién aparece en Google y por qué

| Búsqueda | Quién sale | Qué tipo de página |
|---|---|---|
| mejores apps para controlar gastos Ecuador 2026 | piggy.com.ar, primicias.ec, segurosdelpichincha.com, chanchito/jackito, kraveygardens | Guías comparativas |
| simulador de crédito Ecuador cuota | hacecuentas.com/ec, ecuadorlegalonline.com, elyex.com, bancos | Calculadoras con guía |
| cuánto me queda del sueldo / me alcanza el dinero | Mercado Pago, BBVA, Banamex (blogs), financer.es (calculadora) | Artículos y calculadoras |
| app que proyecte mi saldo / simular compra | Fichas de App Store (Cashflows Pro, Budget Planner, Future Balance) | Fichas de tienda |

### 2.3 Lo que hacen bien las páginas que ganan

Revisamos tres a fondo:

- **Piggy, "Mejores apps para controlar gastos en Ecuador (2026)"**: título con país y año; H1 igual; tabla "qué app elegir según tu situación" y otra comparativa de 6 apps; sección de **preguntas frecuentes** (5); fecha de revisión visible; firma "Equipo Piggy" y una nota de **transparencia** que dice que son parte interesada; datos de Ecuador (dólar como moneda oficial, citando al BCE). Unas 1.500 palabras. Se recomiendan a sí mismos primero, pero con honestidad ("no existe una mejor opción para todos").
- **Jackito, "Las mejores apps para controlar gastos en 2026"**: mismo formato (criterios, comparativa, tabla, "cuál elegir según cómo eres", preguntas frecuentes), con fecha de publicación y de actualización.
- **Hacé Cuentas, créditos Ecuador**: calculadora de préstamo quirografario IESS, BIESS, banca, vehicular y tarjeta, con texto alrededor: tasa nominal vs. efectiva, tope del BCE, francés vs. alemán, unas 10 preguntas frecuentes, **autor con nombre**, "datos y metodología" y JSON-LD completo (Organization, Person, WebSite, FAQPage, BreadcrumbList).

El patrón es el mismo en las tres: **respuesta directa, tabla, preguntas frecuentes, fecha, quién lo escribe y datos del país.** Es justo el formato que más citan las IAs.

---

## 3. SEO técnico (lo que producción sirve hoy)

### 3.1 Lo que está bien

- HTTPS con HSTS preload; `http://` redirige con 301.
- HTML y recursos con gzip; JS y CSS con caché de 1 año (nombres con hash).
- JS principal de 105 KB comprimido; respuesta del servidor entre 0,6 y 1 s.
- `robots.txt` correcto: deja pasar a todos los robots (también a los de IA) y bloquea las rutas privadas. Declara el sitemap.
- `lang="es"`, `viewport`, `canonical`, Open Graph y Twitter presentes.
- Un solo H1 y jerarquía H2/H3 ordenada en la landing.
- JSON-LD `SoftwareApplication` con precios, coherente con la landing ($0 y $2,99).

### 3.2 Problemas, de más grave a menos

| # | Problema | Qué pasa | Cómo se arregla |
|---|---|---|---|
| 1 | **Todas las rutas sirven el mismo HTML** | `/privacidad`, `/terminos` y `/eliminar-cuenta` llegan con el título de la portada y `canonical` a `/`. Google las toma como duplicados. | Generar HTML estático por ruta pública en el build (prerender), cada una con su `title`, `description` y `canonical`. |
| 2 | **Páginas que no existen responden 200** | `/llms.txt` o `/cualquier-cosa` devuelven la landing con 200 (el típico "soft 404"). Google lo marca como baja calidad y puede indexar basura. | nginx: solo las rutas de la app caen al `index.html`; el resto devuelve un 404 real. |
| 3 | **El contenido depende de JavaScript** | Google renderiza JS (con demora), pero los robots de IA no: solo ven el `<noscript>`. | Prerender de la portada y de las páginas públicas (sigue siendo SPA; no hace falta SSR). |
| 4 | **FAQ en JSON-LD sin FAQ visible** | Las pautas de Google piden que los datos estructurados reflejen lo que se ve en la página. Hoy las 4 preguntas solo existen en el código. | Sección "Preguntas frecuentes" visible en la landing, con el mismo texto. |
| 5 | **Título y descripción sin palabras que la gente busca** | "Aura \| Mira hasta dónde llega tu plata" no dice "app", "finanzas personales", "controlar gastos" ni "Ecuador". Con un nombre tan común, Google no sabe qué Aura es. | Ej.: "Aura: app de finanzas personales para saber si te alcanza" (≤ 60 caracteres). La descripción debe nombrar la proyección y el simulador de préstamos. |
| 6 | **Imagen para compartir = logo de 3 KB** | En WhatsApp, Facebook o LinkedIn sale un cuadrito o nada. | Imagen de 1200×630 (PNG o JPG) con el teléfono de la landing y el lema. |
| 7 | **Sitemap con una sola URL y fecha vieja** (2026-09-29) | No sirve para descubrir páginas nuevas. | Generarlo en el build con todas las páginas públicas y su fecha real. |
| 8 | **Sin datos de la empresa** | No hay `Organization` (BINNSO, logo, contacto) ni se ve quién está detrás. | JSON-LD `Organization` + `WebSite`, y en el pie: "Hecho por BINNSO en Ecuador" y soporte@binnso.com. |
| 9 | **`operatingSystem: "Web"`** | Cuando Play apruebe la app, el dato queda viejo. | Agregar "Android", el enlace de Play y un botón "Disponible en Google Play" en la landing. |
| 10 | `msapplication-TileColor` en `#0F172A` | Es el pizarra viejo. Detalle menor. | Cambiarlo a `#001A35`. |

### 3.3 Search Console

El dominio `binnso.com` ya está verificado en Search Console (se hizo para Play). Falta:

- Enviar `https://aura.binnso.com/sitemap.xml`.
- Inspeccionar la portada y pedir indexación.
- Revisar cada mes qué búsquedas traen visitas y qué páginas quedaron fuera.

---

## 4. GEO: que las IAs recomienden a Aura

### 4.1 Cómo eligen las IAs qué citar (2026)

- **Leen lo que está en el HTML**, no lo que arma JavaScript. Sin prerender, para ellas Aura es el `<noscript>`.
- **Citan respuestas directas y fáciles de extraer**: una definición en la primera frase, tablas, listas, cifras concretas y fecha de actualización.
- **Recomiendan lo que aparece en muchos sitios.** Si preguntas "mejor app para controlar gastos en Ecuador", la IA arma la respuesta con las guías de Piggy, Primicias o Seguros del Pichincha. Si Aura no está ahí, no aparece.
- **La descripción tiene que ser la misma en todos lados** (landing, ficha de Play, binnso.com, redes), así la IA reconoce que todo es la misma Aura.
- **`llms.txt`**: es opcional y de poco efecto. Google dijo que sus funciones de IA no lo leen, y otros robots casi no lo usan. Hoy `/llms.txt` responde con la landing en HTML, y eso es peor que no tenerlo. Si se agrega, que sea un archivo de texto real y corto. Prioridad baja.
- No hace falta marcado especial para las respuestas con IA de Google: cuentan el contenido y que los robots puedan entrar.

### 4.2 Estado actual de Aura para las IAs

| Criterio | Estado |
|---|---|
| Robots de IA pueden entrar | ✅ `robots.txt` los deja pasar |
| Ven el contenido | ❌ Solo el `<noscript>` |
| Definición clara de qué es Aura | ⚠️ Solo en el JSON-LD y el `<noscript>` |
| Preguntas y respuestas visibles | ❌ |
| Datos de Ecuador (dólar, tasas del BCE, IESS/BIESS) | ❌ |
| Quién está detrás (empresa, país, contacto) | ❌ |
| Menciones en otros sitios | ❌ Ninguna encontrada |
| Ficha de Play | ⏳ En revisión |

### 4.3 La frase que tiene que repetirse en todos lados

> Aura es una app de finanzas personales hecha en Ecuador que te muestra cuánto te queda este mes, estima tu saldo de los próximos meses y te deja simular una compra o un préstamo antes de decidir.

Usarla igual (o casi igual) en la landing, la ficha de Play, binnso.com y las redes.

---

## 5. Plan de trabajo

### Fase 1: lo técnico (1 o 2 días, sin contenido nuevo)

1. **Prerender** de `/`, `/privacidad`, `/terminos` y `/eliminar-cuenta` en el build de Vite, cada uno con su `title`, `description` y `canonical`.
2. **404 real** en nginx para lo que no sea una ruta de la app.
3. **Preguntas frecuentes visibles** en la landing (las del JSON-LD más 2 o 3: "¿Funciona en Ecuador con dólares?", "¿Necesito conectar mi banco?", "¿Tiene app para Android?").
4. **Título y descripción** con "app de finanzas personales".
5. **Imagen para compartir** de 1200×630.
6. **Sitemap** generado en el build; **JSON-LD** con `Organization` y `WebSite`; color del mosaico corregido.
7. Pie con "Hecho por BINNSO en Ecuador" y contacto.
8. Search Console: enviar el sitemap y pedir indexación.

### Fase 2: páginas que responden lo que la gente busca

Cada una prerenderizada, escrita con las reglas de la skill `landing-aura` (sin frases de IA, solo lo que Aura hace, voz de Ecuador), con fecha, tabla si aplica y preguntas frecuentes.

1. **Simulador de préstamos público** (`/simulador-de-prestamos`). Calcula la cuota con monto, plazo y tasa, sin cuenta, y termina con "¿Te alcanza con tus gastos? Pruébalo en Aura". Es la búsqueda con más intención y Aura ya tiene la fórmula (`utils/simulacion.js` / `services.py`). Mencionar el tope de tasa del BCE para consumo (verificar la cifra vigente con el BCE antes de publicarla).
2. **Guía "Apps para controlar gastos en Ecuador"** (`/guias/apps-para-controlar-gastos-ecuador`). Comparativa honesta, como la de Piggy: tabla, "cuál elegir según tu caso", nota de que Aura es parte interesada y fecha de revisión.
3. **"¿Cuánto me queda del sueldo?"** (`/guias/cuanto-me-queda-del-sueldo`): calculadora simple de ingresos menos gastos fijos y variables, con ejemplo en dólares.
4. **"¿Conviene comprar a cuotas?"** (`/guias/comprar-a-cuotas`): cuota, total con interés y cómo afecta los próximos meses.

### Fase 3: fuera del sitio (continuo)

1. Cuando Play apruebe: enlace de Play en la landing, en el JSON-LD (`sameAs`) y en binnso.com.
2. Pedir que incluyan a Aura en las guías que ya rankean: Primicias, el blog de Seguros del Pichincha, medios de tecnología de Ecuador. Product Hunt en español.
3. Enlace a Aura desde binnso.com con la frase de la sección 4.3.
4. **Medir cada mes** con estas preguntas en ChatGPT, Gemini, Perplexity y Google (modo IA), anotando si Aura aparece:
   - "mejor app para controlar gastos en Ecuador"
   - "app para saber si me alcanza el sueldo"
   - "app que proyecte mi saldo de los próximos meses"
   - "simular un préstamo antes de pedirlo Ecuador"
   - "app de finanzas personales en dólares"
   - "qué es Aura app de finanzas"

---

## 6. Fuentes

- Competencia y búsquedas: [Piggy, guía Ecuador](https://piggy.com.ar/guias/mejores-apps-controlar-gastos-ecuador/), [Jackito (antes Chanchito)](https://www.chanchito.app/blog/app-para-controlar-gastos), [Hacé Cuentas Ecuador](https://hacecuentas.com/ec/finanzas-personales/creditos-y-ahorro), [Primicias](https://www.primicias.ec/economia/aplicaciones-digitales-ahorro-control-presupuesto-dolares-ecuador-92239/), [Seguros del Pichincha](https://segurosdelpichincha.com/blogs/apps-para-ahorrar-y-organizar-tus-finanzas), [La Tercera](https://www.latercera.com/practico/noticia/la-mejor-app-para-controlar-tus-gastos/AUCR6NI6JFEH5FP2HJGJP6RRRQ/), [Finantres](https://finantres.com/alternativas-a-fintonic/), [Cashflows Pro](https://apps.apple.com/py/app/cashflows-pro/id1543829197), [Ecuador Legal Online, simulador Pichincha](https://www.ecuadorlegalonline.com/creditos/banco-pichincha-simulador-de-prestamos-calcula-tu-cuota-de-pago), [Aura Finance (EE. UU.)](https://apps.apple.com/us/app/aura-finance/id1597219864), [Auri](https://play.google.com/store/apps/details?id=app.auri.mobile).
- GEO: [LLMrefs, guía GEO 2026](https://llmrefs.com/generative-engine-optimization), [LLM Pulse, guía GEO](https://llmpulse.ai/blog/geo-guide/), [What Gets Cited (arXiv)](https://arxiv.org/pdf/2605.25517), [Citas de ChatGPT (arXiv)](https://arxiv.org/pdf/2610.15382).
- Medición técnica: `curl` contra https://aura.binnso.com el 2027-01-01 (códigos, tipos, compresión, caché, tiempos y HTML crudo por ruta).
