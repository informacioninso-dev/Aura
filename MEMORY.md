# MEMORY — Memoria de largo plazo de Aura

> Memoria del proyecto que **viaja con el repo**: cualquier agente, en cualquier PC, la lee y la mantiene al día vía git. Cómo mantenerla: ver [AGENTS.md](AGENTS.md).
> Mantenerla **curada y timbre corto** (se carga cada sesión). Última actualización: **2026-12-08**.

## 1. Qué es Aura
App de finanzas personales en español. Muestra cuánto te queda hoy, proyecta tus próximos meses y deja **simular decisiones antes de gastar**. Posicionamiento: vende **tranquilidad** ("alguien cuida tu plata, para que vos vivas tranquilo"), no solo funcionalidad. Público joven (millennial / Gen Z): UX simple y escaneable.

Monorepo:
- `back/` — Django REST Framework (Python 3.12 local / 3.13 server).
- `front/` — React + Vite (SPA). Landing pública en `/` → `front/src/pages/home/`.
- `Aura_mobile/` — Expo / React Native (**repo git PROPIO anidado**; se commitea/pushea desde dentro).

## 2. Stack y servicios
- DB: PostgreSQL (`aura`).
- IA asistente (texto/voz): **Groq** (`GROQ_API_KEY` en `.env`).
- Email: Resend. Planes Free/Pro con features en `back/apps/usuarios/plans.py`.

## 3. Entorno local
- Backend: `Python312/python.exe manage.py runserver 8011 --noreload` desde `back/`. **Reiniciar a mano** tras cambios de modelo/serializer/views (`--noreload`).
- Frontend: Vite en **5173** (`npm run dev`); proxy lee `VITE_DEV_API_TARGET` del `.env` (ya trae `http://127.0.0.1:8011`).
- Mobile: Expo en **8081**. Validar RN sin correr: `babel-preset-expo` transform.
- La app **móvil apunta a PROD** (`https://aura.binnso.com/api/`), no al backend local.
- Cuentas de prueba locales: `demo@test.com` (Pro con datos), `nuevo@test.com` (onboarding), `admin@aura.local` (superadmin). Claves: en el entorno local / gestor (**no se commitean**).
- **Cuenta de prueba para tiendas y capturas**: `python manage.py sembrar_cuenta_demo --email revision@binnso.com` (pide la contraseña por teclado; `--refrescar` borra y vuelve a sembrar SOLO esa cuenta, con fechas relativas a hoy). Pasa por los serializers de la API (mismas validaciones), da Pro de cortesía sin fin y nunca toca cuentas staff. Correrlo antes de cada revisión de Play/App Store para que el historial esté al día.

## 4. Deploy (prod)
Server DigitalOcean `161.35.237.169` (host AURA); **convive con Folk y Academia BINNSO** — no pisar sus puertos/servicios.
- Backend: `/var/www/aura/back`, venv `.venv` (`aura-py3.13`), gunicorn `127.0.0.1:8000`, servicio **`aura-api`**, nginx → `aura.binnso.com`.
- Frontend: `/var/www/aura/front`, nginx sirve `front/dist`.

