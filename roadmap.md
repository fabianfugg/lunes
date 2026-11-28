# Lunes · Estado de la entrega

## Recorrido actual sin telefonía

- [x] App funcional desplegada con inicio de sesión y datos separados por dueño.
- [x] Catálogo, clientes y oferta semanal revisada por el negocio.
- [x] Aprobación de oferta sin envíos automáticos.
- [x] Enlace público firmado, QR generado dentro de la app y compartir manualmente por WhatsApp.
- [x] Página pública sin cuenta, con sesión nueva por visitante y sin acceso a datos de otros clientes.
- [x] Conversación web por voz o texto que crea pedido y recibo del visitante.
- [x] Pedido visible en dashboard con canal Voz web y estado pendiente.
- [x] Vencimiento de enlaces a siete días, sesión a 30 minutos, máximo de 30 sesiones de prueba por oferta y cierre de oferta para revocar acceso.
- [x] Prueba desplegada del 28 de noviembre: pedido ficticio de $149 desde enlace público, recibo y dashboard.
- [x] Saludo del agente adaptado a clientes nuevos; no dirigir al cliente al dashboard privado.
- [x] Etiquetas de interfaz acordes al recorrido web y diferenciación de pedidos frente a cobros.

## Repo y validación

- [x] Código, dependencias npm y documentación guardados en GitHub.
- [x] 30 pruebas automatizadas, TypeScript y compilación correctos.
- [x] Lint sin errores; quedan seis advertencias de Fast Refresh en componentes compartidos.
- [x] Respetar archivos generados por Lovable: mantener chequeos semánticos y excluir solo su formato de Prettier.
- [x] Workflow de GitHub Actions para tipos, lint, pruebas y build, sin secretos de producción.
- [x] Pitch de tres minutos, contenido para cinco diapositivas y respuestas a jueces en docs/PITCH.md.
- [x] Guía de demo y grabación de respaldo en docs/DEMO.md.

## Antes de presentar

- [ ] Revisar saldo disponible de ElevenLabs y evitar pruebas repetidas innecesarias.
- [ ] Ensayar el recorrido desde celular y computadora, con nombre ficticio.
- [ ] Grabar y revisar el video de respaldo con voz y pedido legibles.
- [ ] Ensayar el pitch tres veces y confirmar el tiempo.
- [ ] Revisar el resultado del workflow en GitHub tras el push.

## Fuera del alcance actual

Telefonía saliente y SMS: no se utilizarán en esta demo sin presupuesto. El código previo de llamada individual permanece oculto y no se ejecuta automáticamente.

## Después de la demo

- [ ] Validar con una PyME real y catálogo autorizado; medir conversión, tiempo del dueño y recompra sin inventar resultados.
- [ ] Acordar contacto y entrega: la página pública todavía no solicita teléfono al visitante.
- [ ] Completar y probar el pago en modo prueba antes de ofrecer cobro integrado.
- [ ] Revisar el importador de URLs de menú antes de ampliarlo a uso real.

## Diferenciador: protege tu ganancia

- [x] Simulador privado junto a la oferta, con costos capturados por el dueño.
- [x] Contribución por pedido, margen sobre precio y pedidos para una meta después de gastos extra.
- [x] Precio mínimo y comparación con descuentos del 10% y 20%, sin cambiar la oferta publicada.
- [x] Cálculos en centavos con validación y pruebas de límites, pérdidas y redondeos.
- [x] Ejemplo ficticio explícito; sin guardar costos en el servidor ni compartirlos con visitantes.
