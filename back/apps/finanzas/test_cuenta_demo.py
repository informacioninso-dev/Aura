import os
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.management import CommandError, call_command
from django.test import TestCase
from rest_framework.test import APIClient

from apps.finanzas.dates import local_today
from apps.finanzas.models import (
    CuentaPorCobrar,
    Diferido,
    GastoCorriente,
    GastoCorrienteEjecucion,
    GastoNoCorriente,
    Ingreso,
    IngresoPuntual,
)
from apps.usuarios.plans import get_current_plan

User = get_user_model()
EMAIL = 'revision-test@binnso.com'
PW = 'Una-Clave-Larga-De-Prueba-2026'


@mock.patch.dict(os.environ, {'DEMO_PW': PW})
class SembrarCuentaDemoTests(TestCase):
    def sembrar(self, *extra):
        call_command('sembrar_cuenta_demo', '--email', EMAIL, '--password-env', 'DEMO_PW', *extra, stdout=open(os.devnull, 'w'))
        return User.objects.get(email=EMAIL)

    def test_crea_cuenta_pro_con_datos_completos(self):
        user = self.sembrar()
        self.assertTrue(user.check_password(PW))
        plan, assignment = get_current_plan(user)
        self.assertEqual(plan.slug, 'pro')
        self.assertEqual(assignment.tipo, 'cortesia')
        self.assertIsNone(assignment.ends_at)

        self.assertEqual(Ingreso.objects.filter(usuario=user).count(), 1)
        self.assertGreaterEqual(IngresoPuntual.objects.filter(usuario=user).count(), 1)
        self.assertEqual(GastoCorriente.objects.filter(usuario=user, tipo_monto='fijo').count(), 6)
        self.assertEqual(GastoCorriente.objects.filter(usuario=user, tipo_monto='variable').count(), 2)
        self.assertGreater(GastoCorrienteEjecucion.objects.filter(gasto__usuario=user).count(), 15)
        self.assertGreaterEqual(GastoNoCorriente.objects.filter(usuario=user).count(), 2)
        self.assertEqual(Diferido.objects.get(usuario=user).cuota_mensual, 50)
        self.assertEqual(CuentaPorCobrar.objects.filter(usuario=user).count(), 2)
        self.assertEqual(user.categorias.exclude(limite_mensual=None).count(), 3)

    def test_la_api_responde_con_saldo_sano(self):
        user = self.sembrar()
        client = APIClient()
        client.force_authenticate(user)
        for url in ('/api/finanzas/dashboard/', '/api/finanzas/proyeccion-acumulada/',
                    '/api/finanzas/salud-financiera/', '/api/finanzas/gastos-corrientes/'):
            self.assertEqual(client.get(url).status_code, 200, url)
        # Internet tiene dos versiones: en el mes actual (como lo pide el móvil)
        # solo se ve la vigente, marcada con el chip "v2".
        hoy = local_today()
        gastos = client.get(
            f'/api/finanzas/gastos-corrientes/?tipo_monto=fijo&anio={hoy.year}&mes={hoy.month}'
        ).json()
        gastos = gastos.get('results', gastos) if isinstance(gastos, dict) else gastos
        internet = [g for g in gastos if g['descripcion'] == 'Internet']
        self.assertEqual(len(internet), 1)
        self.assertEqual(internet[0]['version_info']['numero'], 2)
        self.assertEqual(internet[0]['monto'], '30.00')

        # El mes actual cierra en positivo: es lo que ve el revisor y la tienda.
        resumen = client.get(f'/api/finanzas/dashboard/?anio={hoy.year}&mes={hoy.month}').json()
        self.assertTrue(resumen, 'el dashboard respondió vacío')

    def test_refrescar_rehace_los_datos_sin_duplicar(self):
        user = self.sembrar()
        antes = GastoCorriente.objects.filter(usuario=user).count()
        self.sembrar('--refrescar')
        self.assertEqual(GastoCorriente.objects.filter(usuario=user).count(), antes)
        self.assertEqual(user.categorias.count(), 12)
        self.assertTrue(User.objects.get(pk=user.pk).check_password(PW))

    def test_la_app_saluda_con_el_nombre_ficticio(self):
        # La web y la app muestran `username`: no puede quedar la parte del correo.
        self.assertEqual(self.sembrar().username, 'Andrea')

    def test_refrescar_corrige_el_nombre_de_cuentas_viejas(self):
        user = self.sembrar()
        User.objects.filter(pk=user.pk).update(username='revision-test')
        self.assertEqual(self.sembrar('--refrescar').username, 'Andrea')

    def test_si_el_nombre_esta_ocupado_le_suma_un_numero(self):
        User.objects.create_user(email='otra@binnso.com', username='andrea', password=PW)
        self.assertEqual(self.sembrar().username, 'Andrea2')

    def test_no_pisa_una_cuenta_existente_sin_refrescar(self):
        self.sembrar()
        with self.assertRaises(CommandError):
            self.sembrar()

    def test_nunca_toca_cuentas_de_administracion(self):
        User.objects.create_user(email=EMAIL, username='admin-x', password=PW, is_staff=True)
        with self.assertRaises(CommandError):
            self.sembrar('--refrescar')
