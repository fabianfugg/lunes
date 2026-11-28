# Lunes · Tu vendedor de super intelligence

Proyecto del hackathon **SI FOR PYMES** para ayudar a una tienda a convertir clientes anteriores en nuevos pedidos. El dueño carga su catálogo y clientes, genera una oferta semanal y conversa con Lunes para registrar pedidos en un dashboard en vivo.

**Aplicación:** https://screenshot-snapshot-studio-697.lovable.app

## Estado real

- Implementados: acceso por cuenta, datos separados por negocio, catálogo, clientes, generación de oferta, conversación en navegador y pedidos en dashboard.
- Llamada individual: código integrado con selección de cliente, autorización explícita, validación de teléfono y reserva contra duplicados. Requiere configurar telefonía antes de una prueba real.
- Aprobar y lanzar solo aprueba la oferta; no envía SMS ni inicia campañas masivas.
- Pendientes: número Twilio asociado al agente, prueba telefónica real, SMS y comprobación completa del pago en modo prueba.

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
