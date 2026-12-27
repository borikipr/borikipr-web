# Borikí Admin 2.2 · Multimedia y navegación

## Incidente y alcance

El 23 de diciembre se observó un error de análisis JSON. MediaDropZone reunía toda la selección en un FormData. El servidor recibía el lote antes de escribir los objetos individualmente. Una respuesta de texto 413 con Request Entity Too Large reproduce el mensaje exacto en Node. Sin registro correlacionado del servidor, el código HTTP histórico y el tamaño individual siguen sin confirmación.

[Vercel](https://vercel.com/docs/functions/limitations) documenta 4,5 MB por defecto. Incluso 20 MiB en beta son insuficientes para el video de 50 MB. La ruta comparte los permisos de administración y conserva los perfiles en su flujo independiente.

## Flujo y operación

- MediaDropZone valida hasta 10 archivos para Propiedades, JPG/JPEG, PNG y WebP de hasta 10 MB o MP4, WebM y MOV de hasta 50 MB. Testimonios admite una imagen de hasta 5 MB. La unidad histórica es 1.048.576 bytes.
- Una transferencia a la vez, sin recompresión ni reintentos automáticos. Una selección pendiente bloquea el guardado. Los éxitos se incorporan en orden cuando se completa el lote o se descartan los fallidos. Volver a seleccionar los mismos bytes en el mismo destino reutiliza la clave con la misma extensión.
- Hasta 4 MiB viajan por la función. Para tamaños superiores se solicita una firma de PUT de 300 segundos con longitud, tipo binario, disposición de descarga y condición de escritura. Se usa el SDK de AWS con su módulo oficial de firma. El servidor recupera el objeto temporal con lectura acotada, valida cabecera y SHA-256, escribe con condición de inexistencia y retira únicamente el temporal. La cabecera no sustituye una decodificación completa ni un análisis antivirus.
- Las claves finales se autentican por usuario, recurso o borrador, carpeta y contenido. Las acciones comprueban las nuevas URL y permiten conservar las previamente asociadas. Las ediciones mantienen las transacciones, el orden y la portada inicial. Sin migraciones. Los originales no se borran en R2.
- Los temporales quedan bajo pending en los prefijos de medios públicos, con clave impredecible y descarga como adjunto. No sirven para material privado. Si se interrumpe el cierre o se abandona el formulario, revisar el inventario de huérfanos con el procedimiento de conciliación existente en modo lectura. La caducidad de la firma no borra objetos. No ejecutar borrados en producción.
- Las dos rutas usan el mismo loading y error de segmento, AdminPageShell, AdminAlert y el estado pendiente del enlace de navegación. Se mantiene el control de acceso y la precarga desactivada. Testimonios obtiene el orden inicial en servidor. Se evita router.refresh tras acciones que ya invalidan la ruta. Ambas bajas redirigen al mensaje de éxito.

## Verificación antes de publicar

1. Exigir CI verde y Preview aislado. Confirmar que las URL de medios son HTTPS y visibles desde el origen de imágenes permitido. Comprobar permisos S3 de lectura, escritura y retirada de temporales en el bucket multimedia.
2. Verificar [CORS de R2](https://developers.cloudflare.com/r2/buckets/cors/) con el origen exacto de Preview y, antes de publicar, el dominio autorizado. Debe admitir PUT, Content-Type, Content-Disposition e If-None-Match. Probar OPTIONS, PUT real y finalización. No ampliar orígenes ni permisos sin autorización.
3. Usar registros sintéticos. Probar el lote de diez imágenes grandes, una foto de 5 MB en Testimonios, video de 50 MB, reintento, portada, orden y persistencia al recargar. Revisar móvil real y Samsung Internet. Confirmar que ningún objeto privado se publica y que el temporal desaparece tras el cierre.
4. Ejecutar npm run lint, npm run type-check, npm test, npm run build y npx tsx --test tests/admin-media-upload.test.mjs. El trabajo aislado de CI prepara PGlite y ejecuta e2e/admin-media.spec.ts. Las pruebas interceptan las transferencias, no acreditan conectividad real de R2.
5. Obtener aprobación del propietario antes de fusionar o publicar. Para revertir, restaurar el despliegue anterior aprobado y revertir los commits en orden inverso. Conservar datos y objetos, recargar formularios abiertos y verificar acceso, galerías y testimonios. Las URL finales son medios ordinarios compatibles con la versión anterior.
