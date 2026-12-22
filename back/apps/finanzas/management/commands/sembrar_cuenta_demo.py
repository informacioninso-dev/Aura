"""
Crea (o refresca) una cuenta de prueba con datos ficticios pero creíbles: la que
usan los revisores de Google Play / App Store y la que sale en las capturas.

    python manage.py sembrar_cuenta_demo --email revision@binnso.com
    python manage.py sembrar_cuenta_demo --email revision@binnso.com --refrescar

- La contraseña se pide por teclado (no queda en el historial ni en el repo).
  Para correrlo sin teclado: --password-env NOMBRE_VARIABLE.
- Todo se registra con los serializers de la API: mismas validaciones y mismos
  cálculos (cuotas, saldos, avisos) que si lo registrara una persona.
- Las fechas son relativas a hoy (historial de 3 meses + el mes actual), así que
  --refrescar deja la cuenta al día antes de cada revisión de la tienda.
- Le da Pro de cortesía sin fecha de fin, para que se vean todas las funciones.
"""
import calendar
import getpass
import os
from datetime import date
from decimal import Decimal
from types import SimpleNamespace

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import models, transaction

from apps.finanzas.dates import local_today
from apps.finanzas.models import CATEGORIAS_DEFAULT, Categoria
from apps.finanzas.serializers import (
    CuentaPorCobrarSerializer,
    DeferidoSerializer,
    GastoCorrienteEjecucionSerializer,
    GastoCorrienteSerializer,
    GastoNoCorrienteSerializer,
    IngresoPuntualSerializer,
    IngresoSerializer,
)
from apps.finanzas.utils import (
    _primera_fecha_con_movimientos,
    invalidate_finanzas_cache,
    recalcular_saldo_mes_para,
)
from apps.usuarios.models import LegalAcceptance, Plan, UserPlanAssignment
from apps.usuarios.plans import assign_plan_to_user

User = get_user_model()

MESES_HISTORIAL = 3


