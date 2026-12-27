# Borikí Admin 2.2 · Multimedia y navegación

## Incidente y alcance

El 23 de diciembre se observó un error de análisis JSON. MediaDropZone reunía toda la selección en un FormData. El servidor recibía el lote antes de escribir los objetos individualmente. Una respuesta de texto 413 con Request Entity Too Large reproduce el mensaje exacto en Node. Sin registro correlacionado del servidor, el código HTTP histórico y el tamaño individual siguen sin confirmación.

[Vercel](https://vercel.com/docs/functions/limitations) documenta 4,5 MB por defecto. Incluso 20 MiB en beta son insuficientes para el video de 50 MB. La ruta comparte los permisos de administración y conserva los perfiles en su flujo independiente.

## Flujo y operación

- MediaDropZone valida hasta 10 archivos para Propiedades, JPG/JPEG, PNG y WebP de hasta 10 MB o MP4, WebM y MOV de hasta 50 MB. Testimonios admite una imagen de hasta 5 MB. La unidad histórica es 1.048.576 bytes.
- Una transferencia a la vez, sin recompresión ni reintentos automáticos. Una selección pendiente bloquea el guardado. Los éxitos se incorporan en orden cuando se completa el lote o se descartan los fallidos. Volver a seleccionar los mismos bytes en el mismo destino reutiliza la clave con la misma extensión.
- Hasta 4 MiB se conserva multipart por archivo. Para tamaños superiores se usan partes de hasta 4 MiB por el mismo endpoint y con las mismas comprobaciones de origen, sesión y permisos. Cada intento cifra sus temporales en R2 con AES-256-GCM. Se valida la autenticidad de cada parte, la cabecera y el SHA-256 completo antes de escribir la clave final con condición de inexistencia. No hay PUT desde el navegador ni credenciales de R2 en el cliente.
- Las claves finales se autentican por usuario, recurso o borrador, carpeta y contenido. Las acciones comprueban las nuevas URL y permiten conservar las previamente asociadas. Las ediciones mantienen las transacciones, el orden y la portada inicial. Sin migraciones. Los originales no se borran en R2.
- Los temporales están cifrados bajo pending. El cierre o la cancelación solicita su eliminación. Si se abandona una carga, revisar el inventario de huérfanos mediante conciliación en modo lectura. No ejecutar borrados en producción.
- Las dos rutas usan el mismo loading y error de segmento, AdminPageShell, AdminAlert y el estado pendiente del enlace de navegación. Se mantiene el control de acceso y la precarga desactivada. Testimonios obtiene el orden inicial en servidor. Se evita router.refresh tras acciones que ya invalidan la ruta. Ambas bajas redirigen al mensaje de éxito.

## Verificación antes de publicar

1. Exigir CI verde y Preview aislado. El bucket de prueba debe permanecer privado y sin origen público. La ruta /api/admin/media valida sesión, módulo y clave final, admite rangos y evita almacenamiento en caché. Solo funciona en Preview.
2. Confirmar lectura, escritura condicionada y retirada de temporales. No se necesita CORS de navegador en R2. La prueba de PUT directo previa devolvió 403 en OPTIONS y se descartó ese recorrido.
3. Usar registros sintéticos. Probar el lote de diez imágenes grandes, una foto de 5 MB en Testimonios, video de 50 MB, reintento, portada, orden y persistencia al recargar. Revisar móvil real y Samsung Internet. Confirmar que ningún objeto privado se publica y que el temporal desaparece tras el cierre.
4. Ejecutar npm run lint, npm run type-check, npm test, npm run build y npx tsx --test tests/admin-media-upload.test.mjs. El trabajo aislado de CI prepara PGlite y ejecuta e2e/admin-media.spec.ts. Las pruebas interceptan las transferencias, no acreditan conectividad real de R2.
5. Obtener aprobación del propietario antes de fusionar o publicar. Para revertir, restaurar el despliegue anterior aprobado y revertir los commits en orden inverso. Conservar datos y objetos, recargar formularios abiertos y verificar acceso, galerías y testimonios. Las URL finales son medios ordinarios compatibles con la versión anterior.
