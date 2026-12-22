---
name: landing-aura
description: Reglas para escribir, revisar o rediseñar la landing pública de Aura (front/src/pages/home/Home.jsx y Home.css, y los textos SEO de front/index.html) y la ficha de las tiendas (Aura_mobile/docs/google-play.md) sin que se lean como hechas con IA ni prometan lo que Aura no hace. Usar siempre que se toque texto, estructura o estilo de la landing o de la ficha, o cuando el usuario pida revisarla, "quitarle lo de IA", mejorar el copy o agregar una sección.
---

# Landing de Aura sin texto de IA

La landing le vende Aura a gente joven de Ecuador (millennial / Gen Z) que quiere
saber si le alcanza la plata. El usuario detecta rápido el texto y el diseño "de
IA" y los rechaza. Esta skill junta las reglas.

## Antes de escribir

1. Leer `MEMORY.md` §1 y §5: posicionamiento, reglas de copy de Ecuador y las
   decisiones vigentes. Manda sobre esta skill si se contradicen.
2. **Ver qué hace Aura de verdad en el código antes de afirmar algo.** Lo que no
   está en el código no va en la landing.
3. **Los planes salen del backend, no de la memoria del que escribe**:
   `back/apps/usuarios/plans.py` (features), las migraciones `seed_*` de
   `back/apps/usuarios/migrations/` (qué tiene cada plan) y
   `ProyeccionAcumuladaView.FREE_FUTURE_MONTHS` en `back/apps/finanzas/views.py`
   (meses que ve Gratis). Una función solo es "de Pro" si el backend la limita.

## Promesas: solo lo que Aura hace

- Aura **calcula y proyecta**: no presta, no paga, no invierte, no mueve dinero ni
  se conecta al banco. Nunca insinuarlo.
- Proyección y simulador son estimaciones: "te muestra", "estima", "compara". Nunca
  "garantiza", "sabrás exactamente", "nunca más un mes en rojo".
- Sin cifras inventadas: ni "+10.000 usuarios", ni "ahorra 30 %", ni
  testimonios, logos de prensa o calificaciones que no existan.
- Datos de ejemplo de la interfaz: montos redondos y creíbles, y fechas que no
  queden viejas (calcular el mes actual en vez de escribir "Julio 2026").
- La ficha de Google Play **no** menciona precios ni cómo pagar Pro (ver
  `Aura_mobile/MEMORY.md` §4). La landing web sí puede mostrarlos.

## Texto

- Voz de Ecuador: **tuteo** (nunca voseo), "registrar" (no "cargar"),
  "contraseña" (no "clave"), "Gratis" (no "Free"), "celular" (no "celu"),
  "gastos a cuotas" (no "diferidos"). Ortografía completa: tildes, ñ, ¿? y ¡!,
  **también** en `index.html` (meta, JSON-LD, `<noscript>`): es lo que sale en
  Google.
- Sin anglicismos cuando hay palabra común: "puntaje" (no "score"), "panel" o
  "resumen" (no "dashboard").
- Hablar de lo que la persona hace o le pasa (llega fin de mes, quiere comprar una
  laptop, le debe a un amigo), no de beneficios abstractos.
- Frases cortas, verbos concretos, montos y meses de ejemplo.
- El lema de marca **"Cuidamos tu plata, para que tú vivas tranquilo."** es una
  decisión de producto (posicionamiento de tranquilidad): se queda. El ángulo
  emocional se cuenta con situaciones concretas, no con frases de calma genéricas.
- El emoji 🐭 de "Cuentas con personas" es de marca dentro de la app; en la landing
  no se usan emojis.

Frases y patrones prohibidos (marcan el texto como IA):

- "solución integral", "todo en uno", "en un solo lugar", "potencia", "impulsa",
  "lleva al siguiente nivel", "transforma", "revoluciona", "sin complicaciones",
  "sin esfuerzo", "sin estrés", "sin el caos", "olvídate de", "di adiós a",
  "la calma que mereces", "diseñado para ti", "fácil e intuitivo", "de tu lado".
- Contrastes armados "No es X, es Y" / "Lo importante no es X. Es Y".
- Tríadas de adjetivos o de beneficios en fila ("Sin tarjeta · Listo en 2 minutos ·
  Hecho para el celular" cuenta como tríada de relleno).
- Preguntas retóricas de gancho ("¿Cansado de...?"). Se permiten las tres preguntas
  reales del producto (¿cuánto me queda?, ¿cómo vienen mis meses?, ¿qué pasa si
  gasto?) porque son lo que la app responde.
- Remates de una palabra ("Listo.", "Así de simple.").
- Guiones largos (—) para encadenar ideas; usar punto o coma.
- Signos de exclamación y mayúsculas para enfatizar.
- Antetítulos en mayúsculas sobre cada sección ("AURA ESTÁ DE TU LADO") y
  numeración decorativa ("01 / AHORA", "02") que no ordena nada.
- Llamados genéricos ("Comienza hoy", "Descubre más"): el CTA dice lo que pasa
  ("Crear cuenta gratis", "Probar el simulador").

## Diseño

- Nada de plantilla SaaS: ni rejilla de tarjetas iguales con ícono (más de 4 es
  señal clara), ni franja de cierre con CTA repetido, ni degradados de moda, ni
  indicadores falsos de "en vivo".
- **Paleta del logo, no la de Tailwind**: azul marino `#001A35`, verde `#04A781`, petróleo
  `#007480` (variables al inicio de `Home.css`). El fondo `#0F172A` y el trío
  esmeralda/violeta son los colores por defecto de Tailwind y de las landings
  generadas: no volver a ellos. Botón verde con texto azul marino (blanco sobre ese
  verde no llega a 4,5:1); enlaces sobre blanco en petróleo. Página clara con una
  sola sección oscura. Fuente **Schibsted Grotesk** **auto-hospedada**
  (`front/public/fonts/`). No volver a Plus Jakarta, Inter, DM Sans ni Outfit: son
  las fuentes por defecto de las plantillas generadas.
- Títulos con peso 700 y sin letras apretadas (tracking ≥ −0,015em); sin palabra
  destacada en otro color ni degradados decorativos (botones, fondos, bordes). La CSP de prod bloquea fuentes,
  scripts e imágenes externas: nada de CDN.
- Imágenes del producto: la pantalla real de la app (hoy `AppPhone` en `Home.jsx`, copia
  de `DashboardScreen.jsx` con los montos de `sembrar_cuenta_demo`; reemplazarla por
  una captura real cuando exista). Nada de fotos de banco de imágenes, tarjetas
  flotantes con cifras inventadas ni filas de íconos con manchas de color. Los datos
  de ejemplo cuadran entre sí (saldo del teléfono = saldo del simulador) y las cuotas
  usan tasas creíbles en Ecuador.

## Revisión final (siempre, antes de entregar)

Recorrer el texto final y responder una por una:

1. ¿Hay alguna frase o patrón de la lista prohibida? Reescribirla.
2. ¿Cada función mencionada existe en el código hoy?
3. ¿Lo que se dice de cada plan coincide con el backend (Gratis vs. Pro)?
4. ¿Se promete un resultado ("nunca", "garantiza", "exactamente")?
5. ¿Hay cifras, logos o testimonios sin fuente real, o fechas de ejemplo viejas?
6. ¿Tildes, ñ y ¿? completos, también en `index.html`? ¿Tuteo y palabras de Ecuador?
7. ¿El diseño cae en algún patrón de plantilla SaaS?

Reportar al usuario qué se cambió por cada punto que falló, en vez de solo
entregar el texto.
