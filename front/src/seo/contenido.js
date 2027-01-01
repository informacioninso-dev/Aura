// Fuente única de lo que Google y las IAs leen de las páginas públicas: título,
// descripción y URL de cada una, las preguntas frecuentes (se ven en la landing
// y van en el JSON-LD) y los datos de la empresa. Lo usan la landing, las
// páginas legales y scripts/prerender.mjs, que arma el HTML estático en el build.
// Reglas de texto: skill landing-aura (solo lo que Aura hace, tuteo, sin frases de IA).

export const SITIO = 'https://aura.binnso.com'

// Frase que describe a Aura igual en todos lados (landing, Play, binnso.com):
// así buscadores e IAs reconocen que es la misma app.
export const DESCRIPCION_AURA =
  'Aura es una app de finanzas personales hecha en Ecuador que te muestra cuánto te queda este mes, estima tu saldo de los próximos meses y te deja simular una compra o un préstamo antes de decidir.'

export const ORGANIZACION = {
  nombre: 'BINNSO',
  url: 'https://binnso.com',
  correo: 'info@binnso.com',
  pais: 'EC',
}

export const PRECIO_PRO = '2.99'

export const PAGINAS = [
  {
    ruta: '/',
    titulo: 'Aura: app de finanzas personales para saber si te alcanza',
    descripcion:
      'App de finanzas personales hecha en Ecuador: mira cuánto te queda este mes, cómo vienen tus próximos meses y simula una compra o un préstamo antes de decidir.',
    prioridad: '1.0',
  },
  {
    ruta: '/privacidad',
    titulo: 'Aviso de privacidad | Aura',
    descripcion: 'Qué datos guarda Aura, para qué los usa, con quién los comparte y cómo puedes pedir que los borremos.',
    prioridad: '0.3',
  },
  {
    ruta: '/terminos',
    titulo: 'Términos de uso | Aura',
    descripcion: 'Las condiciones para usar Aura, qué hace y qué no hace la app, y cómo funcionan los planes Gratis y Pro.',
    prioridad: '0.3',
  },
  {
    ruta: '/eliminar-cuenta',
    titulo: 'Eliminar tu cuenta de Aura',
    descripcion: 'Cómo borrar tu cuenta de Aura y todos tus datos desde la app o la web, o solo algunos datos sin eliminar la cuenta.',
    prioridad: '0.3',
  },
]

export function paginaDe(ruta) {
  return PAGINAS.find((p) => p.ruta === ruta) || PAGINAS[0]
}

// Se muestran en la landing y van tal cual al JSON-LD (Google pide que el
// marcado refleje lo que se ve). Antes de cambiar una respuesta, verificarla en
// el código: planes en back/apps/usuarios/plans.py y FREE_FUTURE_MONTHS.
export const PREGUNTAS_FRECUENTES = [
  {
    pregunta: '¿Qué es Aura?',
    respuesta: DESCRIPCION_AURA,
  },
  {
    pregunta: '¿Cómo sé si me alcanza para una compra o un préstamo?',
    respuesta:
      'En el simulador pones el monto, las cuotas y la tasa de interés. Aura calcula la cuota y compara tu saldo de los próximos meses con y sin esa decisión, y te avisa si algún mes quedaría en negativo.',
  },
  {
    pregunta: '¿Cuánto cuesta Aura?',
    respuesta: `Hay un plan Gratis para registrar tus ingresos y gastos, usar el simulador y ver cómo cierra el próximo mes. El plan Pro cuesta ${PRECIO_PRO} dólares al mes, proyecta tu saldo hasta 40 años y suma el puntaje de salud financiera.`,
  },
  {
    pregunta: '¿Aura se conecta a mi banco o mueve mi dinero?',
    respuesta:
      'No. Aura solo usa lo que tú registras o importas desde tu estado de cuenta o una planilla en Excel o CSV. No presta, no paga y no mueve dinero.',
  },
  {
    pregunta: '¿Funciona en Ecuador y con dólares?',
    respuesta:
      'Sí. Aura está hecha en Ecuador y trabaja en dólares de forma predeterminada. Puedes registrar tus gastos en español, escribiendo o por voz con Dile a Aura.',
  },
  {
    pregunta: '¿Qué pasa con los gastos a cuotas?',
    respuesta:
      'Registras la compra una vez con el número de cuotas y Aura descuenta la cuota de cada mes hasta que termines de pagarla, también en la proyección.',
  },
]