```
cd /var/www/aura/back
git pull origin main
source .venv/bin/activate        # en el server 'python' NO está en PATH sin esto
pip install -r requirements.txt  # solo si cambió back/requirements.txt (dependencias)
python manage.py migrate         # solo si hubo migración
systemctl restart aura-api       # solo si cambió backend (views/serializers/models)
cd /var/www/aura/front                    # solo si cambió frontend (NO npm ci: disco justo)
export PATH=/opt/node-v24.22.1/bin:$PATH  # Node 24 (el mismo de Folk); el del sistema es 20, EOL
npm install --no-audit --no-fund && NODE_OPTIONS="--max-old-space-size=512" npm run build
```
- **NO usar `deploy.sh`** (es instalación inicial, desactualizado). `collectstatic` suele ser no-op.
- **Dependencias backend**: fuente = `back/pyproject.toml` + `poetry.lock`; prod no usa Poetry y instala desde `back/requirements.txt` (generado del lock, versiones exactas). Al cambiar dependencias: `poetry lock` → regenerar `requirements.txt` → commitear los tres juntos. Antes de oct-2026 el deploy **nunca** instalaba dependencias y el lock llevaba meses desfasado (prod corría versiones vulnerables sin que nadie lo supiera).
- **Auditar seguridad**: `pip-audit -r back/requirements.txt` y `npm audit` en `front/` y `Aura_mobile/`. En móvil **NO** `npm audit fix --force` (propone bajar a Expo 44); los avisos de Expo CLI/Metro son de build, no entran al APK.
- Verificar: `curl -I -H 'Host: aura.binnso.com' https://aura.binnso.com` + `journalctl -u aura-api -n 20`.
- ⚠️ **Un archivo que no existe responde `200 text/html`** (nginx cae al `index.html` de la SPA): para confirmar que el front nuevo está publicado, mirar el **tipo** (`curl -s -o /dev/null -w '%{http_code} %{content_type}' …/fonts/x.woff2` → `font/woff2`) o la fecha de `front/dist/index.html`, nunca solo el 200. `git pull` solo no publica el front: hace falta el `npm run build`.
- **Seguridad del server (desde 2026-10-25)**: SSH **solo con llave** (sin contraseñas; había 14k intentos de fuerza bruta/día), **fail2ban** y **ufw** (solo 22/80/443): un puerto nuevo hacia afuera necesita `ufw allow`; lo interno va por 127.0.0.1 + nginx. `back/.env` en `600` con dueño **`aura`** (dotenv está instalado y Django lo lee como ese usuario: `root:600` tumba la API). Único servicio de Aura: **`aura-api`** (usuario `aura`); un `aura.service` viejo como root le ganaba el puerto 8000 al reiniciar → masked el 2026-10-25. El server baja el código con una **deploy key de solo lectura** (`/var/lib/aura-deploy/github_deploy`, en `core.sshCommand`); el remoto tenía un token `ghp_` incrustado, revocado el 2026-10-25. No volver a usar tokens personales en servidores. **Acceso SSH de agentes (desde 2027-01-01)**: la PC del usuario entra con `ssh -i ~/.ssh/binnso_vps root@161.35.237.169` (llave `francisco-pc-vps`, autorizada por la consola web de DigitalOcean). Si una PC no tiene llave autorizada, la única puerta es la consola web de DigitalOcean (Droplets → Access), nunca reactivar contraseñas por SSH. **Disco de solo 10 GB** aunque el plan (1 GB de RAM) trae 25: el droplet se creó en el plan chico y se agrandó con "CPU and RAM only". Plan del usuario: clonarlo con una snapshot a un droplet nuevo del mismo plan (25 GB) y cambiar el DNS de Aura, Folk y Academia. 2027-01-01: limpieza (logs, cachés de apt/npm/pip) 88 % → 79 %, y tope de logs en `/etc/systemd/journald.conf.d/10-tope.conf` (150 MB).

## 5. Decisiones y aprendizajes clave (gotchas)

- **CSP estricto → self-host SIEMPRE.** El CSP de prod (`back/config/settings.py` `CONTENT_SECURITY_POLICY` + copia en nginx) usa `script/style/font-src 'self'`. **Cualquier recurso externo (Google Fonts, CDNs, scripts, imágenes de otro dominio) se BLOQUEA en prod** (anda en Vite dev, que no aplica CSP, pero NO en prod). Auto-hospedar todo.

- **Tipografía de marca: Schibsted Grotesk** (OFL; desde 2026-12-21, antes Plus Jakarta Sans, que se cambió por ser de las más usadas en landings generadas con IA). Web: self-hosted en `front/public/fonts/schibsted-grotesk-*.woff2` + `@font-face` en `front/src/index.css`, stack `'Schibsted Grotesk', system-ui, ...` en todas las hojas (incluidas auth y legales). Móvil: embebida en el build (ver `Aura_mobile/MEMORY.md`). Gráfico de Play: `Aura_mobile/docs/play/`. **Títulos sin tracking negativo fuerte** (−0,015em, peso 700) y sin degradados decorativos: eran parte del aspecto de plantilla. **Landing con la paleta del logo** (desde 2026-12-22): azul marino `#001A35`, verde `#04A781`, petróleo `#007480`, página clara; también ingreso, registro y recuperar contraseña (`front/src/pages/auth/auth.css`). **Web logueada también** (claro y oscuro): colores en variables de `front/src/index.css` (`--app-accent` = acento de enlaces y selección, `--app-btn`/`--app-on-btn` = botón principal verde con texto azul marino, `--app-lila` quedó como alias del acento). **Regla: un solo color de resalte, el verde del logo, para la acción principal**; lo seleccionado va con un tono suave del acento; rojo solo para eliminar/gastos y **no se cambia** (pedido del usuario). Nada de morado ni de degradados nuevos: usar las variables, no hex sueltos. **App móvil con la misma paleta desde 2026-12-22** (detalle en `Aura_mobile/MEMORY.md`); el teléfono de la landing (`.ap-*` en `Home.css`) copia esos colores: si la app cambia, cambiarlo también.