def sumar_meses(d, n):
    total = d.year * 12 + (d.month - 1) + n
    return date(total // 12, total % 12 + 1, 1)


def fin_de_mes(d):
    return date(d.year, d.month, calendar.monthrange(d.year, d.month)[1])


class Command(BaseCommand):
    help = 'Crea o refresca la cuenta de prueba (revisión de tiendas y capturas) con datos ficticios.'

    def add_arguments(self, parser):
        parser.add_argument('--email', required=True)
        parser.add_argument('--nombre', default='Andrea', help='Nombre que muestra la app (ficticio).')
        parser.add_argument(
            '--refrescar', action='store_true',
            help='Si la cuenta ya existe, borra SUS datos financieros y los vuelve a sembrar.',
        )
        parser.add_argument(
            '--password-env',
            help='Lee la contraseña de esta variable de entorno en vez de pedirla.',
        )

    # ── entrada ──────────────────────────────────────────────────────────────

    def handle(self, *args, **opts):
        email = opts['email'].strip().lower()
        user = User.objects.filter(email__iexact=email).first()

        if user and (user.is_staff or user.is_superuser):
            raise CommandError('Esa cuenta es de administración: no se toca.')
        if user and not opts['refrescar']:
            raise CommandError(
                'La cuenta ya existe. Usa --refrescar para borrar sus datos y sembrarlos de nuevo.'
            )

        plan_pro = Plan.objects.filter(slug='pro', is_active=True).first()
        if not plan_pro:
            raise CommandError('No hay un plan activo con slug "pro".')

        password = None
        if not user:
            password = self._pedir_password(opts, email)

        with transaction.atomic():
            if user:
                self._borrar_datos(user)
                self.stdout.write(f'Datos anteriores de {email} borrados.')
                self._poner_nombre(user, opts['nombre'])
            else:
                user = self._crear_usuario(email, opts['nombre'], password)
                self.stdout.write(f'Cuenta {email} creada.')

            assign_plan_to_user(
                user=user, plan=plan_pro, tipo=UserPlanAssignment.TIPO_CORTESIA,
                notes='Cuenta de prueba (revisión de tiendas y capturas)', ends_at=None,
            )
            self.request = SimpleNamespace(user=user, META={})
            self._sembrar(user)

        primera = _primera_fecha_con_movimientos(user)
        if primera:
            recalcular_saldo_mes_para(user, primera)
        invalidate_finanzas_cache(user)
        self.stdout.write(self.style.SUCCESS(f'Listo: {email} con Pro de cortesía y datos de prueba.'))

    def _pedir_password(self, opts, email):
        if opts.get('password_env'):
            password = os.environ.get(opts['password_env'], '')
            if not password:
                raise CommandError(f'La variable {opts["password_env"]} está vacía.')
        else:
            password = getpass.getpass('Contraseña para la cuenta: ')
            if password != getpass.getpass('Repítela: '):
                raise CommandError('Las contraseñas no coinciden.')
        try:
            validate_password(password, user=User(email=email))
        except ValidationError as exc:
            raise CommandError(' '.join(exc.messages))
        return password

    def _crear_usuario(self, email, nombre, password):
        user = User.objects.create_user(
            email=email, username=self._nombre_libre(nombre), password=password, first_name=nombre,
        )
        LegalAcceptance.objects.bulk_create([
            LegalAcceptance(user=user, document_type=doc, version=version, source='cuenta_demo')
            for doc, version in (
                (LegalAcceptance.DOCUMENT_PRIVACY_NOTICE, self._version('AURA_PRIVACY_NOTICE_VERSION')),
                (LegalAcceptance.DOCUMENT_TERMS_FINANCIAL, self._version('AURA_TERMS_VERSION')),
            )
        ])
        return user

    # La web y la app saludan con `username` ("Buenos días, Andrea"), no con
    # first_name: es el "Nombre de usuario" del registro. Es único, así que si
    # alguien real ya se llama así se le agrega un número.
    @staticmethod
    def _nombre_libre(nombre, excluir_pk=None):
        candidato, n = nombre, 2
        while User.objects.filter(username__iexact=candidato).exclude(pk=excluir_pk).exists():
            candidato, n = f'{nombre}{n}', n + 1
        return candidato

    def _poner_nombre(self, user, nombre):
        user.first_name = nombre
        user.username = self._nombre_libre(nombre, excluir_pk=user.pk)
        user.save(update_fields=['first_name', 'username'])

    @staticmethod
    def _version(setting):
        from django.conf import settings
        return getattr(settings, setting)

    def _borrar_datos(self, user):
        # Mismo criterio que "eliminar cuenta": todo lo financiero cuelga del usuario.
        for relation in User._meta.related_objects:
            model = relation.related_model
            if model._meta.app_label in ('finanzas', 'simulador') and relation.on_delete is models.CASCADE:
                model.objects.filter(**{relation.field.name: user}).delete()
        Categoria.objects.bulk_create([
            Categoria(usuario=user, nombre=c['nombre'], icono=c['icono']) for c in CATEGORIAS_DEFAULT
        ])

    # ── helpers de registro (pasan por la API) ───────────────────────────────

    def _guardar(self, serializer_cls, data, **extra):
        serializer = serializer_cls(data=data, context={'request': self.request})
        if not serializer.is_valid():
            raise CommandError(f'{serializer_cls.__name__} rechazó {data}: {serializer.errors}')
        return serializer.save(**extra)

    def _gasto_fijo(self, descripcion, categoria, monto, inicio, fin=None, frecuencia='mensual'):
        data = {
            'descripcion': descripcion, 'categoria': categoria, 'monto': str(monto),
            'frecuencia': frecuencia, 'fecha_inicio': inicio.isoformat(), 'activo': True,
            'tipo_monto': 'fijo',
        }
        if fin:
            data['fecha_fin'] = fin.isoformat()
        return self._guardar(GastoCorrienteSerializer, data, usuario=self.request.user)

    def _variable(self, descripcion, categoria, estimado, inicio):
        return self._guardar(GastoCorrienteSerializer, {
            'descripcion': descripcion, 'categoria': categoria, 'monto': str(estimado),
            'frecuencia': 'mensual', 'fecha_inicio': inicio.isoformat(), 'activo': True,
            'tipo_monto': 'variable',
        }, usuario=self.request.user)

    def _consumo(self, gasto, fecha, monto, descripcion):
        self._guardar(GastoCorrienteEjecucionSerializer, {
            'fecha': fecha.isoformat(), 'monto_real': str(monto), 'descripcion': descripcion,
        }, gasto=gasto)

    def _puntual(self, descripcion, categoria, monto, fecha):
        self._guardar(GastoNoCorrienteSerializer, {
            'descripcion': descripcion, 'categoria': categoria, 'monto': str(monto),
            'fecha': fecha.isoformat(),
        }, usuario=self.request.user)

    # ── los datos ────────────────────────────────────────────────────────────

    def _sembrar(self, user):
        hoy = local_today()
        mes_actual = hoy.replace(day=1)
        inicio = sumar_meses(mes_actual, -MESES_HISTORIAL)
        meses = [sumar_meses(inicio, i) for i in range(MESES_HISTORIAL + 1)]

        def dia(mes, d):
            """Fecha del mes con ese día, o None si todavía no llega."""
            f = mes.replace(day=min(d, calendar.monthrange(mes.year, mes.month)[1]))
            return f if f <= hoy else None

        # Ingresos
        self._guardar(IngresoPuntualSerializer, {
            'descripcion': 'Ahorros iniciales', 'monto': '1500.00', 'fecha': inicio.isoformat(),
        }, usuario=user)
        self._guardar(IngresoSerializer, {
            'descripcion': 'Sueldo', 'monto': '1200.00', 'frecuencia': 'mensual',
            'fecha_inicio': inicio.isoformat(), 'activo': True,
        }, usuario=user)
        venta = dia(meses[-2], 14)
        if venta:
            self._guardar(IngresoPuntualSerializer, {
                'descripcion': 'Venta de la bicicleta vieja', 'monto': '180.00', 'fecha': venta.isoformat(),
            }, usuario=user)

        # Gastos fijos. Internet tiene dos versiones (subió de precio): muestra el chip "v2".
        self._gasto_fijo('Arriendo', 'vivienda', '350.00', inicio)
        cambio_internet = meses[-2]
        self._gasto_fijo('Internet', 'servicios', '25.00', inicio, fin=fin_de_mes(sumar_meses(cambio_internet, -1)))
        self._gasto_fijo('Internet', 'servicios', '30.00', cambio_internet)
        self._gasto_fijo('Plan celular', 'servicios', '15.00', inicio)
        self._gasto_fijo('Gimnasio', 'salud', '25.00', inicio)
        self._gasto_fijo('Streaming', 'entretenimiento', '10.00', inicio)

        # Gastos variables con consumos reales distintos cada mes.
        supermercado = self._variable('Supermercado', 'alimentacion', '220.00', inicio)
        transporte = self._variable('Transporte', 'transporte', '60.00', inicio)
        compras = [  # (día, monto, detalle) — rotan para que cada mes sea distinto
            [(3, '62.40', 'Compra grande'), (11, '48.15', 'Frutas y verduras'), (19, '55.90', 'Compra grande'), (27, '31.20', 'Panadería')],
            [(4, '70.10', 'Compra grande'), (12, '39.80', 'Frutas y verduras'), (20, '58.35', 'Compra grande'), (26, '22.75', 'Panadería')],
            [(2, '66.00', 'Compra grande'), (10, '44.60', 'Frutas y verduras'), (18, '61.25', 'Compra grande'), (28, '27.40', 'Panadería')],
        ]
        viajes = [
            [(5, '18.50', 'Bus y taxi'), (15, '22.00', 'Gasolina'), (24, '16.75', 'Taxi')],
            [(6, '20.25', 'Bus y taxi'), (16, '25.00', 'Gasolina'), (25, '12.40', 'Taxi')],
            [(4, '17.80', 'Bus y taxi'), (14, '24.00', 'Gasolina'), (23, '19.30', 'Taxi')],
        ]
        for i, mes in enumerate(meses):
            for d, monto, detalle in compras[i % len(compras)]:
                fecha = dia(mes, d)
                if fecha:
                    self._consumo(supermercado, fecha, Decimal(monto), detalle)
            for d, monto, detalle in viajes[i % len(viajes)]:
                fecha = dia(mes, d)
                if fecha:
                    self._consumo(transporte, fecha, Decimal(monto), detalle)

        # Gastos puntuales
        self._puntual('Regalo de cumpleaños', 'otro', '40.00', dia(meses[1], 9) or meses[1])
        self._puntual('Mantenimiento del carro', 'transporte', '120.00', dia(meses[-2], 21) or meses[-2])
        cena = dia(mes_actual, 7)
        if cena:
            self._puntual('Cena de aniversario', 'entretenimiento', '38.00', cena)

        # Gasto a cuotas: 12 cuotas que empezaron con el historial.
        self._guardar(DeferidoSerializer, {
            'descripcion': 'Celular nuevo', 'categoria': 'tecnologia', 'monto_total': '600.00',
            'num_cuotas': 12, 'fecha_inicio': inicio.isoformat(),
            'fecha_fin': fin_de_mes(sumar_meses(inicio, 11)).isoformat(), 'activo': True,
        }, usuario=user)

        # Cuentas con personas
        self._guardar(CuentaPorCobrarSerializer, {
            'direccion': 'me_deben', 'persona': 'Andrés', 'concepto': 'Entradas del concierto',
            'monto_total': '25.00', 'fecha_prestamo': (dia(meses[-2], 18) or meses[-2]).isoformat(),
        }, usuario=user)
        self._guardar(CuentaPorCobrarSerializer, {
            'direccion': 'debo', 'persona': 'Sofi', 'concepto': 'Almuerzo compartido',
            'monto_total': '15.00', 'fecha_prestamo': (dia(mes_actual, 5) or mes_actual).isoformat(),
        }, usuario=user)

        # Presupuesto: transporte queda cerca del límite (se ve el aviso).
        limites = {'alimentacion': '260.00', 'transporte': '85.00', 'entretenimiento': '60.00'}
        for nombre, limite in limites.items():
            Categoria.objects.filter(usuario=user, nombre=nombre).update(limite_mensual=Decimal(limite))
