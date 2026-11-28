# Lunes
- [x] Crear las cuatro páginas y el diseño.
- [x] Guardar negocio, productos y clientes; importar CSV y subir menú.
- [x] Mostrar drop de demo con acciones vacías.
- [x] Mostrar indicadores y feed con actualizaciones en vivo.
- [x] Verificar recorridos, pruebas y guardar cambios.
- [x] Cada cuenta recibe su propio negocio con copia de demo; La Espiga sin dueño.
- [x] Acciones del servidor comprueban sesión y propiedad.
- [x] El agente solo opera con una sesión de demo válida de ese negocio.
- [x] Diagnosticar logs de registro y login y comprobar el trigger sin crear cuentas.
- [x] Mostrar errores de acceso específicos sin debilitar controles.
- [x] Verificar pruebas y compilación sin publicar.
- [x] Diagnosticar con evidencia el pedido de voz que no llega al dashboard: faltaban herramientas adjuntas.
- [x] Verificar las herramientas adjuntas en v5 con POST reales protegidos en la URL publicada.
- [x] Confirmar webhooks, variables de llamada y sincronización sin debilitar RLS; no requieren cambios.
- [x] Probar de extremo a extremo con una sesión y pedidos ficticios identificados.
- [x] Confirmar también con la prueba real del usuario: Prueba técnica, combo de $149 y llamada vendida.
- [x] Ejecutar pruebas y revisar compilación; el usuario controla la publicación.
- [x] Añadir llamada saliente individual desde Drop con consentimiento y teléfono E.164.
- [x] Proteger configuración, propiedad y reserva atómica; registrar resultado sin simular ventas.
- [x] Mostrar estados, errores y conversation_id en Dashboard sin afectar voz de navegador.
- [x] Cubrir aislamiento, validaciones, duplicados y proveedor simulado con pruebas.
- [x] Actualizar README, roadmap y AGENTS; verificar build y tests sin publicar.
- [ ] Mantener llamadas salientes bloqueadas hasta asociar un número telefónico al agente en ElevenLabs.
- [x] Documentar deuda de lint (393 errores y 6 warnings; 392 de formato y un any) sin reformateo masivo de generados.

- [ ] Probar una llamada telefónica real tras conectar número y Secrets.
- [ ] Reducir deuda de lint y revisar acceso a URLs del importador de menú.

## Recorrido sin telefonía
- [x] Enlace público firmado de oferta aprobada, QR local y compartir manualmente por WhatsApp.
- [x] Página de cliente sin login, sin datos privados ni acceso al dashboard.
- [x] Sesión nueva por visitante, recibo privado, vencimiento y cierre de oferta.
- [x] Ocultar telefonía saliente del recorrido y mantener conversación web.
- [x] Validar enlace público desplegado: QR, sesión nueva, pedido ficticio de $149, recibo privado y fila Voz web en dashboard.
- [ ] Revisar saldo de voz de ElevenLabs antes de la demo y grabar respaldo.

- Verificación del 28 de noviembre: 30 pruebas, TypeScript, build y lint de los archivos revisados pasan. Agente actualizado para clientes nuevos y confirmación en página pública.