- **IA / Asistente (Groq)** — `back/apps/finanzas/views.py`:
  - Parse (`/finanzas/asistente/parsear/`): modelo **`openai/gpt-oss-20b`** con `extra_body={'reasoning_effort':'low'}` y `max_tokens` holgado (es modelo de razonamiento: con poco presupuesto el JSON sale vacío).
  - Transcribe (`/finanzas/asistente/transcribir/`): **`whisper-large-v3-turbo`**.
  - ⚠️ Groq **deprecó `llama-3.1-8b-instant`** (sep 2026) y rompió el asistente. Si la IA "muere", revisar modelos vivos: `curl https://api.groq.com/openai/v1/models -H "Authorization: Bearer $GROQ_API_KEY"`.
  - Parse devuelve `{"movimientos":[...]}` (varios en una frase); si es **uno solo, objeto plano** (compat con clientes viejos / móvil).
  - Web usa Web Speech API del navegador para voz; Whisper es para móvil.
  - Roadmap IA: cuotas, cuentas con personas, preguntas/consultas, simular por voz. **Cuidar el costo** (modelo barato, reasoning bajo, prompts cortos).

- **Proyección ("Mi dinero")**: horizonte Pro hasta **40 años** (feature `advanced_projection_months` = 480 meses). **Gratis: 1 solo mes proyectado** (`ProyeccionAcumuladaView.FREE_FUTURE_MONTHS`; el backend lo impone e ignora `months`) + historial real = mitad de `projection_months` (3). Web y móvil replican la regla solo para los textos. Alerta de meses en rojo en la card "Si sigues así".

- **Gastos**: `GastoCorriente` (fijo/variable vía `tipo_monto`), `GastoNoCorriente` (puntual), `Diferido` (cuotas). **Versionado** de fijos: la versión vieja cierra al **fin del mes anterior** al de la nueva (evita doble conteo); chip `vN`. Navegador de mes en Fijos (`anio`/`mes` en el list). Simulador: "Agregar a mis gastos" rutea por tipo; `permitir_futuro` siembra a futuro.

- **Copy / voz (Ecuador)**: tuteo (**tú**, nunca voseo). Decir **"registrar"** (no "cargar"), no usar "vueltas" para deudas. Errores: "No pudimos … Intenta de nuevo." Éxitos cortos ("Gasto guardado.", sin "correctamente"). En gastos/ingresos fijos **"versión" se queda** (concepto del producto, no cambiarlo). El emoji **🐭 de "Cuentas con personas" es de marca: NO cambiarlo**. Guía de copy: https://claude.ai/code/artifact/cafe85ee-c488-493d-ac1f-1aa6bb9cad43

