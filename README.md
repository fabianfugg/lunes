# Lunes · Tu vendedor de super intelligence

Aplicación del hackathon **SI FOR PYMES**. El dueño revisa una oferta, comparte un enlace o QR y el cliente conversa por voz o texto para registrar su pedido. El negocio lo ve en un dashboard privado.

**Aplicación:** https://screenshot-snapshot-studio-697.lovable.app

## Qué funciona

- Cuenta por dueño y datos separados por negocio.
- Catálogo, clientes, generación y aprobación de oferta.
- Enlace público de oferta y QR generado dentro de la app.
- Compartir manualmente por WhatsApp; no se mandan mensajes automáticamente.
- Cliente sin cuenta, conversación web, pedido y recibo propio.
- Dashboard del negocio con el pedido pendiente y canal Voz web.

El 28 de noviembre se comprobó el recorrido publicado con un pedido ficticio de $149. Es una prueba de funcionalidad, no una venta real ni un cobro confirmado. La panadería y sus productos son datos de demostración. La recompra todavía debe medirse con una PyME real.

## Cómo mostrarlo

1. Entrar como dueño y revisar la oferta de demostración.
2. Pulsar **Aprobar oferta** y **Crear enlace y QR**.
3. Abrir el enlace en otro dispositivo, escribir un nombre ficticio e iniciar voz o texto.
4. Confirmar producto, cantidad, entrega y total.
5. Mostrar el recibo del cliente y el nuevo pedido en el dashboard del negocio.

La voz usa el saldo disponible de ElevenLabs. El recorrido no necesita un número telefónico, Twilio ni envíos automáticos. El código previo de telefonía se conserva oculto y está fuera del alcance actual. El pago y la entrega se coordinan con el negocio; el cobro integrado todavía no se presenta como terminado.

## Privacidad y límites

Los enlaces de oferta se firman en el servidor y vencen en siete días. Cualquier persona con el enlace puede ver la oferta aprobada, pero no el dashboard, el listado de clientes ni pedidos ajenos. Cada visitante recibe un cliente nuevo sin historial previo y una sesión de 30 minutos. Hay hasta 30 sesiones de prueba por oferta, reservadas mediante claves únicas en la base de datos.

El recibo requiere su propio token de sesión. **Cerrar oferta y desactivar enlaces** revoca el acceso a esa oferta; generar una oferta nueva para volver a compartir. El QR no usa un servicio externo.

## Arquitectura y configuración

React y TanStack Start, Supabase con RLS y Realtime, generación mediante gateway de Lovable y agente ElevenLabs. Las operaciones privadas requieren sesión y propiedad. Los webhooks del agente comprueban la clave del servidor y la relación cliente/oferta/negocio.

Guardar secretos únicamente en la configuración del servidor de Lovable. Nunca en código del navegador ni en el repo.

| Variable                   | Alcance                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| AGENT_TOOLS_SECRET         | Webhooks del agente y firma separada de enlaces públicos; requerida en el servidor             |
| STRIPE_SECRET_KEY          | Integración de pago opcional, todavía por validar en modo prueba                               |
| PAYMENT_SUCCESS_URL        | Regreso después del pago, si se habilita                                                       |
| ELEVENLABS_API_KEY         | Solo código previo de telefonía; no requerida por el widget web                                |
| ELEVENLABS_PHONE_NUMBER_ID | Solo código previo de telefonía, fuera del alcance actual                                      |
| ELEVENLABS_AGENT_ID        | Agente para telefonía opcional; el widget usa el agente configurado en src/lib/lunes-config.ts |

El `.env` versionado contiene configuración pública de Supabase. Las claves privadas del servidor se administran fuera del repo. Estos controles no sustituyen una auditoría integral de seguridad.

## Verificación del código

Instalar con `npm ci`. Ejecutar:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Estado comprobado: 30 pruebas pasan, tipos y build correctos, lint con cero errores y seis advertencias de Fast Refresh. Los archivos generados por Lovable conservan los chequeos semánticos; solo se excluyen del formato de Prettier para evitar modificarlos manualmente. GitHub Actions ejecuta las mismas verificaciones en pushes a main y pull requests.

## Entrega y planeación

- [Pitch de tres minutos y contenido de cinco diapositivas](docs/PITCH.md)
- [Recorrido de demo y grabación de respaldo](docs/DEMO.md)
- [Estado actual y pendientes](roadmap.md)
- [Planeación original](https://github.com/fabianfugg/SIFORPYMESABFF/blob/main/docs/PLAN.md)

La planeación original incluía telefonía y SMS. El roadmap de este repo refleja la decisión actual de usar conversación web sin presupuesto de telefonía.

## Diferenciador: Lunes protege tu ganancia

En la página privada de la oferta, el dueño puede simular precio, costo por combo, gastos extra de campaña, meta de contribución y margen mínimo. Lunes calcula cuánto queda por pedido, el margen sobre el precio, el piso de precio para ese margen y los pedidos necesarios para alcanzar la meta. Permite comparar el precio publicado con descuentos del 10% y 20%.

Los costos no se inventan. El botón de ejemplo identifica sus cifras como ficticias. La simulación se mantiene solo mientras esa página está abierta, no se envía al agente ni a la página pública y no modifica el precio del QR o de los pedidos. Los resultados son estimaciones antes de impuestos y costos omitidos, no promesas de ventas ni utilidad neta. No requiere créditos adicionales para hacer los cálculos.
