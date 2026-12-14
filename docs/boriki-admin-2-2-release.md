# Borikí Admin 2.2 · RC1 · Preparación de la entrega

12 de diciembre de 2026. Candidato local, pendiente del propietario. Sin etiqueta, publicación, PR, merge ni despliegue.

| Identidad | Valor |
|---|---|
| Repositorio y rama | borikipr/borikipr-web · codex/boriki-admin-2-2-design-system |
| RC1 verificado | `7a35ef2aaf4b59e00747eb32398d28d2ece8458f` |
| Árbol Git | `395ab8518501618c254c5ed60db988365f06ac6d` |
| Base Admin 2.1 | [c67ab476eb214d93eae10f3b1e28a7a010f5eb30](https://github.com/borikipr/borikipr-web/commit/c67ab476eb214d93eae10f3b1e28a7a010f5eb30) · PR #38 · [CI correcto](https://github.com/borikipr/borikipr-web/actions/runs/47362790758) |
| Última producción registrada | GitHub Deployments 8289414088, Production, vercel[bot], success el 4 de diciembre a las 15:16 UTC. URL de estado borikipr-gyd9jyb7m-cedric-j-santiagos-projects.vercel.app. [Referencia Vercel de 2.1](https://vercel.com/cedric-j-santiagos-projects/borikipr-web/ExKbDXzvHR6p3N3uZtRZDhXsPadb). |

El SHA de main consultado en GitHub coincide con ese despliegue. El alias actual de borikipr.com, la retención y los permisos de reversión en la consola Vercel se deben reconfirmar inmediatamente antes de liberar. El historial de GitHub no descarta un cambio manual de alias. Ningún commit exclusivo de main, 28 del candidato. El cierre 3.9 añade exclusivamente documentación. Comprobar equivalencia con `git diff --exit-code 7a35ef2 HEAD -- . ":(exclude)docs/**"` antes de proponer el HEAD documental. Si cambia código, actualizar identidad y repetir los controles afectados.

## Alcance y congelación propuesta

Secuencia inalterada: 3.0 congelación provisional → 3.1 Propiedades → 3.2 Dashboard → 3.3 Lead 360 → 3.4 Borikí Sign → 3.5 Testimonios → 3.6 Analytics → 3.7 Equipo, Mi perfil y restantes → 3.8 auditoría integral → 3.9 aceptación y preparación.

Se ratifican como propuesta el inventario de primitivas y tokens de 3.0, la matriz por ruta de 3.7 y las excepciones 3.8 del [sistema de diseño](boriki-admin-2-2-design-system.md). La [auditoría](boriki-admin-2-2-design-system-audit.md) conserva los hallazgos y sus límites. 37 páginas cotejadas con ambas matrices, 29 migradas, cuatro redirecciones, tres de autenticación y una herramienta aislada. Sin discrepancias. Login Glass Ejecutivo, Adaptive Glass horizontal desde 1152 px, iconos desde 1344 px, cuenta, drawer sin logo, salida global y pie preservados.

Congelación definitiva pendiente. Cabeceras con acento dorado, acciones azules, tipografía, superficies, métricas, tablas, filtros, campos, estados, foco, diálogos y pasos conservan las reglas aprobadas. Mantener especialización de medios, fichas, PDF y gráficos. No se autoriza rediseño.

## Verificación del candidato

- Revisión de 132 archivos frente a main según clasificación 3.8. Diseño, superficies administrativas, estilos acotados, componentes especializados, correcciones de presentación y manejo de denegaciones, pruebas, muestras y documentación. No se identificaron cambios parciales, conflictos, implementaciones paralelas pendientes ni datos privados en el diff revisado. Los tres elementos ajenos permanecen sin seguimiento. Sin cambios de versiones ni paquetes.
- Node: una sola ejecución, **783/783**, cero fallos, omisiones, cancelaciones o pendientes. Se unieron sin duplicar 77 archivos de test, todos los grupos pretest de Firmas, el script test y los contratos adicionales de 3.8. Node con tsx, concurrencia 1 y terminación tras la suite como en maximum-pdf. No equivale a ejecutar los trabajos remotos de PostgreSQL. PDF.js emitió avisos de indexación y standardFontDataUrl. El ensayo sintético máximo de 25 páginas, 8 participantes y 100 campos pasó.
- Playwright: cuatro especificaciones, desktop-chromium y mobile-chromium, un trabajador, sin reintentos. **36 aprobadas, 8 omisiones condicionadas, cero fallos** de 44. Galería habilitada solo en desarrollo. Base HTTP y artefactos de producción locales. Véase el desglose 3.9 en la auditoría.
- Build de producción, TypeScript independiente, ESLint y git diff --check correctos. Cero errores y tres avisos de lint heredados G3, riesgo bajo. No se cambió la gestión de fotos ni el QR público. 66 JS/CSS de static/chunks, 2.346.202 bytes sin compresión, idéntico a 3.8 y +1.690 frente a 3.7. Sin consultas nuevas para los gráficos. No mide transferencia o velocidad física.
- Prueba HTTP nueva del build. Galería, inventario de ejemplo y shell devuelven 404 con y sin sesión. Entrega aislada 307 anónimo y 404 autenticado. GA4 ignoró propertyPerformanceFixture. Login ignoró los parámetros sintéticos de carga y error. Sin cuentas, archivos o accesos de prueba introducidos en rutas de producción.
- Evidencia vigente 3.8 del mismo código: 132 combinaciones sin desborde, 24 de zoom nativo hasta 200 %, axe en doce vistas y tres informes, drawer, cuenta, teclado, acceso denegado, login válido/inválido, sesión caducada por versión y salida. Repetidos en RC1 los contratos y el foco de Testimonios, teclado y axe de galería. Sin certificación integral.
- Funcionalidad conservada por contratos y evidencia aislada. Propiedades, características, estado, medios y versión de edición. Dashboard, cinco indicadores, traducción y atajos autorizados. Lead 360, identidad, casos, notas, seguimiento, CSV y fusión. Testimonios, publicación, orden, multimedia y cancelación. Equipo y perfil, roles, salvaguardas, contraseñas y persistencia. La lectura no permite mutaciones. Se conserva la prueba de cambio de sesión entre carga y envío, con datos intactos y navegación controlada.
- Firmas sin diferencias en componentes o páginas desde 0e8717c. Nueve rutas y 14 acciones, plantillas, elegibilidad, destinatarios y acceso privado. Siguen válidas la comparación de siete campos, tres orientaciones, firma y certificado con hashes coincidentes, cadena de eventos y eliminación repetida en 3.4. No se repitió una firma real ni se leyó un documento privado.
- Analytics conserva 22/22 valores con respuestas completas, series, periodos, tabla desplazable, lectura equivalente y mensajes de indisponibilidad y fallo. **Un cero numérico sin procedencia adicional se conserva**. Deducir falta de datos requeriría otro contrato.
- Neon, R2, Resend, Azure Translator, GA4, Clarity y Vercel Analytics mantienen los contratos actuales. Sin tablas, migraciones, roles, variables obligatorias, buckets, políticas, secretos, rotaciones, DNS o configuración nueva. ADMIN_DESIGN_SYSTEM_PREVIEW es opcional y de desarrollo. PGlite, documentos ficticios, entrega local y respuestas deterministas acreditan compatibilidad aislada. No acreditan configuración efectiva ni disponibilidad actual de servicios externos. No se requiere una llamada facturable para aceptar este diff.

## Aceptación local

Índice en `%USERPROFILE%/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-rc39/index.html`. Conserva referencias relativas a paquetes anteriores. Registros de verificación en `%TEMP%/boriki39` (suite, final, build, lint, types y owner). No publicar directorios temporales.

En esta máquina, desde PowerShell interactivo, ejecutar **uno a la vez**:

```powershell
node "$env:TEMP\boriki39\review.cjs" general
node "$env:TEMP\boriki39\review.cjs" equipo
node "$env:TEMP\boriki39\review.cjs" firmas
```

Elegir una clave ficticia nueva de 12–60 caracteres ASCII sin espacios. No enviarla ni reutilizar credenciales. Usar el nombre ficticio que muestra la consola y esa clave en http://127.0.0.1:3199/admin/login en una ventana privada. Esperar Ready. Cerrar sesión y detener con Ctrl+C antes del siguiente perfil. Se usa el login real en una copia desechable PGlite por inicio, con almacenamiento sintético y entrega en memoria. Los perfiles están separados y solo deben visitarse sus módulos. No enviar ni confirmar operaciones. En general se probaron Dashboard, inventario y alta, Leads, Testimonios y Analytics sin proveedor. Para editar propiedades o consultar gráficos poblados usar también las evidencias 3.1 y 3.6/3.8. En equipo se abrió Equipo y Mi perfil. En firmas, inventario y alta. El editor se revisa desde un borrador de prueba. La verificación física del editor sigue pendiente. Si caducan los temporales, reconstruir únicamente el entorno aislado. No usar una configuración local ordinaria con servicios reales.

El servidor escucha solo en loopback. Samsung no puede usar el loopback del PC directamente. Si ya existe depuración USB de confianza habilitada y autorizada, conectar solo el S22 del propietario. Con adb.exe de Android SDK en la carpeta platform-tools, comprobar un único dispositivo autorizado y que el puerto esté libre. Usar `./adb.exe reverse tcp:3199 tcp:3199`, abrir la misma URL en Samsung Internet y retirar únicamente esa asociación al acabar con `./adb.exe reverse --remove tcp:3199`. No se activó ni comprobó esa conexión. Si falta, acordar otro acceso aislado antes de continuar. No abrir firewall, red pública ni túnel. Una Preview requeriría autorización independiente, control de acceso existente y base/servicios de prueba verificados.

| Revisión manual | Resultado esperado | Estado |
|---|---|---|
| Windows, Edge | Login, navegación, cuenta y logout. Cinco métricas legibles, formularios de propiedad y validación, Leads, Testimonios y permisos de Equipo/perfil. Tab, Escape y Cancelar devuelven el foco. PDF permite seleccionar, mover, redimensionar y ampliar. Gráficos y tablas usables al 100–200 %. | Pendiente |
| S22 Ultra, Samsung Internet | Login y teclado, abrir y cerrar repetidamente el drawer, desplazarse, elegir ruta, girar y volver. Sin bloqueo, pérdida de foco o desborde. Probar selector nativo sin subir fotos, Leads, Testimonios, gestos y scroll interno PDF, tabla Analytics, Equipo, perfil y salida. | Pendiente |
| Narrador o NVDA en Edge y TalkBack en Samsung | Recorrer rótulos de login, encabezados, navegación y métricas, errores, menús y confirmaciones, foco inicial y retorno, permisos, acceso restringido, valores de gráficos y controles del editor. Anotar qué anunció y qué se esperaba. | Narrador instalado, sin sesión de voz aislada observada. Sin prueba auditiva. Pendiente o aceptación expresa del límite. |

Registrar por equipo navegador, resultado y excepciones. Para fallos indicar ruta, orientación, zoom, secuencia y resultado, sin capturas de datos reales.

## Borrador local de PR

**Título propuesto:** Borikí Admin 2.2 — Unificar la experiencia administrativa y preservar los flujos especializados

**Descripción propuesta.** Consolidamos el lenguaje de Dashboard y Propiedades en los siete conjuntos de rutas documentados, sin sustituir la navegación 2.1 ni la experiencia de acceso. Se armonizan jerarquía, formularios, estados y diálogos. Se corrigen foco, escritura en modo lectura, denegaciones de acceso, disponibilidad y lectura textual de Analytics, espaciado y salida duplicada. Se mantienen controles del servidor, identidad de leads, integridad de documentos y flujos de publicación. Véanse resultados, límites de Analytics, avisos y aceptación en este documento. Sin dependencias ni migraciones. Despliegue normal de Vercel después de aprobación. Reversión de código según el procedimiento siguiente.

**Revisión:** comprobar equivalencia de SHA y diff, permisos efectivos y privacidad, galería excluida, editor PDF intacto, teclado y móvil, CI y Preview aislados, aprobación del propietario y destino de retorno confirmado.

## Entrega condicionada a nueva autorización

1. Resolver B, C y D. Revalidar A si cambia el código. Verificar main, SHA, alias, identidad y retención del último despliegue estable. Si main avanza, comparar ambos lados, detener y proponer integración revisada sin reescribir la rama.
2. Antes de publicar, verificar aislamiento de Preview y ausencia de producción Neon o credenciales privadas de producción. Obtener permiso explícito para publicar y para crear PR. No hacer ninguna de las dos cosas en esta preparación.
3. Tras autorización, comparar el HEAD remoto, revisar PR y esperar CI y Preview. La rama main figuró sin protección clásica ni contextos requeridos en la consulta. Esto no exime de verificar reglas activas. CI en pull_request y push a main ejecuta instalación limpia, PostgreSQL independiente, pruebas Node, características y folleto, validación de migraciones, lint, tipos, build, Playwright y whitespace. La validación local no sustituye ese trabajo. Ante cualquier fallo detener el merge.
4. Solicitar autorización conjunta explícita de merge y producción. El PR #38 y el despliegue posterior de vercel[bot] respaldan tratar el merge a main como disparador de producción. Verificar la [integración GitHub/Vercel](https://vercel.com/docs/git/vercel-for-github) y la rama efectiva antes de proceder. Seguir el merge convencional del repositorio. Registrar PR, SHA de merge, CI posterior, identificador y alias de producción.
5. Solo con autorización posterior, revisar sin escribir inicio público, inventario público, login, navegación y cuenta en ambos formatos, Dashboard, lectura representativa de cada módulo, límites de documentos privados sin abrir documentos reales, permisos, salida y redirección. Comprobar también 404 de vistas de prueba. No ejecutar pruebas reales de envío, firma, traducción, carga, registros ni consultas adicionales a proveedores sin permiso específico.
6. Observar disponibilidad, errores 5xx, accesos denegados inesperados, errores del cliente y señales existentes de integraciones. Neon por lecturas permitidas, medios por señales disponibles, Resend y Azure por estado existente, Analytics por datos ya disponibles. Si una vista fuerza consultas externas, esperar autorización específica. Registrar anomalías y distinguir problema de proveedor de regresión del código.

### Retorno seguro

Activar evaluación inmediata si falla el login, se pierde acceso esencial, hay escalada de permisos, exposición privada o de fixtures, anomalía de integridad documental, navegación inutilizable o regresión pública grave. Suspender operaciones afectadas y conservar evidencia sin datos personales. Solicitar autorización de reversión.

Reconfirmar que el último despliegue aprobado corresponde a la base verificada, conserva variables, identidad de ejecución y almacenamiento compatibles, y sigue disponible y elegible. Con autorización, usar [Instant Rollback de Vercel](https://vercel.com/docs/instant-rollback) sobre ese despliegue. No asumir que sigue disponible por figurar en GitHub. Confirmar alias, despliegue y condiciones de promoción posterior. Si no es elegible, preparar un PR de reversión del merge real sobre main actualizado, con revisión del primer padre, CI, Preview y nueva autorización para desplegar. No resetear historia ni deshacer trabajo ajeno.

Se espera que baste revertir código. Conservar datos, roles, esquemas, R2 y secretos actuales. Las sesiones siguen el mismo contrato, pero una página abierta puede necesitar recarga o nuevo login por cambio de Server Actions. Repetir la verificación de lectura, acceso, seguridad y sitio público. Si hay filtración o posible daño documental, abrir investigación aparte. La reversión de código no revoca accesos filtrados ni repara documentos.

## Puertas y recuperación

| Puerta | Disposición |
|---|---|
| A · Técnica | Superada localmente en RC1. Mantener el árbol rastreado limpio. |
| B · Visual | Aprobación integral y congelación definitiva pendientes. |
| C · Equipos | Pendientes ambos dispositivos. |
| D · Accesibilidad | Automática favorable. Lectura real o disposición expresa pendiente. |
| E · Compatibilidad | Base registrada y compatibilidad de código verificadas. Reconfirmar alias, acceso, retención, aislamiento de Preview y CI antes de liberar. |
| F · Autorización | Sin permiso de publicación, PR, merge, despliegue ni reversión. |

Puntos internos A–D completados para preparación. E preparado en loopback. F pendiente de asistencia. G–I documentados. No hay fallo técnico bloqueante reproducido. Los controles de aceptación y publicación siguen abiertos. El SHA de cierre documental se obtiene con `git log -1 -- docs/boriki-admin-2-2-release.md`. Conservar sin seguimiento .codex-attachments/, Web.config y scripts/signatures/.stage-public-objects-temp.mjs.

## RC2

12 de diciembre de 2026 · Borikí Admin 2.2 · candidato local para revisión final del propietario e independiente.

| Elemento | Registro |
|---|---|
| Rama | codex/boriki-admin-2-2-design-system |
| Aplicación RC1 y cierre RC1 | `7a35ef2aaf4b59e00747eb32398d28d2ece8458f` y `c4561c3535f1f380b486fff5dd42c0c113fdd2fe` |
| Aplicación RC2 | `82575f3e072b840943be7be19fb2a65747327455` |
| Cierre documental | SHA completo en Validacion.txt del paquete y en el índice. Verificar con `git log -1 --format=%H -- docs/boriki-admin-2-2-release.md` y `git diff --exit-code 82575f3 HEAD -- . ":(exclude)docs/**"`. |
| Alcance | app/admin/signatures/SignWorkspace.module.css y components/admin/signatures/SignatureDraftEditor.tsx para paleta y selector. app/admin/equipo/page.tsx y Directory.module.css para distribución y foco. e2e/signing-editor-reflow.spec.ts para cobertura. Sin dependencias, migraciones ni cambios a servicios. |

### Resultados locales

- A–C. RC1 satisfactorio según el propietario salvo desplazamiento de herramientas y legibilidad del directorio. Véanse los [resultados comparativos](boriki-admin-2-2-design-system-audit.md#addenda-de-revisión-rc2--12-de-diciembre-de-2026).
- D y F. Las doce herramientas añadieron doce tipos distintos con teclado al destinatario seleccionado en PGlite. Persistieron los catorce campos del borrador de prueba, incluidos los dos previos. Arrastre, selección, tamaño, recarga, movimiento por teclado y toque emulado correctos. Las siete referencias originales coinciden en geometría, página y destinatario. Dos pruebas Playwright específicas pasaron con PDF vertical, apaisado y rotado en ajuste y 150 % interno. No se repitió el ciclo de firmas.
- Verificación de ambos módulos a 1920, 1440, 1366, 1280, 1024, 768, 412, 390, 360 y 844 × 390. Sin desbordamiento de documento. Chromium nativo a 100, 125, 150 y 200 % en ambos módulos. Foco hasta la última herramienta. Cuatro análisis axe focalizados sin infracciones. Complementa las 132 combinaciones y 24 medidas de zoom históricas de RC1.
- G. Node 783/783, cero omisiones. Playwright 36 aprobadas y ocho exclusiones condicionales por proyecto, sin reintentos, límite de 90 s. El enlace móvil se verifica en móvil y la galería integrada, grabaciones y controles de escritorio en el proyecto correspondiente. Las regresiones de foco de Testimonios pasaron en ambos. TypeScript, compilación y diff correctos. ESLint sin errores, tres avisos heredados de imágenes en ProfileForms, PropertyShareKit y TeamMemberAvatar. En producción local, galería, inventario de muestra y shell de prueba 404 con sesión y sin ella. Entrega aislada 307 sin sesión y 404 con sesión. Sin filas ficticias de GA4 ni estados artificiales de login en el build.
- E. Identidad, jerarquía, acciones, métricas, formularios e inventarios mantienen continuidad. Las filas separadas facilitan comparar roles y estados. Gráficos y PDF mantienen controles propios. Revisar densidad de 32 px con ratón en portátil, altura variable de las filas, truncamiento nativo del selector cerrado y espacio residual bajo el visor. Sin nota numérica ni congelación definitiva.
- H–J. [Índice local de evidencia](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-rc2/index.html). ZIP hermano boriki-rc2.zip con enlaces relativos. Escritorio 15 min 18 s, móvil emulado 7 min 36 s. Segmentos reales de Chromium con perfiles sintéticos separados, PGlite, proveedores simulados y esperas iniciales recortadas. La grabación combina navegación y aperturas directas. Se muestran las 29 vistas migradas, incluidos acceso restringido por URL directa y revisión sin ejecutar fusión ni enviar invitaciones. Las cuatro redirecciones carecen de vista propia. Se muestra login y se excluyen recuperación, restablecimiento y herramienta aislada. En Analytics la tabla recorrió 196 px al girar a 844 × 390. Tomas descartadas por esperas de compilación bajo carga se sustituyeron por recorridos completos.

### Puertas de RC2

A técnica superada localmente. B pendiente de revisión independiente, del propietario y congelación definitiva. C pendiente de Windows y Galaxy S22 Ultra físicos. D pendiente de lector real o disposición expresa. E conserva los controles de compatibilidad, proveedores en vivo, permisos, alias, CI y reversión anteriores. F sin autorización de publicación, PR, etiqueta, merge, producción ni rollback. Se mantienen el plan de reversión y las limitaciones acumuladas de RC1. Sin modificaciones de producción.

### Cierre de evidencia · 13 de diciembre de 2026

Se conserva la aplicación del 12 de diciembre. El [ZIP portátil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-rc2.zip) incluye index.html, Capitulos.txt, Cobertura.tsv y Validacion.txt. Escritorio.webm ocupa 91 582 953 bytes y dura 918,28 s. Movil.webm ocupa 24 482 610 bytes y dura 455,92 s. Ambos usan VP8 sin audio. Las marcas indican inicio de navegación y pueden preceder la carga. El directorio conserva TeamMemberAvatar y su contraste original. La validación de rutas separa los destinos de los alias y la presentación directa de acceso restringido de una prueba de permisos. Los vídeos no acreditan rendimiento en producción.

## Control de publicación RC2

13 de diciembre de 2026. Este registro actualiza las puertas anteriores y conserva su historial, procedimiento y criterios de reversión. Aprobación visual y técnica definitiva del propietario, evaluación independiente comunicada de 9,6/10 y Design System Freeze final. Desarrollo y aceptación visual cerrados. La autorización de push y PR está condicionada al aislamiento previo. No autoriza merge, producción ni reversión.

### Comprobaciones y punto de reanudación

- A. Aplicación `82575f3e072b840943be7be19fb2a65747327455`, cierre de evidencia `6e75bf9a6a5234dbd5545034fda1917bfd0249ff` y actualización exclusivamente documental. El HEAD de aprobación se obtiene con `git log -1 --format=%H -- docs/boriki-admin-2-2-release.md`. Mantener la comprobación de equivalencia de código anterior y el ZIP original.
- B. Origin corresponde a borikipr/borikipr-web. [main](https://github.com/borikipr/borikipr-web/commit/c67ab476eb214d93eae10f3b1e28a7a010f5eb30) y base común coinciden con Admin 2.1, PR #38. Al iniciar había 31 commits exclusivos de la rama y cero de main. La actualización documental añade uno. Sin divergencia ni conflicto esperado. GitHub no informó protección clásica ni reglas activas para main. Auto-merge deshabilitado. No se detectó rama remota homónima ni PR equivalente.
- C. **Publicación detenida antes del push.** [Preview](https://vercel.com/cedric-j-santiagos-projects/borikipr-web/settings/environments/preview) tiene seguimiento activo de ramas sin asignar y el [repositorio Git](https://vercel.com/cedric-j-santiagos-projects/borikipr-web/settings/git) está conectado. Un push puede iniciar el despliegue aun sin PR. La protección estándar de Vercel requiere iniciar sesión y no se observaron enlaces compartidos activos. Esta protección controla las visitas, no los permisos del código desplegado.
- En los [ámbitos del proyecto](https://vercel.com/cedric-j-santiagos-projects/borikipr-web/settings/environment-variables) hay entradas distintas para la base de producción y preproducción. El destino efectivo de la segunda no se certificó. El almacenamiento general R2, el correo de Resend y el secreto de sesión abarcan todos los entornos. Existen variables administrativas y de Analytics compartidas entre Production y Preview, incluidas Clarity y Vercel. Variables específicas de R2 de firmas, habilitación pública de firma y parte de GA4 figuran solo en Production. No se infiere aislamiento de todos los canales de entrega. Inspección limitada a metadatos, sin revelar valores, enviar mensajes, probar cuentas ni abrir documentos.
- D–F. Sin push, PR, SHA remoto de la rama, ejecución remota de RC2 ni URL de Preview. Solicitar autorización separada para aislar recursos de Preview o constancia verificable de que el responsable ya lo hizo. Exigir destinos no productivos para datos y almacenamiento, separación de sesión y acceso, y entregas y proveedores anulados o de prueba. Mantener la protección de Vercel. Revalidar antes de publicar. Si hay cambios en main, HEAD o rama remota, detenerse ante cualquier incompatibilidad y no integrar automáticamente.
- G. [Despliegue de Vercel](https://vercel.com/cedric-j-santiagos-projects/borikipr-web/ExKbDXzvHR6p3N3uZtRZDhXsPadb) `dpl_ExKbDXzvHR6p3N3uZtRZDhXsPadb` Ready, Production, Current, asociado a borikipr.com y www.borikipr.com. GitHub Deployment `8289414088` success. [CI de main](https://github.com/borikipr/borikipr-web/actions/runs/47362790758) correcto. La consola muestra Instant Rollback. La producción activa es la referencia de retorno tras un futuro cambio, su retención y elegibilidad futura requieren reconfirmación. El despliegue anterior 8287551419 tiene estado histórico success, sin certificación de elegibilidad actual.
- H. Mantener el candidato local hasta resolver C. Ninguna operación sobre producción.

### Texto preparado para el PR

**Borikí Admin 2.2 — Unified Design System & Premium Administrative Experience**

Unifica Dashboard, Propiedades, Lead 360, Borikí Sign, Testimonios, Analytics, Equipo, Mi perfil y acceso restringido. De las 37 rutas, 29 son vistas migradas, cuatro redirecciones, tres pantallas de autenticación y una herramienta aislada. El propietario aprobó RC2 y la congelación definitiva del sistema de diseño tras una evaluación independiente de 9,6/10.

- Cabeceras, métricas, inventarios, formularios y acciones coherentes. Navegación por teclado, foco al cancelar, reflujo y equivalentes accesibles de gráficos. Se conserva la navegación Adaptive Glass.
- En 3.8 se corrigieron acciones y continuidad de Dashboard, disponibilidad de métricas, controles según permisos y tratamiento de denegaciones esperadas en formularios. Se mantienen los controles de gestión en servidor y se propagan errores inesperados. El historial incluye tipado explícito de parámetros de eventos de Leads y correcciones de redirecciones de Equipo.
- RC2 mejora las doce herramientas de Firmas, la selección de destinatario y la alineación y legibilidad del directorio. Se conservan las 14 acciones de Firmas, las siete geometrías de referencia y la evidencia previa de 25 páginas, ocho participantes y 100 campos. Sin cambios de algoritmos, acceso privado, hash, certificados, auditoría ni eliminación segura.
- Validación local de `82575f3e072b840943be7be19fb2a65747327455` con Node 783/783, Playwright 36 aprobadas y ocho omisiones condicionales, PDF 2/2, 20 combinaciones responsive y ocho de zoom. Cuatro análisis axe focalizados sin infracciones. TypeScript, build, aislamiento y diff correctos. ESLint sin errores y tres advertencias heredadas.
- Sin nuevas dependencias, migraciones, tablas, variables obligatorias, cambios de roles, almacenamiento, autenticación, instrumentación pública ni infraestructura requerida por la aplicación. Se mantienen los contratos de proveedores.
- Revisión únicamente. Pendientes aceptación física de Windows y Samsung, lector real, proveedores en vivo, controles remotos y permiso de producción. Merge en main dispara producción. Recuperación prevista mediante el despliegue estable elegible de Vercel o reversión del merge por PR, conservando datos, configuración y almacenamiento.

### Procedimiento condicionado y puertas vigentes

1. Confirmar separación efectiva, origen, historial, SHA y ausencia de duplicados. Publicar únicamente `codex/boriki-admin-2-2-design-system` sin forzar. Comparar HEAD local y remoto. Crear borrador hacia main sin auto-merge. Registrar número, URL, SHA, mergeabilidad y estado real de revisión.
2. Exigir CI/validate del PR con PostgreSQL efímero, pruebas, validación de migraciones, lint, tipos, build y E2E. El flujo se activa por pull_request, push a main o ejecución manual. Comprobar Preview protegido y aislado, ID, URL, entorno, commit y alias. Reconfirmar producción y acceso al retorno estable.
3. Obtener disposición expresa de limitaciones y autorización específica para merge y despliegue. Usar merge commit como en #38. Supervisar el despliegue automático de main y verificar SHA, salud y dominios. Ante problemas seguir los criterios de retorno seguro anteriores. Alternativa mediante PR de reversión del merge con primer padre main, sin revertir base de datos, secretos ni recursos.
4. Solo tras autorización, comprobar en lectura sitio público, login, navegación de escritorio y móvil, Dashboard, Propiedades, Lead 360, inventario de Firmas y límites privados, Testimonios, Analytics, Equipo, Mi perfil, salida y exclusión de herramientas. Observar errores, latencia, accesos y disponibilidad según el plan anterior. Evitar documentos reales y operaciones que consuman cuota o envíen mensajes.

| Puerta | Estado efectivo |
|---|---|
| A · Técnica | RC2 local superada. CI remoto pendiente. |
| B · Visual | Propietario y congelación definitiva aprobados. |
| C · Dispositivos | Windows y Samsung Galaxy S22 Ultra pendientes de prueba o disposición expresa. |
| D · Accesibilidad | Automatización favorable dentro del alcance. Lector real pendiente de prueba o disposición expresa. |
| E · Compatibilidad | Código compatible. Pendientes aislamiento, proveedores reales y elegibilidad futura de retorno. |
| F · Publicación | Permiso condicionado. Bloqueada por ámbitos compartidos en Preview. |
| G · Producción | Sin autorización de merge, despliegue o rollback. |

## Actualización de aislamiento · 14 de diciembre de 2026

La [certificación parcial](boriki-environment-isolation.md) y el [inventario por ámbito y despliegue](boriki-environment-scope.md) actualizan los puntos E y F anteriores. Se retiró el acceso compartido a 23 asignaciones para futuras compilaciones. Persisten la falta de esquema y runtime de Preview, las pruebas de cuentas y orígenes, la cuota compartida de Web Analytics y la revisión de accesos históricos y de proveedores. Los cambios de ámbito no retiran credenciales de despliegues anteriores.

La publicación sigue condicionada a resolver y verificar el aislamiento. El push por sí solo puede disparar Preview. Se mantienen los planes de publicación y retorno anteriores, sin ejecutar ninguno. No hay PR, CI de candidato ni URL de pruebas habilitada.

Segundo control del 14 de diciembre. Candidato técnico `3619565f9351412d795221d34f595c7832e1b64e`, con la única corrección autorizada de Web Analytics y la aprobación visual RC2 intacta. Política OIDC verificada, R2 privado configurado y probado desde consola. Ver [estado operativo](boriki-environment-isolation.md) antes de reanudar Neon o publicar.

Control posterior del 14 de diciembre. Neon de pruebas inicializado y comprobado con runtime restringido. El [registro de aislamiento](boriki-environment-isolation.md) habilita publicación de rama, PR en borrador, CI y verificación protegida. No habilita merge, despliegue productivo ni rollback. Conservar pruebas físicas y lector real como pendientes.