- **SEO: páginas públicas prerenderizadas** (desde 2027-01-01). `npm run build` = build normal + build SSR de `front/src/entry-server.jsx` + `front/scripts/prerender.mjs`, que escribe `dist/index.html`, `dist/<ruta>/index.html` (con título, canonical, OG y JSON-LD propios), `dist/app.html` (SPA vacía con `noindex`), `dist/404.html` y `dist/sitemap.xml`. **Fuente única de títulos, descripciones, precio Pro y preguntas frecuentes: `front/src/seo/contenido.js`** (no tocar `index.html` para eso). nginx (`nginx/aura.conf`, copia exacta en el server) sirve la página prerenderizada, manda las rutas privadas a `app.html` y da **404 real** al resto. ⚠️ **Ruta privada nueva en `App.jsx` → agregarla a la regex de `nginx/aura.conf` y a `robots.txt`**, si no responde 404. Página pública nueva → `PAGINAS` en `contenido.js` (y `MODULO_DE_RUTA` en el prerender si es lazy). En Home no usar la hora/fecha del navegador en el primer render (rompe la hidratación): usar `useHoy()`.
- **Landing y ficha de tiendas sin texto de IA → skill `landing-aura`** (`.claude/skills/landing-aura/SKILL.md`): frases y patrones prohibidos, promesas solo de lo que está en el código y revisión final de 7 puntos. **Lo que la landing dice de cada plan se verifica en el backend** (`plans.py`, migraciones `seed_*`, `FREE_FUTURE_MONTHS`), no de memoria: la landing seguía prometiendo "Proyección de 6 meses" en Gratis y "cuentas con personas" como Pro (es de todos). `index.html` también lleva tildes: es lo que muestra Google.

