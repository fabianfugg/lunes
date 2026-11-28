# Lunes · Tu vendedor de super intelligence

Proyecto del hackathon **SI FOR PYMES** para ayudar a una tienda a convertir clientes anteriores en nuevos pedidos. El dueño carga su catálogo y clientes, genera una oferta semanal y conversa con Lunes para registrar pedidos en un dashboard en vivo.

**Aplicación:** https://screenshot-snapshot-studio-697.lovable.app

## Estado real

- Implementados: acceso por cuenta, datos separados por negocio, catálogo, clientes, generación de oferta, conversación en navegador y pedidos en dashboard.
- Recorrido actual: oferta pública compartida manualmente por enlace/QR, conversación por voz o texto y pedido registrado.
- Telefonía saliente: código previo conservado, oculto en la interfaz y fuera del alcance actual.
- Aprobar y lanzar solo aprueba la oferta; no envía SMS ni inicia campañas masivas.
- Verificado en despliegue: enlace y QR, conversación de visitante, pedido ficticio de $149, recibo y dashboard.
- Pendiente: comprobación completa del pago en modo prueba. Telefonía y SMS quedan fuera del recorrido sin presupuesto.

## Arquitectura

React y TanStack Start, Supabase con RLS y Realtime, generación mediante gateway de Lovable y agente ElevenLabs. Las operaciones del negocio requieren sesión y propiedad. Los webhooks del agente validan una clave del servidor y la relación cliente/drop/negocio.

## Configuración

Guardar valores únicamente en Secrets de Lovable. Nunca subir credenciales al repo.

| Variable | Uso |
| --- | --- |
| AGENT_TOOLS_SECRET | Autenticar webhooks del agente |
| ELEVENLABS_API_KEY | Solicitar llamada desde el servidor |
| ELEVENLABS_PHONE_NUMBER_ID | Identificador del número Twilio importado en ElevenLabs |
| ELEVENLABS_AGENT_ID | Agente vendedor; existe un agente predeterminado |
| STRIPE_SECRET_KEY | Pago en modo prueba, opcional |
| PAYMENT_SUCCESS_URL | Regreso después del pago |

El número debe estar conectado al agente en ElevenLabs → Canales → Telefonía. Un identificador escrito en Secrets no sustituye esa conexión. La llamada se solicita a un solo cliente elegido del negocio y requiere confirmar su autorización. Un resultado ambiguo no se reintenta automáticamente.

## Verificación

`npm test`, `npx tsc --noEmit`, `npm run build` y `npm run lint`.

La auditoría inicial encontró deuda de lint: 393 errores y 6 advertencias, mayormente formato de archivos generados. No se considera una auditoría integral de seguridad. El `.env` versionado contiene configuración pública de Supabase, no credenciales privadas del servidor.

## Planeación

La planeación original está en https://github.com/fabianfugg/SIFORPYMESABFF/blob/main/docs/PLAN.md. El estado de implementación se mantiene en `roadmap.md`. Para la entrega: demo desplegada, recorrido reproducible y video de respaldo.

## Oferta pública sin telefonía

El dueño puede crear un enlace y QR desde una oferta aprobada. Comparte el enlace manualmente por WhatsApp; no se mandan mensajes automáticamente. Los visitantes ven solamente nombre del negocio, oferta y precio, sin cuenta ni acceso al dashboard. Pueden conversar por voz o texto y ver la confirmación de su propio pedido.

Los enlaces se firman en el servidor usando una derivación de `AGENT_TOOLS_SECRET`, vencen en siete días y se desactivan cerrando la oferta. Las sesiones de visitante duran 30 minutos y crean clientes nuevos sin historial previo. Hay hasta 30 sesiones de prueba por oferta, reservadas con claves únicas en la base de datos. La voz consume el saldo disponible de ElevenLabs; el enlace y QR no eliminan ese límite. No hay llamadas telefónicas ni integración de Twilio en este recorrido.

El QR se genera dentro de la app. Los recibos requieren su propio token de sesión, no el enlace de la oferta. Para detener conversaciones y enlaces, usar “Cerrar oferta y desactivar enlaces”; generar una oferta nueva para volver a compartir.

Para instalar una copia reproducible del código actual con npm, usar `npm ci` (package-lock.json).
