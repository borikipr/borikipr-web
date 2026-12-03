# Aceptación de características dinámicas de propiedades

Fecha: 2026-12-03
Fase: 9 — aceptación de producción
Sitio: https://borikipr.com

## Estado

**PARTIAL — la traducción inglesa se completó; permanece el problema de emojis en el PDF de producción y la verificación física administrativa está pendiente.** La corrección del PDF está preparada en una rama, sin merge ni despliegue. No se modificaron datos de propiedades.

Problemas observados:

1. En el PDF de Hacienda, Edge muestra algunos emojis/símbolos de la descripción como `?` o `??`. El PDF de Coto Laurel no mostró ese problema. La corrección está preparada y aún no se ha desplegado.

**PASS — traducción inglesa de Hacienda Monte Carmelo.** La solicitud se creó el 2026-12-03 a las 12:22:36 UTC. Cloudflare ejecutó el cron `0 * * * *` a las 13:00:47 UTC; el endpoint respondió HTTP 200 a las 13:00:57 UTC. El trabajo terminó `succeeded`, con 1 intento de 2, Azure Translator como proveedor, sin código de error; la traducción quedó `ready` y el hash de origen coincidió. La página pública inglesa mostró la descripción traducida. No se duplicó ni editó el trabajo manualmente.

La espera se explica por el cron horario: la solicitud llegó 22 minutos después de la corrida anterior y esperó la siguiente. Tiempo total observado: aproximadamente 38 minutos y 20 segundos. Con la programación actual, solicitudes futuras pueden esperar de casi 0 a 60 minutos más el procesamiento (unos 30 minutos promedio si llegan uniformemente). La corrida confirmó que `borikipr_runtime` puede completar las operaciones del worker. El panel administrativo actualizado mostró 0 en cola, 0 procesando y 0 fallidos; el worker estaba habilitado, Azure Translator configurado, y se consumieron 980 caracteres y un intento. No se cambió programación ni configuración Azure.

## Producción y permisos

**VERIFIED — configuración de producción.** Vercel mostró el deployment Production `Ready` para `e33c53ec0a84ab48e771b9856bd6f454112c68c9`; PR #33 está integrado. El dominio principal y las rutas públicas y administrativas consultadas respondieron correctamente. La conexión de lectura a Neon usó `borikipr_runtime` sobre PostgreSQL 17.12.

**VERIFIED — permisos finales.** `borikipr_runtime` conserva `SELECT`, `INSERT`, `UPDATE` y `DELETE` en `public.propiedades` y `public.propiedad_imagenes`. No tiene `TRUNCATE` ni `CREATE` en `public`. La barrera temporal de escritura ya no está activa. La configuración de activación y la asignación automática del dominio se verificaron durante la Fase 8C; esta fase no cambió variables ni permisos.

Consulta de solo lectura del 2026-12-03 12:15:35 UTC: LSN `0/3173F708`; inventario: 2 propiedades y 30 imágenes. No se observaron cambios legítimos respecto al último baseline. Hacienda y Coto siguen sin revisión y sin características dinámicas confirmadas.

## Requisitos de negocio

Las características son opcionales. Habitaciones, baños, estacionamientos, áreas y aproximación no son obligatorios. La unidad solo se requiere si se informa un área. `NULL` representa desconocido; cero se conserva únicamente como valor confirmado. La descripción puede seguir siendo la única fuente de mediciones y mejoras.

## Aceptación administrativa

**PASS — Computer Use.** La sesión autenticada de Edge abrió el inventario de producción y el formulario de creación, sin guardar ni enviar formularios.

- El selector muestra Casa, Apartamento, Condominio, Terreno y Comercial; los controles cambian según el tipo.
- Los campos de conteo empiezan vacíos y no son `required`; los campos de área tienen rótulo opcional, unidad inicialmente sin seleccionar y aproximación deshabilitada hasta que exista medida.
- Construcción ofrece m² y ft²; terreno ofrece m², ft² y cuerdas. Terreno prioriza área de terreno y ofrece “Construcciones y mejoras, si aplica”.
- En edición, Coto Laurel conserva sus conteos históricos positivos con revisión desactivada. El editor pide confirmar la revisión antes de habilitar el guardado de características.
- Al cambiar temporalmente Casa → Terreno, el editor presenta la confirmación que explica que las habitaciones guardadas se conservarán y dejarán de aplicar públicamente. Al regresar a Casa, los valores reaparecen. No se guardó esa transición.
- No se intentó guardar un cambio real de producción.

## Hacienda Monte Carmelo

**PASS — datos de producción y página pública.** Sigue como Terreno/Disponible y sin revisión. Los conteos históricos continúan en cero, pero los conteos confirmados y ambas áreas estructuradas permanecen `NULL`; las marcas de aproximación siguen en falso. La descripción contiene “21 cuerdas aproximadamente”. La ficha pública ES muestra solo tipo y estado, sin ceros ni área estructurada. Se respetó la decisión del broker de mantener esa medición únicamente en la descripción.