## 6. Novedades (changelog — agregar arriba)
- **2027-01-01** — **SEO fase 1 publicada**: landing y legales prerenderizadas (Google y las IAs leen el texto sin JS: de ~40 a ~750 palabras en la portada), título "Aura: app de finanzas personales para saber si te alcanza", preguntas frecuentes visibles en la landing (y en JSON-LD), pie con BINNSO y correo, imagen para compartir `og-aura.png` (1200×630), sitemap generado en cada build, 404 reales y `manifest.json` con la paleta del logo.
- **2027-01-01** — **Auditoría SEO y GEO** en `docs/seo-geo-auditoria.md`: una sola URL indexable (todas las rutas sirven el mismo HTML con `canonical` a `/`), soft 404 en cualquier ruta, las IAs solo ven el `<noscript>` (la landing se arma con JS), FAQ en JSON-LD sin FAQ visible, título sin "app de finanzas personales" (el nombre Aura compite con Aura Finance, Auri, Aurio). La competencia rankea con guías comparativas por país y calculadoras (Piggy, Jackito, Hacé Cuentas). Plan en 3 fases. Tarjeta del mes más alto y más bajo publicada en prod.
- **2027-01-01** — Web, "Proyección mensual": tarjeta nueva **"Tu mes más alto y más bajo"** (saldo de cierre más alto y más bajo entre los meses proyectados del plazo elegido, con el mes; el más bajo en rojo si es negativo). Solo front (`computeExtremes` en `Dashboard.jsx`), los datos ya venían. Falta llevarlo a la app móvil.
- **2026-12-23** — **Aura enviada a revisión de producción en Google Play** (solo Ecuador). Textos de Salud financiera con tildes (`back/apps/finanzas/salud.py`; los ven la web y el móvil). Móvil 1.4.1 lista en el código para cuando Play apruebe (ver `Aura_mobile/MEMORY.md`).
- **2026-12-22** — **App móvil con la paleta del logo** (azul marino, botón verde con texto azul marino, sin lila ni pizarra; el rojo igual). El teléfono de la landing se actualizó a esos mismos colores.
- **2026-12-22** — **Landing nueva, clara y con la paleta del logo** (el fondo `#0F172A` y el verde/violeta eran los de Tailwind). Portada con la pantalla "Mi dinero" de la app copiada en un teléfono (`AppPhone`), una sola sección oscura (Cómo funciona), simulador que cuadra con el teléfono (cuota de $82 a 12 meses, tasa creíble) y planes en tarjetas. `theme-color` azul marino. Backend: banda "Frágil" con tilde.
- **2026-12-22** — Páginas legales, resultado de pago y pantalla de carga con la misma estética clara (todas las páginas públicas = landing). El resultado de pago usaba una clase `btn-primary` que no existía: sus botones salían sin estilo; ahora usa la tarjeta de `auth.css`. Fuera los antetítulos en mayúsculas de las legales y tildes corregidas.
- **2026-12-22** — **Web logueada con la paleta del logo** en modo claro (= landing) y oscuro (azul marino `#06182C` en vez del pizarra de Tailwind): ~340 colores sueltos pasados a variables, fuera los degradados lila→verde (botones verdes sólidos, tarjetas con tono plano), logo "Aura" en el menú. El rojo quedó igual.
- **2026-12-22** — Ingreso, registro y recuperar contraseña de la web con la misma estética que la landing (fondo claro, paleta del logo, sin brillos ni degradado en el botón, "Aura" en vez de "AURA" y sin frases bajo el logo).
- **2026-12-21** — **Fuente de marca nueva: Schibsted Grotesk** en web, landing, páginas legales, móvil y gráfico de Play. Landing sin degradados decorativos (botón sólido, sin cuadrícula ni brillo de fondo, sin franja lateral ni barras de color) y títulos con peso 700 sin letras apretadas.
- **2026-12-21** — Landing revisada con la skill nueva `landing-aura`: planes corregidos contra el backend (Gratis = próximo mes; Pro = 40 años, modos y puntaje de salud), fuera antetítulos en mayúsculas, numeración decorativa, "No es X, es Y", la franja de cierre y la rejilla de 8 tarjetas (ahora lista); mes de ejemplo calculado; footer con "Eliminar cuenta". `index.html` con tildes (decía "40 anos") y `operatingSystem: Web` hasta publicar en Play. Ficha de Play reescrita con las mismas reglas.
- **2026-12-21** — Comando `sembrar_cuenta_demo` (cuenta de prueba de tiendas con datos ficticios: 3 meses de historial, gasto fijo con 2 versiones, variables con consumos reales, cuotas, cuentas con personas y presupuestos). App móvil: ajustes de Play y Dile a Aura con varios movimientos (ver `Aura_mobile/MEMORY.md`).
- **2026-12-08** — **Publicación en Google Play en curso**: cuenta de **organización** (nombre público BINNSO, con DUNS) creada y verificada por nuestra parte; falta que Google active "Create app". Estado, decisiones y todo lo que se carga en Play: `Aura_mobile/MEMORY.md` + `Aura_mobile/docs/google-play.md`. Regla que toca a la web también: la app **no vende ni enlaza pagos** (Pro se cobra solo en aura.binnso.com, modelo Netflix); las páginas `/privacidad`, `/terminos` y `/eliminar-cuenta` las exige Play: no moverlas ni ponerlas tras login.
- **2026-10-24** — Parche de seguridad (avisos de oct-2026): Django 5.2.18, DRF 3.18.3 (DoS sin login), Pillow 13 (RCE por imagen; afecta foto de perfil), PyJWT 2.15, cryptography 50, certifi 2026.10.23 (CA eMudhra comprometida, la del 21/10), urllib3 2.8, sqlparse 0.6; `requests` declarado (lo usa PayPhone). Nuevo `back/requirements.txt` + paso `pip install` en el deploy. Web: axios 1.20.0, vite 8.3.5 (0 avisos). Móvil: ver su MEMORY. Pendiente en server: el `node` del sistema sigue en 20 (EOL); el build de Aura pasa a usar `/opt/node-v24.22.1` (el de Folk), y `apt upgrade` (nginx, Redis 7.0 EOL, PostgreSQL, Python).
- **2026-10-13** — Plan Gratis: la proyección pasa de 3 a **1 mes proyectado** (pedido del usuario). App móvil: auditoría UX implementada (ver `Aura_mobile/MEMORY.md`); prioridad = **paridad funcional total con la web**, porque mucha gente usará solo el móvil.
- **2026-10-13** — Revisión de copy módulo por módulo (web + móvil) con las reglas de la sección 5. Ortografía (tildes, ñ, ¿?) en toda la web. Asistente renombrado **"Dile a Aura"** (antes "Aura AI"); se le quitó el voseo. "clave" → "contraseña" y "Free" → "Gratis" en todo lado. Textos de "simular con tasa 0%" actualizados (el Simulador ya tiene Pago único / Gasto mensual).
- **2026-10** — Asistente: varios movimientos en una frase. IA migrada a `gpt-oss-20b` (Groq deprecó el modelo anterior). Fuente Plus Jakarta self-hosted. Landing con fortalezas + ángulo emocional + SEO (JSON-LD, `<noscript>`, sitemap). Horizonte de proyección hasta 40 años.
- **2026-08/09** — Navegador de mes + chip de versión en gastos fijos; fix de doble conteo en versionado. Simulador "agregar a mis gastos" por tipo. Outlook de proyección (meses en rojo). Score de salud financiera. `pagar_el_resto` en diferidos.
