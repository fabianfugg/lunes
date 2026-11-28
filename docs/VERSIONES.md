# Manejo de versiones

La versión previa estable está en `58e6a96` (demo web, pitch y validaciones). El diferenciador se desarrolla en `feat/protege-ganancia` con commits por etapa antes de integrarlo a main mediante merge, sin reescribir historia.

## Validación antes de integrar

`npm run typecheck`, `npm run lint`, `npm test`, `npm run build` y GitHub Actions. El lint conserva seis advertencias previas de Fast Refresh; no tiene errores. El simulador no requiere migraciones ni nuevas claves y no cambia los precios publicados.

## Recuperación

Si aparece una regresión después de integrar, revertir el commit de merge con `git revert -m 1 <hash-del-merge>`, revisar el diff, subir el nuevo commit y republicar en Lovable. Esto conserva los cambios posteriores y el historial sincronizado. No usar force push ni reset sobre main publicada. El hash exacto del merge se consulta con `git log --merges`.

Los cambios del repo sincronizan al editor; el sitio público solo cambia al publicar desde Lovable. No confundir un push exitoso con un despliegue completado.
