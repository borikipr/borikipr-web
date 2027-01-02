# Mantenimiento local de Borikí

Desde la raíz del repositorio, con Node de .nvmrc y Git en el PATH, ejecutar
`npm run clean:check` al cerrar una fase de pruebas o si aumenta el uso de disco.
Es una consulta sin borrados. Revisar las rutas y el total de bytes lógicos.
El tamaño asignado en disco puede diferir por compresión o tamaño de bloque.

Antes de usar `npm run clean:safe`, detener dev, build, TypeScript y Playwright,
cerrar depuradores y confirmar que nadie más escribe en el árbol. No ejecutarlo
en servidores, CI, despliegues, carpetas compartidas ni árboles no confiables.
La detección local de procesos y bloqueos es conservadora y no sustituye el
acceso exclusivo. No se admite una ruta ni un patrón como argumento.

- REGENERABLE identifica el índice incremental de TypeScript de la raíz o el de
  .next/cache y bases de caché Turbopack reconocidas de Next 16.3.0 dentro de
  .next/cache o .next/dev/cache. Solo se retiran archivos ignorados por Git.
  Se conserva LOG. El primer arranque o chequeo posterior puede tardar más.
- KEEP indica actividad o bloqueo. Si hay otro proyecto activo, esperar.
  Un error de permisos, un enlace o un cambio de inventario interrumpe la operación.
  No borrar bloqueos para forzarla. Revisar el manifiesto y repetir la consulta.
- REVIEW requiere inspección. Se conservan las salidas alternativas completas,
  material histórico y cualquier formato desconocido. No se borran código,
  configuraciones, archivos de entorno, dependencias, bases, documentos,
  migraciones, activos, pruebas, capturas, la compilación ejecutable ni Git.

El modo seguro imprime la ruta de un manifiesto JSONL privado del directorio
temporal del sistema al iniciar una retirada. La primera línea describe el plan.
Las siguientes confirman cada archivo retirado. Si hay un error, comprobar los
archivos restantes antes de regenerar con `npm run type-check`, `npm run dev`
o `npm run build`. No hay un borrado programado. Para probar la herramienta en
directorios desechables usar `npm run test:clean` con los demás procesos detenidos.

## Ciclo de las salidas

Reutilizar .next con `npm run dev` y `npm run build`. El servidor de desarrollo
usa .next/dev. Reservar NEXT_DIST_DIR para aislamiento real. No usar fechas ni
identificadores distintos en cada ejecución. El entorno de firmas usa
.next-signing-isolated-<puerto>. Reutilizar el mismo puerto al terminar la sesión
previa. No compartir una salida entre dos procesos simultáneos. Hacer los ensayos
que requieran salidas nuevas en una copia desechable sin secretos de producción.

Al terminar una campaña, comprobar si siguen activos los procesos y quién es
responsable de cada salida. Archivar fuera del proyecto las trazas necesarias
antes de repetir Playwright, que puede vaciar su directorio de resultados.
Conservar fallos hasta su resolución. Revisar semanalmente las salidas
alternativas, test-results, tmp y grabaciones. Nunca asumir que tmp es desechable.
Solicitar autorización antes de retirar archivos únicos. Para una salida antigua
sin responsable identificado, conservarla y documentar la duda.

## Respaldo y recuperación

Guardar el historial con `git bundle create <ruta-privada> --all` y verificarlo
con `git bundle verify <ruta-privada>`. El bundle no incluye cambios sin commit,
archivos locales ni ignorados. Respaldarlos por separado en almacenamiento
privado cifrado, conservar una copia independiente y validar SHA-256 y lectura.
Clonar el bundle en otra ruta vacía, comprobar HEAD y `git fsck --full`, y restaurar
selectivamente los archivos locales verificados. No restaurar encima de un árbol
activo. Usar `npm ci` únicamente en la copia nueva y validar con datos sintéticos.
No publicar respaldos, registros de sesiones ni archivos de entorno.