**PASS — descripción inglesa actualizada.** Tras completar el trabajo programado, `/en/listings/hacienda-monte-carmelo-cascadas-cafe-guayanilla` muestra la descripción en inglés. La descripción fuente española y la preferencia del broker de conservar las medidas solo allí permanecen intactas.

## Coto Laurel

**PASS — compatibilidad histórica y pública.** Continúa como Casa/Vendida, sin revisión; sus campos históricos siguen en 2 habitaciones, 1 baño, 2 estacionamientos y 0 metros cuadrados. Las características confirmadas y las áreas estructuradas siguen `NULL`. Las rutas pública ES y EN presentan los conteos 2/1/2 con etiquetas localizadas y las descripciones correspondientes. Los metadatos no clasifican los metros cuadrados históricos como `floorSize`.

## Tarjetas, filtros y metadatos

**PASS — Computer Use.** Las tarjetas de inicio y listados presentan el tipo Terreno/Land sin inventar medidas. La búsqueda con tipo Terreno y requisito de dos habitaciones devuelve cero resultados. Los metadatos de Hacienda no exponen conteos ni área estructurada; los de Coto incluyen habitaciones y baños conocidos, sin `floorSize` derivado del histórico.

## Brochures PDF de producción

Ambos brochures se generaron con el control existente del inventario y se abrieron en el visor PDF de Microsoft Edge. No se guardaron en el repositorio ni se cargaron a R2.

- **Coto Laurel — PASS — Computer Use:** PDF de 3 páginas. Portada, título, precio, tipo Casa y valores 2/1/2 visibles; galería, contacto y QR presentes. No aparece área estructurada desconocida ni se observó recorte.
- **Hacienda Monte Carmelo — PARTIAL — Computer Use:** PDF de 3 páginas. Portada, tipo Terreno, descripción, imágenes, contacto y QR presentes; no exige ni muestra una medida estructurada. La descripción mantiene las cuerdas, pero algunos emojis y símbolos se sustituyen por signos `?`/`??` en la página de texto.
- **PASS — owner physical verification:** el propietario confirmó que el brochure de producción abre en su Samsung Galaxy S22 Ultra. Esto verifica la apertura; los emojis sustituidos en el PDF de producción siguen pendientes de desplegar la corrección.

**Causa verificada del PDF:** el documento usa las fuentes estándar Helvetica de PDF-Lib, que no codifican pictogramas emoji a color ni secuencias ZWJ como texto. Antes de dibujar, `normalizePdfText` sustituía los caracteres fuera de su subconjunto por `?`; cambiar solo la fuente no daría soporte general a emojis multicodepoint.

**Corrección enfocada preparada, sin publicar:** el renderizador conserva la fuente corporativa para texto ordinario y embebe cinco PNG Twemoji locales para 📍, 🌱, 💰, ✨ y ☕️, los pictogramas hallados en la descripción pública de Hacienda. Viñetas y símbolos medibles mantienen su presentación; otros pictogramas no incluidos se muestran como identificadores Unicode explícitos, no como `?`. No hay solicitudes externas en tiempo de generación. Los gráficos Twemoji se atribuyen bajo CC BY 4.0 en `assets/attributions/TWEMOJI.md`.

**PASS — pruebas y revisión visual sintéticas:** 20 pruebas de brochure y 9 pruebas administrativas/públicas de características pasan. El PDF multipágina se renderizó con Poppler y se inspeccionó visualmente. Acentos, cinco pictogramas, viñetas, m²/ft², texto extenso y saltos de página permanecieron legibles, sin solapamientos visibles. ESLint enfocado, TypeScript, migración-validate y build de producción pasan. La corrección aún no se ha fusionado ni desplegado; el PDF servido en producción conserva la limitación original.

La rama local `codex/property-brochure-symbol-compatibility` contiene el commit de código `f835d24` y el commit documental `c69b800`. No se han publicado al remoto ni se ha creado el PR: crear/publicar el PR puede iniciar una Preview automática de Vercel, y la instrucción es esperar aprobación de la evidencia visual antes de desplegar la corrección.

## Evidencia de pruebas y cambios de datos

**PASS — pruebas aisladas previas.** Se reutilizan los resultados de fases anteriores: pruebas de persistencia y reglas de características, pruebas de concurrencia en PostgreSQL, validación administrativa y pública, filtros, metadatos y brochures. La evidencia previa incluye 145 pruebas locales enfocadas y 34 escenarios aislados de Playwright. No se repitieron suites completas en Fase 9.

**NOT EXERCISED — escritura real de producción.** No hubo una modificación legítima autorizada para Hacienda, Coto u otra propiedad. No se hizo un `INSERT`, `UPDATE` ni `DELETE` de propiedades en producción. Los valores guardados en pruebas aisladas no se presentan como una escritura real de producción.

**PASS — preservación de datos.** La consulta final fue de solo lectura. Ninguna propiedad, descripción, precio, estado, imagen, contraseña administrativa, rol, permiso, variable de Vercel o configuración externa fue cambiada en esta fase.

