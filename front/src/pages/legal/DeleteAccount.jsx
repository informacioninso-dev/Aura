import { Link } from 'react-router'

import LegalShell, { LEGAL_EMAIL } from './LegalShell'

export default function DeleteAccount() {
  return (
    <LegalShell
      title="Eliminar tu cuenta de Aura"
      summary="Puedes borrar tu cuenta y tus datos cuando quieras, desde la app, desde la web o por correo."
    >
      <section>
        <h2>1. Desde la app</h2>
        <p>Abre Aura y entra a <strong>☰ Más → Mi perfil → Eliminar cuenta</strong>. Escribe tu contraseña y confirma.</p>
      </section>

      <section>
        <h2>2. Desde la web</h2>
        <p>
          <Link to="/login">Inicia sesión</Link> en aura.binnso.com, entra a <strong>Perfil</strong> y usa
          {' '}<strong>Eliminar mi cuenta</strong> al final de la página.
        </p>
      </section>

      <section>
        <h2>3. Por correo</h2>
        <p>
          Si ya no puedes entrar, escribe a <a href={`mailto:${LEGAL_EMAIL}?subject=Eliminar%20mi%20cuenta%20de%20Aura`}>{LEGAL_EMAIL}</a>
          {' '}desde el correo con el que te registraste, con el asunto "Eliminar mi cuenta de Aura".
          La atendemos en un plazo máximo de 15 días.
        </p>
      </section>

      <section id="borrar-datos">
        <h2>Borrar solo algunos datos, sin eliminar la cuenta</h2>
        <p>
          Cada registro se borra por separado, en la app o en la web: abre la sección (Lo ganado, Lo gastado,
          Gastos a cuotas, Cuentas con personas o Presupuesto), elige el registro y toca <strong>Eliminar</strong>.
          Se borra de inmediato. Si prefieres que lo hagamos nosotros, escribe a
          {' '}<a href={`mailto:${LEGAL_EMAIL}?subject=Borrar%20datos%20de%20Aura`}>{LEGAL_EMAIL}</a> desde el
          correo de tu cuenta, diciendo qué datos quieres borrar. Lo atendemos en un plazo máximo de 15 días.
        </p>
      </section>

      <section>
        <h2>Qué se elimina y qué se conserva</h2>
        <ul>
          <li>Se eliminan de inmediato: tu correo, nombre de usuario, foto, contraseña, ingresos, gastos, cuotas, cuentas con personas, categorías, presupuestos, simulaciones, notificaciones y aceptaciones legales.</li>
          <li>Se conservan, sin datos que te identifiquen, los registros de pagos realizados, por obligaciones contables y tributarias.</li>
        </ul>
      </section>
    </LegalShell>
  )
}