## Aceptación física

**PASS — owner physical verification, preliminary visual — laptop Windows:** antes de completarse la Fase 8C, el propietario informó que el aspecto público se veía satisfactorio.

**PASS — owner physical verification, preliminary visual — Samsung Galaxy S22 Ultra:** antes de completarse la Fase 8C, el propietario informó que el aspecto público se veía satisfactorio. Estas revisiones fueron visuales y no equivalen a aceptación administrativa posterior a la activación.

**PENDING — verificación física administrativa final del propietario.** Codex no tuvo acceso directo a los dispositivos físicos. El propietario confirmó que el brochure abre en el S22; falta confirmar, sin guardar propiedades:

- En la laptop Windows: abrir alta y edición, cambiar tipos, revisar campos opcionales/unidades y advertencia de transición.
- En Samsung Galaxy S22 Ultra con Samsung Internet: usar inventario y edición en móvil, probar selección de tipo/unidad, teclado numérico, desplazamiento y ausencia de controles cortados u overflow; revisar las páginas ES/EN y el orden móvil ya aprobado.

## Cierre y siguientes decisiones

El modelo de características opcionales se conserva, la preferencia de Hacienda Monte Carmelo está satisfecha y su traducción inglesa se completó automáticamente. La aceptación final queda pendiente de resolver el PDF en producción y de la verificación administrativa física indicada arriba. No se comenzó otro proyecto.

## Actualización de aceptación — corrección de símbolos y emojis

**PASS — traducción resuelta.** La traducción de Hacienda Monte Carmelo terminó correctamente en el primer intento y se muestra en inglés. La espera se debió al cron horario `0 * * * *` (solicitud 12:22:36 UTC; finalización 13:00:57 UTC). El propietario acepta esta frecuencia. No se cambiaron el cron, Azure, reintentos ni descripciones.

**PASS — solución de compatibilidad preparada.** Helvetica estándar no incluye pictogramas emoji; la normalización anterior sustituía los caracteres ausentes por `?`. El renderizador ahora segmenta por grafemas Unicode, resuelve 67 gráficos Twemoji locales —incluidas las cinco secuencias observadas en Hacienda, pictogramas comunes de vivienda y servicios, y una secuencia ZWJ— e incrusta únicamente los símbolos usados por cada brochure. Variación selectora se normaliza para buscar el gráfico. No hay solicitudes externas en tiempo de generación.

**Licencia y paquete:** las 67 imágenes PNG (72×72) vienen de Twemoji v17.0.2, bajo CC BY 4.0. Atribución en `assets/attributions/TWEMOJI.md`. Payload PNG total: 47,208 bytes antes de base64; se almacena en el módulo TypeScript importado por la ruta PDF, por lo que se incluye en el bundle servidor sin archivos externos ni cambios de output tracing. El brochure conserva Helvetica para texto, su diseño, colores, composición, métricas y saltos de página.

**Fallback:** para un grafema pictográfico no incluido, se presenta `[símbolo gráfico no disponible]`; no se muestran puntos Unicode ni signos de interrogación, y el texto ordinario alrededor permanece intacto. La selección no ofrece soporte universal. Se puede añadir cobertura agregando PNG con licencia y su clave de puntos de código.

**PASS — pruebas y revisión visual sintética:** 21 pruebas de brochure y 4 pruebas públicas de características pasaron. La prueba generó un PDF sintético de 7 páginas y se inspeccionaron las páginas renderizadas; los pictogramas seleccionados aparecen a color, acentos y viñetas permanecen legibles, y no se observaron recortes ni solapamientos. La captura de una página con ejemplos está en `docs/evidence/property-brochure-emoji-render.png`. TypeScript, ESLint, build de producción, migración-validate y `git diff --check` pasaron.

![Página sintética del PDF con la colección de emojis](evidence/property-brochure-emoji-render.png)

**Pendiente de publicación:** esta corrección todavía no se ha publicado, fusionado ni desplegado. La generación de brochures de producción para Hacienda Monte Carmelo y Coto Laurel debe confirmarse después del despliegue. No se modificó ningún registro, descripción, medida estructurada ni marca de revisión. La verificación física administrativa del propietario sigue pendiente.

## Evidencia y estado de cambios

La rama `codex/property-brochure-symbol-compatibility` conserva los commits previos `f835d24` y `caae987`; el commit actual de cobertura ampliada aún está pendiente. El screenshot de evidencia usa una propiedad sintética y no contiene datos reales. Las pruebas de persistencia aisladas anteriores siguen siendo evidencia de la escritura funcional; una escritura real de producción continúa deliberadamente **NOT EXERCISED**.

## Archivos

La corrección del PDF y sus pruebas están preparadas en la rama `codex/property-brochure-symbol-compatibility`; su PR permanece pendiente de creación/verificación. Este documento registra la aceptación y sus evidencias; no hubo migraciones ni escrituras de propiedades.
