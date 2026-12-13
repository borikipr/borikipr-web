# Borikí Admin 2.2 — Sistema de diseño

## Alcance de Fase 2

La base compartida parte de Dashboard y Propiedades. Mantiene superficies claras, cabeceras con acción principal, métricas compactas, filas operativas y controles de 44 px. Los ejemplos de Firmas usan la secuencia, la validación y las acciones de documento como referencia para las partes reutilizables. La galería utiliza datos ficticios y operaciones en memoria.

La referencia de producción es Admin 2.1 Adaptive Glass, PR #38, `c67ab476eb214d93eae10f3b1e28a7a010f5eb30`. El login Glass Ejecutivo, la navegación horizontal, el menú de cuenta, el cajón móvil y sus breakpoints, el pie, los logos, la autenticación y los permisos quedan fuera del alcance de la migración visual. [Auditoría de Fase 1](boriki-admin-2-2-design-system-audit.md)

### Referencias visuales del propietario

- **Grabación 114733, 3:01.** El recorrido muestra el inventario y la ficha de Propiedades, las listas y el diálogo de exportación de Leads, edición de Testimonios, GA4 y Equipo. Se conservaron la lectura rápida de métricas, la acción primaria separada y los filtros agrupados de Propiedades. Las tablas analíticas y las listas operativas de Leads siguen requiriendo composiciones diferentes.
- **Grabación 124234, 1:30.** Muestra Documento, carga y avance, Destinatarios, Campos, herramientas y propiedades del campo junto al lienzo, y revisión. Sirvió de referencia para el stepper, los mensajes de validación y la barra de acciones. Las verificaciones de la geometría del editor proceden de la prueba aislada de Fase 1. El inventario de Acciones proviene de la auditoría y la política del servidor.

## Refinamiento visual de Fase 2.1

La galería acota la lectura en pantallas amplias y reserva la línea dorada para la cabecera. La jerarquía tipográfica usa una familia del sistema, títulos de 26–38 px, secciones de 22 px, valores de 26–32 px con cifras tabulares y metadatos de 13 px. Los tokens permanecen dentro de `AdminDesignScope`.

- **Métricas e inventario.** `AdminMetricCard` incorpora icono, número y texto de apoyo opcional. La banda separa las métricas con un borde fino. El inventario alinea identificación, estado, precio y acciones en espacio amplio y reubica estado y precio bajo la identificación en móvil. La tabla conserva sus encabezados, cifras tabulares y desplazamiento interno.
- **Filtros y formularios.** La consulta de contenedor asigna una sola columna en móvil, dos en tableta vertical y cuatro en espacio amplio. Los botones de aplicar y limpiar comparten una barra propia cuando cambian de fila. La búsqueda gana ancho en escritorio. Los campos conservan sus etiquetas y controles nativos de 44 px, con tratamientos diferenciados para error, solo lectura y deshabilitado.
- **Preparación.** El stepper muestra tramo horizontal o vertical según el espacio efectivo. El azul marca el paso actual y el progreso general. El verde queda en el indicador de completado. Los cinco estados se identifican por texto e icono. La vista de preparación alinea archivo y referencia donde caben y agrupa sus acciones a 360 px. El idioma del selector de archivo y de la fecha depende del navegador.
- **Menús y confirmaciones.** Tipografía más legible, foco interior, separación de las acciones destructivas y confirmación con jerarquía clara. El refinamiento usa los comportamientos de teclado y retorno de foco de Fase 2. El catálogo conserva las 14 representaciones.

Para revisar, abrir la [galería local](http://127.0.0.1:3122/admin-design-system-preview) y usar sus enlaces **Inventario**, **Gestión**, **Preparación** y **Menús**. Las comparaciones usan el mismo viewport y estado a partir de las capturas de Fase 2. [Escritorio](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase21/01-escritorio-antes-despues.png) · [Métricas, inventario y gestión](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase21/02-inventario-gestion-antes-despues.png) · [Preparación, menú y diálogo](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase21/03-documentos-acciones-antes-despues.png) · [Tableta y móvil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase21/04-tableta-movil-antes-despues.png) · [Portátil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase21/portatil.png)

**Validación.** Pasaron TypeScript, ESLint, el build de producción, 14 casos de galería en Chromium de escritorio y móvil y las repeticiones focalizadas de reflujo y axe. En 11 viewports el documento conservó su ancho. A 100, 125, 150 y 200 % de zoom nativo, el menú de Firmas quedó dentro de la ventana y su última acción fue accesible con Fin. Se verificó el 404 prerenderizado y la ausencia del catálogo en los archivos de producción. Se mantiene la limitación de comprobación HTTP documentada en Fase 2. Quedan pendientes lector de pantalla, dispositivos físicos y los estados y permisos de Fase 1. La aserción de Dashboard y la intermitencia del cajón documentadas en Fase 2 quedan en el baseline. Los archivos de ambos casos se conservaron.

## Galería local

Abrir [la galería local](http://127.0.0.1:3122/admin-design-system-preview). Para iniciarla desde el repositorio, usar un proceso de PowerShell dedicado:

```powershell
$env:ADMIN_DESIGN_SYSTEM_PREVIEW = '1'
$env:DATABASE_URL = 'postgresql://test:test@127.0.0.1:65432/test'
$env:NEXT_PUBLIC_SITE_URL = 'http://127.0.0.1:3122'
$env:NEXT_DIST_DIR = '.next-admin22-preview'
npm run dev -- --hostname 127.0.0.1 --port 3122
```

`page.tsx` devuelve 404 fuera de desarrollo y carga el contenido después del guard. El indicador de entorno habilita únicamente esta página de demostración. La galería vive fuera de las rutas protegidas, carece de acciones de servidor y usa un formulario, enlaces y controles nativos con respuestas locales. El selector de PDF permite escoger un archivo para ver el control. El navegador conserva el archivo localmente sin enviarlo.

## Fase 2.2 · Candidato para revisión y congelación

El [inventario integrado](http://127.0.0.1:3122/admin-design-system-preview?vista=inventario) reutiliza `AdminShell`, `AdminNav` y `AdminFooter`. Presenta navegación horizontal desde 1152 CSS px y cajón por debajo, con los destinos habituales. Como la vista tiene su propia URL local, el shell conserva la selección de ruta real y no marca «Propiedades» como página activa. Seguir esos enlaces aplica el acceso normal. «Cerrar sesión» en la muestra regresa a la galería local.

La vista usa tres propiedades ficticias. Las métricas se calculan sobre esa muestra y la búsqueda, los filtros y sus resultados viven en memoria. Prueba «Nueva propiedad» para ver la entrada al formulario y abre el menú de un registro para revisar la confirmación y el retorno de foco. Todas esas interacciones operan dentro de la demostración.

- **Métricas e inventario.** La banda comparativa usa un ritmo vertical común, iconos de 28 px y valores tabulares. La tarjeta individual mantiene su propio espacio para una nota. La lista proporciona más espacio proporcional a estado y precio, alinea las acciones y conserva la segunda línea de metadatos en anchos pequeños.
- **Pestañas y estados.** Las pestañas siguen siendo enlaces. La activa usa fondo blanco y línea azul. El foco, el hover y la opción realmente deshabilitada tienen estilos propios. Botones, métricas y metadatos mantienen la escala y la paleta de Fase 2.1.
- **Archivo.** «Seleccionar PDF» y el nombre mostrado están en español. El elemento es un input nativo de archivo con nombre accesible, foco visible y anuncio de selección. El diálogo del sistema usa el idioma configurado en el dispositivo.

[Escritorio](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/integrado-escritorio.png) · [Portátil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/integrado-portatil.png) · [Tableta](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/integrado-tableta.png) · [Móvil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/integrado-movil.png) · [Cajón móvil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/integrado-navegacion-movil.png) · [Antes y después de métricas, inventario y pestañas](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/comparacion-antes-despues.png) · [Formulario y foco](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/formulario-pdf.png) · [Confirmación](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase22/confirmacion.png)

La revisión usa la rúbrica acordada. Apariencia (15 %), tipografía (12 %), jerarquía (12 %), consistencia (12 %), responsive (12 %), eficiencia espacial (10 %), marca (10 %), usabilidad (7 %), interacción (5 %) y accesibilidad visual (5 %). La aceptación de 9,5/10 y la congelación corresponden al propietario.

**Verificación de Fase 2.2.** Pasaron 17 casos de Playwright, incluidos el selector nativo, el teclado de menús, las 14 acciones de Firmas, la última acción visible a 844 × 390, el retorno de foco y axe. El inventario integrado conservó el ancho del documento en 1440 × 900, 1366 × 768, 768 × 1024, 1024 × 768, 390 × 844, 360 × 800 y 844 × 390. Se comprobaron la navegación, los filtros y la confirmación. Pasaron TypeScript, ESLint y el build. La exclusión se valida con el 404 prerenderizado y los archivos generados. La comprobación HTTP del build sigue pendiente por la restricción documentada para `next start`.

Se conservan las limitaciones anteriores de dispositivos físicos, lector de pantalla, la aserción de Dashboard y la intermitencia del cajón. Este candidato conserva los componentes y rutas de las 37 páginas, incluidas las excepciones para el editor PDF, Analytics y Lead 360.

### Verificación posterior de la galería · 5 de diciembre de 2026

La galería de desarrollo respondió HTTP 200 en el puerto local 3122. En una compilación local ejecutada con `next start` y la bandera de galería habilitada, tanto la ruta base como `?vista=inventario` devolvieron HTTP 404. Los metadatos de prerender, HTML y RSC también pasaron la prueba de exclusión. Esta comprobación completa la evidencia HTTP que había quedado pendiente en las corridas anteriores.

La suite de galería en Chromium terminó con 21 casos aprobados y uno omitido. La composición integrada recorre siete tamaños en el proyecto de escritorio y omite su duplicado en el proyecto móvil. Se verificaron los controles, las asociaciones de error, el selector nativo, el menú de 14 acciones, el retorno de foco, el reflujo, el movimiento reducido y los análisis automatizados de accesibilidad. La revisión física y con lector de pantalla sigue pendiente.

## Tokens y anatomía

`AdminDesignScope` activa el módulo CSS en el espacio de trabajo. Las propiedades personalizadas se heredan en el menú portado dentro de ese alcance y en el diálogo modal. La galería usa la tipografía del sistema operativo dentro de ese ámbito. Los títulos largos y los controles se ajustan mediante pistas de mínimo flexible. Las tablas amplias usan una región de scroll local con nombre accesible.

| Familia | Valores y propósito |
|---|---|
| Marca | Azul `#11518b`, azul oscuro `#0d406d`, oro `#d4af37`, navy `#0d1b2a`, blanco, negro y grises `#cccccc` y `#4d4d4d`. Dorado de texto `#765f12`. |
| Superficie y texto | Fondo `#f3f5f8`, blanco, secundaria `#f6f8fb`, atenuada `#edf2f7`. Texto `#0f172a`, secundario `#475569`, metadato `#506079`. Borde decorativo `#dce3ec` y borde de control `#7b8da3`. |
| Interacción | Azul corporativo para acción primaria, azul oscuro en hover y foco azul de 2 px con separación. Fondo de selección `#e7f0fa`, hover suave `#eef4fa`, peligro `#991b1b` y estado deshabilitado con base `#e8edf3`. |
| Tipografía y escala | Título de página 26–38 px, sección 22 px, tarjeta 16 px, texto y etiqueta 14 px, ayuda y metadato 13 px, métrica 26–32 px. Pesos 400–700 con interlineado de lectura 1,5. |
| Espacio, forma y elevación | Escala 4, 8, 12, 16, 20, 24 y 32 px. Separación elástica de página y variantes de tarjeta y formulario. Bordes de 1 px, radios 8/12/14 px y sombras de tarjeta, menú y diálogo. |
| Controles y movimiento | Altura mínima 44 px en campos y acciones. Iconos 16/18/22 px. Transición de 140 ms y giro de carga desactivado con movimiento reducido. |

## Propiedad de componentes y migración

| Familia y fuente | Consumidores actuales | Base de Fase 2 y variantes | Excepciones y riesgo de adoptarla |
|---|---|---|---|
| `AdminPageShell.tsx` · estructura | Dashboard, Propiedades, Leads, Firmas, Testimonios, Equipo, Perfil y otras vistas que comparten cabecera | El mismo shell interno, migas y cabecera. El alcance aplica escala, borde y espaciado a la estructura existente. Acciones de primera fila envuelven. | Cabecera especializada de Analytics conserva su contenido y navegación. Bajo. |
| `AdminUI.tsx` · AdminCard, SectionHeader, SummaryCard, FilterBar, FormSection, EmptyState, DetailSection | Usos repartidos entre inventarios, altas, ajustes y vistas de detalle | Reuso directo. `AdminMetricGroup` acomoda `AdminMetricCard` como banda. Los estilos de tarjetas, campos y filtros se aplican por alcance. Vacío y panel informativo conservan su composición. | Indicadores y CTA de Dashboard, tarjetas de Analytics, multimedia y paneles del editor siguen en sus módulos. Bajo. |
| `AdminDesign.tsx` y `AdminDesign.module.css` · alcance, acciones, formularios y navegación | Los consumidores previos usan `btn-*`, `input-premium` y estilos locales | Botón primario, secundario, contorno, discreto, peligro, icono, ocupado y deshabilitado. AdminField aporta atributos nativos. AdminChoice conserva checkbox/radio y admite switch explícito. AdminSectionNav estiliza enlaces y estados de sección. | Date picker, combobox, upload avanzado y lógica de filtro siguen en el módulo. Bajo para controles, medio para composición. |
| `StatusBadge.tsx` y `AdminAlert.tsx` · opt-in `tone` | Propiedades, Testimonios, Perfil, Equipo y gobernanza de Firmas según componente | Nueve tonos con señal textual e icono opcional. Alertas estáticas u opción de anuncio cortés/asertivo. Las variantes actuales conservan clases y valores por defecto. | Políticas de estado siguen en cada dominio. Bajo. |
| `AdminActionsMenu.tsx` · opt-in `appearance="workspace"` | Menús de inventario de Propiedades, multimedia, Leads y Testimonios. Diálogo anterior también en Equipo y Perfil. Firmas tiene su componente independiente. | Mismo motor de portal, anclaje y teclado. Modo nuevo añade altura de viewport, acciones largas, scroll interno, deshabilitado enfocable y foco al disparador. Admite enlace o botón, separador, icono y variante de peligro. | El select de estado de Propiedades se separará de la semántica de menú al migrar. Firmas conserva su política y diálogo hasta validar variantes. Medio–alto. |
| `AdminDialog.tsx` · modal nativo | Uso actual exclusivo en galería. Legacy sigue en `AdminActionDialog` y `SignatureActionDialog`. | HTML dialog con fondo inerte, tabulación contenida, Escape, cancelación por backdrop y foco inicial/retorno explícitos. Variantes normal y destructiva. Retorno útil después de desmontar el elemento del menú. | Los formularios de negocio retienen sus handlers, pendiente, validación y resultado. Medio. |
| `AdminDesign.tsx` · AdminStepper, AdminProgress, AdminTableFrame | Stepper especializado de Firmas y tablas propias de Analytics | Lista de progreso sin navegación implícita, `aria-current="step"`, estados textuales, barra nativa y reflujo móvil. Región de tabla enfocada con scroll local. | Se conservan controles de avance, gates, gráficos y columnas de dominio. Medio. |

**Consumidores de producción.** Ninguna página de producción opta por los estilos o las APIs de esta fase. Badge, aviso y menú mantienen compatibilidad con sus llamadas anteriores. El menú anterior, el diálogo legacy, el shell, las rutas, las consultas y las acciones de servidor conservan su integración.

### Ejemplos de uso

```tsx
<AdminDesignScope>
  <AdminCard>
    <AdminField id="municipio" label="Municipio" help="Busca por nombre.">
      {(control) => <input {...control} type="search" name="municipio" />}
    </AdminField>
    <AdminButton type="submit" variant="primary">Aplicar filtros</AdminButton>
    <StatusBadge tone="info">Bajo contrato</StatusBadge>
  </AdminCard>
</AdminDesignScope>
```

Colocar el botón de envío dentro del formulario de la ruta. Usar `type="button"` por defecto, `submit` para envío y `reset` donde ya tiene sentido. Un botón ocupado queda deshabilitado con `aria-busy`. AdminIconButton requiere nombre accesible. Mantener los IDs, nombres, valores, atributos de autocomplete y errores del módulo. AdminField es una receta con render prop y se usa del lado donde se renderiza su callback. La carga o la vista previa especializada mantienen sus dependencias.

Compartir una ref de botón entre `AdminActionsMenu.triggerRef` y `AdminDialog.returnFocus`. En confirmaciones irreversibles, apuntar `initialFocus` a Cancelar. Para feedback estático usar un aviso sin rol de anuncio. Reservar `announce="polite"` para cambios relevantes y `assertive` para errores urgentes. Usar `aria-current="page"` en navegación por enlace. Los pasos no navegables son elementos de lista.

### Estados de dominio

Cada módulo mantiene sus etiquetas, condiciones y estados de datos. Mapear el tono al lado del consumidor y conservar el texto de estado.

| Dominio | Mapeo de presentación para evaluar en la migración |
|---|---|
| Propiedades | Disponible positivo, Bajo contrato informativo, Próximamente pendiente y cierre histórico neutro. Destacado conserva estrella y color editorial. |
| Leads | Nuevo informativo, activo positivo, pausa advertencia, cerrado/archivado neutro, no contactar peligro. Procedencia y caso conservan metadatos independientes de actividad o vencimiento. |
| Firmas | Borrador pendiente, Enviado/Visto/Firmado parcialmente informativo, Completado éxito, Cancelado/Expirado/Archivado neutro. Entrega fallida usa error en su propio indicador. Cancelar o eliminar es una acción de peligro. |
| Testimonios | Publicado positivo y Oculto neutro. Destacado y el tipo permanecen como atributos editoriales. |
| Equipo | Activo positivo, Pendiente de configuración pendiente, Desactivado neutro. Aplicar disabled a controles no disponibles, preservando rol y visibilidad profesional como dimensiones distintas. |

## Compatibilidad con las 14 acciones de Borikí Sign

**Gestión** representa administración base o `signatures:manage` en el inventario y los guards de servidor y de documento correspondientes. Con lectura sola, las acciones de gestión se omiten. El componente permite distinguir oculto, deshabilitado enfocable y acción pendiente. En el flujo real, los diálogos y formularios conservan su condición de pendiente y sus controles deshabilitados. El catálogo de la galería agrupa las 14 representaciones para inspección y el selector muestra ejemplos sintéticos por estado. La disponibilidad real seguirá evaluándose exclusivamente con la política existente. [Inventario y pruebas de Fase 1](boriki-admin-2-2-design-system-audit.md#e-borikí-sign--inventario-de-acciones-y-editor)

| Acción e icono de galería | Condición del inventario actual | Acceso y destino del flujo real | Representación en la base |
|---|---|---|---|
| Editar · lápiz | `draft` | Gestión → detalle `#preparacion` | Enlace con icono |
| Ver · ojo | Distinto de `draft` | Gestión → `#resumen` | Enlace con icono |
| Reenviar o recordar · flecha circular | `sent`, `viewed`, `partially_signed` | Gestión → `#destinatarios`. El enlace solo navega. | Enlace con icono |
| Descargar PDF original · descarga | `sourceAvailable` | Gestión → endpoint `source`, con guard documental | Enlace de archivo especializado |
| Descargar PDF firmado · descarga | `completed` | Gestión → `final`, con guard documental | Enlace de archivo especializado |
| Descargar certificado · descarga | `completed` | Gestión → `certificate`, con guard documental | Enlace de archivo especializado |
| Ver historial · reloj | Distinto de `draft` | Gestión → `#historial` | Enlace con icono |
| Detalles avanzados · engranaje | `completed` | Gestión → `#detalles-avanzados`. Evidencia según condición. | Enlace con icono |
| Guardar como plantilla · copia | `sourceAvailable` | Gestión → diálogo con nombre obligatorio y descripción opcional | Diálogo normal, campo, validación y botón ocupado |
| Corregir · lápiz | `sent`, `viewed`, `partially_signed` | Gestión → diálogo de fecha y borrador vinculado | Diálogo normal, fecha y pendiente |
| Archivar · archivo | Sin ocultación operativa, en `draft`, `sent`, `viewed`, `partially_signed`, `completed`, `voided` o `expired` | Gestión → diálogo con nota opcional | Diálogo normal con pendiente |
| Desarchivar · restaurar | `operationallyHidden`, incluido historial elegible | Gestión → diálogo de restauración | Diálogo normal con pendiente |
| Cancelar solicitud · prohibición | `sent`, `viewed`, `partially_signed` | Gestión → confirmación con nota opcional y revocación según reglas | Separador, peligro y foco inicial en Cancelar |
| Eliminar definitivamente · papelera | Elegibilidad de servidor, independiente del tab visible | Gestión → confirmación irreversible. Aviso adicional en `completed`. | Separador, peligro, foco inicial en Cancelar y botón ocupado |

Verificar lectura, gestión y denegación, disponibilidad de PDF y modos cerrados/archivados antes de sustituir el menú. Probar borrador, activo, completado, cancelado, expirado, restauración y elegibilidad de eliminación con fixtures autorizados. Las invitaciones, integridad, almacenamiento, identidad, tokens, fechas, evidencia y transiciones siguen a cargo del flujo actual.

## Fase 3 propuesta · cobertura de las 37 páginas

Los prefijos de cada fila se aplican a las variantes de la misma fila. La secuencia prioriza estilos y estados de bajo riesgo. Antes de un cambio que toque comportamiento o permisos, reproducir las variantes pendientes en aislamiento o presentar el resultado de la inspección de fuente que permita cerrarlas.

| Grupo y rutas | Componentes existentes → adaptación visual | Criterios antes de migrar y riesgo |
|---|---|---|
| **Dashboard (1)** · `/admin` | Bienvenida, MetricTile y accesos → alcance, cabecera, tarjetas, avisos y escalas. Mantener accesos y traducción especializados. | Comparar usuarios con/sin acceso a inventario y traducción, vacío y nombres largos. Prueba visual desktop/móvil y consultas estables. Bajo. |
| **Propiedades (3)** · `/admin/propiedades`, `/nueva`, `/[id]/editar` | Inventario, PropiedadRowActions, PropertyCharacteristicsFields y media → filtros flexibles, banda de métricas, campos, badges y diálogo. | Lectura/gestión. Disponible, bajo contrato, cierre, publicación, borrado, vacío y enlace privado. Mantener query y campos condicionales. Probar documento a 768/844 con filas largas, reordenamiento, carga y foco. Medio. |
| **Testimonios (3)** · `/admin/testimonios`, `/nuevo`, `/[id]/editar` | AdminUI, TestimonioRowActions y editor → controles, semántica de visibilidad y nuevo modal con retorno. | Gestión frente a lectura, publicado/oculto/destacado, cancelación sin borrar, móvil y permisos de medios. Prueba explícita de menú → cancelar y del formulario. Medio. |
| **Equipo (5)** · `/admin/equipo`, `/nuevo`, `/[userId]`, `/[userId]/editar`, `/[userId]/perfil-profesional` | TeamMemberMeta, TeamMemberActions y edición profesional → cabecera, estados y campos. Mantener roles y edición del perfil especializados. | Superadministración y denegación, autoedición vs ajena, activo/pendiente/desactivado, confirmación y enlaces de compatibilidad. Verificar edición ajena antes de migrar. Medio–alto. |
| **Perfil (1)** · `/admin/profile` | ProfileForms y PublicProfileStatusBadge → campos, feedback y estados. Mantener foto, combobox, seguridad y datos profesionales. | Perfil permitido, solicitud de visibilidad, requisitos de licencia, pendiente/error y usabilidad en móvil. Probar foco, textos largos y mutaciones solo con fixture. Medio. |
| **Leads (7)** · `/admin/leads`, `/seguimientos`, `/[id]`, `/casos/[id]`, `/[id]/fusionar/[candidateId]`, alias `/admin/lead-groups` y `/[id]` del alias | Directorio, LeadsPagination, expediente, cronología y diálogos → encabezados, filtros, badges, campos y marco de tabla cuando corresponda. Mantener tarjetas persona/caso y fusión. | Lectura/gestión (incluye exportación), ambas clases de expediente, cerrado/no contactar, notas, pendientes y fusión con comparación. Probar alias, paginación, acciones y ancho de identificadores largos. Alto para fusión. |
| **Analytics (4)** · `/admin/analytics`, `/ga4`, `/clarity`, `/vercel` | AnalyticsChartCard, rangos, fuentes y tabla → cabecera, sección, feedback y contenedor desplazable. Mantener gráficos, leyendas, series y cálculos. | Acceso permitido/denegado, proveedor listo/sin datos/error, rango y scroll GA4 sin ensanchar a 768. Medio. |
| **Firmas (9)** · `/admin/signatures`, `/nuevo`, `/[id]`, `/plantillas`, `/plantillas/[id]/usar`, `/gobernanza`, `/gobernanza/gestion`, `/configuracion`, `/isolated-delivery` | Preparación, SignatureDocumentActions, SignatureStepProgress y SignatureDraftEditor → primero estructura, filtros y estados, luego menú y stepper. Mantener detalle, autorización, plantillas y clasificación especializados. El alias y la entrega aislada conservan sus guards. | Matriz de acciones, estados y permisos anterior. Verificar uso de plantillas, configuración y clasificación. Probar stepper Documento → Destinatarios → Campos → Revisar → Enviar sin invitar. Editor: reflujo, rotación/paisaje, escala, drag/resize y equivalencia de coordenadas; overflow interno al 150 % y espacio de paleta de ~239 px a 1440 px son incidencias documentadas de Fase 1. Alto. |
| **Acceso y fallback (4)** · `/admin/login`, `/forgot-password`, `/reset-password`, `/sin-acceso` | Login y recuperación aprobados. Mantener en alcance de regresión. Solo evaluar presentación de acceso denegado tras confirmar permisos. | Sesión, redirects, expiración, denegación y ausencia de estilos de la galería en login. Usar fixture y conservar autenticación. Bajo en presentación de fallback, alto en contratos protegidos. |

El plan de Fase 3 cubre las vistas y su composición. La corrección del contenedor del editor, la validación física y ajustes de accesibilidad que requieran una auditoría especializada se reservan para aprobación y la fase correspondiente.

## Pruebas, evidencia y límites de Fase 2

- **Responsive.** 11 tamaños entre 1920 × 1080 y 360 × 800, incluidos 844 × 390 de paisaje y 768 × 1024. La galería conservó el ancho del documento. En Chromium, el zoom nativo de 100, 125, 150 y 200 % produjo anchos CSS de 1422, 1138, 948 y 711 px sin desbordamiento. El último elemento del menú de Firmas quedó visible tras pulsar Fin en los cuatro niveles.
- **Accesibilidad.** Los 14 casos de galería pasaron en los perfiles Chromium de escritorio y móvil. Incluyen asociación de ayuda/error, controles nativos, menú con teclado, cancelación y retorno de foco, catálogo de acciones, enlaces de sección, stepper y movimiento reducido. axe pasó en galería, menú abierto y confirmación. Se toma [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) como objetivo y se usan los patrones [menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) y [diálogo modal](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).
- **Exclusión de producción.** `next build` con la bandera habilitada generó metadatos de prerender con estado 404. El HTML y payload RSC carecen de contenido de galería y el marcador del catálogo tampoco aparece en los chunks de servidor ni navegador. La política de ejecución bloqueó el arranque local con `next start`. El caso HTTP queda pendiente y el caso del artefacto pasó.
- **Regresión de Admin 2.1.** Pasaron siete casos de login y cinco de navegación. El caso de cierre del cajón y retorno de foco mostró un fallo intermitente en la corrida conjunta y pasó al repetirlo en aislamiento. Los archivos de dicho caso y su shell coinciden con el baseline. En las pruebas de módulos pasaron 27 de 28. La única aserción fallida exige una llamada literal a `getAdminSession()` en Dashboard. El test y `app/admin/page.tsx` coinciden byte por byte con `c67ab476`.
- **Evidencia.** Las 21 capturas y el vídeo de aproximadamente 34 s proceden de la galería real en localhost. Se guardan fuera del repositorio. Las referencias originales del propietario permanecen en su ubicación. [Lámina de capturas](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase2/capturas.png) · [Grabación de interacciones](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-phase2/interacciones-admin22.mp4)
- En Fase 1 siguen pendientes permisos restringidos, variantes cerradas/archivadas de Firmas, fusión de Leads, uso de plantillas, edición profesional ajena, pantalla de acceso denegado, PDF rotados y en paisaje, arrastre táctil y validación con lector de pantalla y dispositivos físicos. El catálogo de demostración documenta alcance visual. La validación de estas variantes se hace antes de migrar su componente real.

La revisión de esta fase habilita la evaluación visual de la base. La migración requiere autorización expresa.

## Fase 3.0 · congelación provisional

La referencia visual autorizada es el commit local `3c27fc78`. La valoración preliminar del propietario fue 9,5/10. La congelación establece la base del piloto de Propiedades. La siguiente migración requiere otra aprobación.

| Estable para adopción | Ajuste permitido durante la integración |
|---|---|
| Paleta azul, marino y oro, tonos semánticos, texto, escala tipográfica y de espacios, radios, superficies, sombras, iconos Lucide, foco y movimiento reducido en AdminDesign.module.css | Ajustar la composición local al ancho y al contenido real. Un cambio de token compartido exige un defecto reproducible, revisión de los demás consumidores y prueba de galería. |
| Botones y campos nativos, búsqueda, filtros GET, métricas agrupadas, estados con etiqueta, alertas, tablas y listas adaptables | Conservar nombres, valores, permisos, unidades y semántica del módulo. Elegir filas adaptables cuando el registro incluye imagen y acciones. |
| Pestañas, menú de acciones, confirmación con retorno de foco, stepper y progreso | Mantener los estados, destinos y condiciones del dominio. Ajustar solo el contenedor o la composición que lo requiera. |

Los límites entre presentación y comportamiento se comprueban con la misma ruta, identidad, datos ficticios y tamaño de ventana antes y después. Probar los controles especializados por separado antes de extender un patrón a otro módulo.

## Fase 3.1 · piloto de Propiedades

El piloto aplica la base congelada en `c72706e` a las tres páginas existentes de Propiedades. La rama local es `codex/boriki-admin-2-2-design-system`. El commit intermedio `464343a` añadió seis líneas de evidencia sobre la galería. Los tokens, el shell, las acciones de servidor y las consultas conservaron su implementación.

| Ruta y permiso | Diseño adoptado | Contrato preservado y verificación |
|---|---|---|
| `/admin/propiedades` · lectura, acciones de gestión según permiso | Encabezado, migas, cuatro métricas, campos, filtros GET, registros con miniatura, menú de fila, diálogos, vacío, carga y error con reintento. | Las métricas usan el inventario completo. La búsqueda, los filtros de estado, tipo y destacado, los enlaces y el orden de creación existente conservan su significado. El inventario carece de paginador y selector de orden. Se probaron los filtros combinados y los permisos de lectura, gestión y acceso denegado. |
| `/admin/propiedades/nueva` · gestión | Encabezado, secciones, campos, etiquetas y acciones del formulario existente. | Alta y recarga en PGlite. Se verificaron el cambio de tipo, los campos condicionales y la distinción entre vacío y cero confirmado. La unidad depende del valor de medida. El selector multimedia admite varios archivos. |
| `/admin/propiedades/[id]/editar` · gestión | Formulario, secciones, controles e indicadores multimedia con los mismos criterios de alta. | Edición, conservación de información histórica y rechazo de guardados obsoletos. Se probó el orden de imágenes y la portada mediante carga simulada y una sesión nueva. |

**Componentes y excepciones.** El layout limita `AdminDesignScope` y la hoja de estilos del piloto al módulo. Se reutilizan `AdminPageHeader`, `AdminMetricGroup`, `AdminMetricCard`, `AdminField`, `AdminButton`, `AdminActionsMenu` y `AdminDialog`. La confirmación de borrado enfoca **Cancelar** y devuelve el foco a las acciones de la fila. El cambio de estado usa un selector nativo en su propio diálogo. Las características dinámicas, el orden de imágenes, la selección de portada y los flujos de publicación conservan sus componentes de dominio. Los enlaces a la ficha pública, contactos, brochure y visita privada se revisaron en código. Sus flujos externos quedan fuera de esta ejecución.

**Corrección compartida.** En `MediaDropZone` el selector nativo de archivos tenía un control interactivo como ancestro. Se separó el input del disparador y se le dio nombre accesible. La prueba de teclado abre el selector, verifica selección múltiple en Propiedades y simple en Testimonios y comprueba el foco al cancelar. Es la única corrección compartida fuera del módulo. El icono que distingue imagen y vídeo tiene rol de imagen y nombre accesible.

### Resultados y alcance de las pruebas

| Comprobación | Evidencia |
|---|---|
| Aislamiento y persistencia | Rutas reales con sesiones de prueba y PGlite local. Inventarios vacío, con un registro y con 53 registros ficticios, títulos largos, los cinco estados y fotos presentes o ausentes. Alta, edición, estado, destacado y borrado confirmado persistieron al volver a consultar. La subida multimedia interceptó la petición y devolvió recursos locales. |
| Pruebas enfocadas | 33 pruebas de contratos y 7 casos distintos de Playwright de Propiedades pasaron. La galería registró 21 casos aprobados y uno omitido por diseño. Un intento inicial de navegador agotó el tiempo durante el arranque en frío y pasó al repetirlo con el servidor listo. |
| Accesibilidad | axe no detectó infracciones en el ámbito analizado de inventario, alta, edición y diálogo de borrado. Se verificaron selección de archivos por teclado, apertura del menú, tecla Fin, Escape y retorno del foco. |
| Reflujo y navegación | Inventario, alta y edición conservaron el ancho del documento en 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 768 × 1024, 390 × 844, 360 × 800 y 844 × 390. En tableta los filtros forman dos columnas. En móvil siguen visibles y las filas redistribuyen precio y acciones. La ruta real marca Propiedades como sección activa. El inventario pasó con zoom Chromium de 100, 125, 150 y 200 %. |
| Recuperación | Se observó el indicador de carga. Un fallo de lectura inducido en el entorno aislado mostró el estado de error y **Reintentar** recuperó los registros. |
| Herramientas y exclusión | TypeScript y compilación de producción correctos, 65/65 páginas generadas. ESLint sin errores y con tres advertencias previas ajenas al piloto. El servidor local del build devolvió HTTP 404 tanto para `/admin-design-system-preview` como para `?vista=inventario`, con la bandera de galería habilitada. Esta comprobación completa la verificación HTTP pendiente del informe anterior. |

**Revisión visual.** Abrir el [inventario local](http://127.0.0.1:3131/admin/propiedades) en la sesión de revisión del fixture. Las capturas muestran la aplicación con datos ficticios. En la comparación, ambas vistas tienen 53 registros y el indicador de disponibles difiere en uno entre tomas. [Comparación antes/después](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-pilot31/comparacion.jpg) · [Lámina de inventario, diálogo, edición y multimedia](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-pilot31/revision.jpg).

**Límites.** Quedan pendientes la aceptación visual y funcional del propietario, la validación física y el lector de pantalla. Continúan registrados la aserción previa de Dashboard y el comportamiento intermitente del cajón móvil. La cobertura de medios alcanza el selector, la presentación y la persistencia local del orden y la portada. El servicio real de almacenamiento y el envío de notificaciones quedaron sin ejercitar.

### Secuencia aprobada y lista de migración

La tabla histórica de módulos describe cobertura. El orden de ejecución aprobado es el siguiente.

| Fase | Alcance |
|---|---|
| 3.0 | Congelación provisional del sistema de diseño |
| 3.1 | Propiedades |
| 3.2 | Dashboard |
| 3.3 | Lead 360 |
| 3.4 | Borikí Sign |
| 3.5 | Testimonios |
| 3.6 | Analytics |
| 3.7 | Equipo, Mi perfil y páginas administrativas restantes |
| 3.8 | Auditoría integral y verificación de regresiones |
| 3.9 | Aprobación final y preparación de la publicación en producción |

Al migrar cada módulo autorizado se seguirá esta lista.

1. Registrar rutas reales, permisos, estados, destinos y controles especializados. Capturar la línea base con datos ficticios.
2. Aplicar los componentes congelados dentro del módulo. Mantener el contrato de cada campo, acción y consulta.
3. Verificar persistencia con una lectura nueva, permisos de lectura y gestión, teclado y foco, estados de error y reflujo. Comprobar los demás consumidores de cualquier componente compartido que cambie.
4. Comparar la misma ruta y resolución, identificar diferencias de los datos de prueba, documentar lo pendiente y entregar el commit local para revisión del propietario.

### Aceptación de 3.0 y ajuste final de 3.1

El propietario aprobó la congelación y la migración de Propiedades con un ajuste en «Destacada». En la miniatura móvil de 80 px, el icono, el texto y el relleno dejaban la última letra en una segunda línea. Se redujeron el relleno horizontal y el espacio entre icono y texto del distintivo superpuesto, manteniendo la tipografía y la estrella de 12 px. En el inventario real con datos ficticios, el distintivo mide 74,125 px y ocupa una línea dentro de la miniatura a 360, 390, 412, 768 y 1440 px, sin desbordamiento del documento. [Captura móvil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-dashboard32/destacada.png).

El ajuste quedó en el commit local `90b68ac`. Se conserva el dorado y la regla solo afecta al distintivo sobre la miniatura del inventario.

## Fase 3.2 · Dashboard

**Alcance.** La única ruta migrada es `/admin`. La página original de Admin 2.1 ya reunía bienvenida personalizada, acciones, inventario, accesos rápidos y consumo de traducciones. Se conservan su orden y sus condiciones de acceso. El componente de servidor sigue resolviendo el contexto de acceso antes de consultar en paralelo las estadísticas y el consumo autorizados.

| Área | Integración y contrato |
|---|---|
| Bienvenida | `AdminDesignScope`, `AdminPageShell` y `AdminPageHeader` aplican los estilos congelados. Se mantiene el enlace de alta para gestión y el formulario de cierre de sesión con `AdminButton` y la acción existente. |
| Inventario | `AdminMetricCard` asocia nombre y valor mediante `dt` y `dd`. La cuadrícula de cinco indicadores se adapta a tres más dos en tableta y dos más dos más uno en móvil. `getAdminDashboardStats` sigue contando vendidas y rentadas como cerradas. |
| Accesos | `ToolLink` conserva los destinos de Propiedades, Firmas, Leads, Testimonios, Analytics, Mi perfil, Equipo y Sitio web según permisos. Cuando falta el panel de traducciones, los accesos aprovechan todo el ancho disponible. |
| Operación | `TranslationUsageStatusPanel` conserva los límites, avisos, barras y contadores. La página omite el panel si la lectura falla. En esta ruta el inventario vacío se representa con cinco ceros. No existe una pantalla propia de carga o de error general de Dashboard. |

La integración se limita a estilos de Dashboard y al uso de componentes existentes. Se retiraron de `app/globals.css` los estilos sustituidos de bienvenida y métricas. Los tokens, las demás primitivas, el acceso, la navegación Adaptive Glass, el pie, las consultas y los servicios mantienen su implementación.

### Verificación local

- **Comparación.** La ruta real en Chromium a 1440 × 900 y 100 % de zoom mostró los mismos títulos, descripciones y valores con la misma cuenta y base de datos ficticia antes y después. Total 53, disponibles 19, bajo contrato 8, cerradas 18 y destacadas 4.
- **Permisos.** Se verificaron la redirección sin sesión, la administración general con datos, la superadministración con ocho accesos y aviso de límite, la lectura de Propiedades sin alta y el usuario sin módulos con Mi perfil y Sitio web. El escenario de lectura incluye un nombre largo. Para reproducir los casos de permisos, iniciar una instancia local desechable con el directorio PGlite generado por `tests/fixtures/seed-property-characteristics.mjs --dashboard`. El archivo `e2e/dashboard-design-system.spec.ts` exige una URL de loopback, el secreto temporal de la sesión de prueba y `E2E_DASHBOARD_FIXTURE=1`.
- **Reflujo.** Se probaron 1920 × 1080, 1440 × 900, 1366 × 768, 1280 × 800, 1024 × 768, 768 × 1024, 844 × 390, 412 × 915, 390 × 844 y 360 × 800. El ancho del documento coincidió con el área visible. El zoom nativo de Chromium a 100, 125, 150 y 200 % produjo anchos de 1422, 1138, 948 y 711 px sin desbordamiento. Otra base local con 10.001 propiedades y el aviso de consumo al 80 % pasó por los diez anchos.
- **Accesibilidad.** axe registró cero infracciones en el contenido analizado de Dashboard con datos, superadministración con límite alcanzado y móvil con aviso. Se comprobó foco visible, activación con Enter del acceso a Propiedades, Escape con retorno al botón del menú y duración de transición cero en accesos con movimiento reducido. Quedan pendientes lector de pantalla, dispositivos físicos y revisión del propietario.
- **Aserción histórica resuelta.** En `c67ab476` la prueba de Dashboard exigía una llamada directa a `getAdminSession()` aunque la página ya delegaba en `getAdminAccessContext()`. La prueba actual comprueba la validación de sesión dentro del contexto, la redirección y las dos condiciones de lectura. Playwright confirmó el comportamiento real con y sin permisos. La prueba específica del cajón pasó al primer intento y el cierre en Dashboard también funcionó. La causa de la intermitencia previa sigue abierta.
- **Resultados.** Pasaron cuatro pruebas de contrato de Dashboard, cuatro casos Playwright con PGlite y el caso dirigido del cajón. El selector inicial de alerta también coincidía con el anunciador de Next.js. Se delimitó al panel Traducciones. TypeScript, build local de producción (65/65) y verificación de diferencias correctos. ESLint registró cero errores y tres advertencias previas en ProfileForms, PropertyShareKit y TeamMemberAvatar. El build local devolvió HTTP 404 en `/admin-design-system-preview`, su variante `?vista=inventario` y `/admin-shell-preview`. Se usaron sesiones y datos locales, sin tráfico de negocio a producción.

**Evidencia para el propietario.** [Comparación a igual escala](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-dashboard32/comparacion.jpg) · [Vistas y permisos](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-dashboard32/vistas.jpg) · [Recorrido de escritorio y móvil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-dashboard32/recorrido.mp4). La fase 3.3 requiere aprobación explícita.

## Fase 3.3 · Lead 360

El propietario aprobó las fases 3.0 a 3.2. El punto de partida de Lead 360 fue `0e10ccc`. Se conservaron la jerarquía directorio → expediente, la distinción entre persona y caso y el acceso directo al trabajo diario. Esta fase adopta los componentes congelados en el ámbito de `app/admin/leads/layout.tsx`. El encabezado, la navegación, Dashboard, Propiedades y los tokens compartidos conservan su implementación aprobada.

### Cobertura de rutas y presentación

| Ruta real | Presentación | Comportamiento específico conservado |
|---|---|---|
| `/admin/leads` | Encabezado, cinco tarjetas, selector de vista, filtros, etiquetas y menú de registro | Directorio operativo o individual, paginación de 25, búsqueda, orden, fuente, estado, propiedad, intervalo y CSV |
| `/admin/leads/[id]` | Resumen, identidad, fuentes, controles CRM y etiquetas accesibles | Aviso de contacto compartido, seis fuentes, cronología, relaciones, formularios originales, documentos protegidos y estado de correos |
| `/admin/leads/seguimientos` | Métricas enlazadas, selector de vista, filtros y acciones rápidas | Urgencia, zona horaria, agrupación independiente de personas y casos, programación y contacto |
| `/admin/leads/casos/[id]` | Encabezado, estado, formularios y acciones del caso | Participantes, funciones, contacto principal, notas individuales y compartidas, formularios enviados y cronología combinada |
| `/admin/leads/[id]/fusionar/[candidateId]` | Comparación, indicadores y confirmación de peligro | Elección de identidad principal, comparación de campos, revisión obligatoria, texto exacto y transacción existente |

Los dos alias históricos `/admin/lead-groups` y `/admin/lead-groups/[id]` redirigieron por HTTP 307 al directorio y al expediente del caso correspondiente. El CSV y la lectura privada de documentos son manejadores HTTP adicionales. Los únicos datos usados en validación procedían del fixture local.

Se reutilizaron `AdminDesignScope`, `AdminPageHeader`, `AdminPageShell`, `AdminMetricCard`, `AdminSectionNav`, `StatusBadge`, `AdminActionsMenu`, `AdminDialog` y los estilos congelados de controles y botones. `LeadBadges` traduce los códigos de dominio a tonos sin sustituir su etiqueta. Nuevo usa información, Activo positivo, En pausa advertencia y No contactar peligro. Cerrado, Archivado y Fusionado usan neutro. Las seis fuentes mantienen sus etiquetas en español y se distinguen del estado del expediente. Los documentos, las relaciones, la paginación, las tarjetas de interacción, el calendario de seguimientos y la revisión de identidad conservan sus componentes o composición especializados.

### Acciones, permisos y confirmaciones

La lectura requiere `leads/view`. Cada acción que guarda cambios exige `leads/manage` en el servidor. Los botones y enlaces conservan su significado. La fusión utiliza una página de confirmación. El CSV utiliza un diálogo nativo compartido.

| Ubicación | Controles y condiciones | Efecto |
|---|---|---|
| Fila del directorio | Ver detalles y menú. Ver detalle (ExternalLink), Enviar correo (Mail, con correo), Llamar (Phone, con teléfono), Ver seguimientos (CalendarClock) | Navegar al expediente o al centro, o delegar al cliente de correo o teléfono. Sin escritura. |
| Directorio y centro | Vista operativa, Mostrar personas individuales, Aplicar filtros, Limpiar, orden y controles de página | Peticiones de lectura que conservan los parámetros pertinentes. Las métricas del centro enlazan al grupo correspondiente. |
| Exportación | Exportar, Cancelar, Cerrar diálogo, Descargar CSV. Disponible en vista operativa con permiso de lectura. | Advierte del contenido de clientes y exporta todas las coincidencias. Límite existente de 5.000. Muestra progreso y error y devuelve el foco al disparador. |
| Persona | Correo, Llamar, Copiar los datos disponibles, Ver propiedad, enlaces a los expedientes relacionados, Seguimientos y Volver al directorio | Lectura y navegación. La vista previa o descarga documental depende de la disponibilidad y del tipo de documento y conserva el control de acceso y la auditoría propios. |
| Controles CRM | Guardar estado, Guardar seguimiento, Guardar nota | Cambia el estado permitido, programa o limpia la fecha, o agrega una nota con autor e historial. |
| Identidad y relaciones | Buscar, Relacionar personas, Actualizar relación, Crear caso compartido, Mantener separadas y revisar o confirmar que es la misma persona | Buscar y abrir la comparación requieren lectura. Guardar relaciones, casos y decisiones requiere gestión. La revisión muestra los candidatos y las decisiones previas. |
| Caso | Abrir Lead 360 individual, Buscar y Añadir, Cambiar función, Hacer contacto principal, Remover del caso, Guardar nota compartida | La edición de miembros respeta el archivo, el miembro principal y el mínimo existente. Remover exige más de dos miembros y un miembro distinto del principal. Las notas del caso y las personales tienen ámbitos distintos. |
| Caso y seguimientos | Actualizar estado o Reabrir caso, Guardar seguimiento o Guardar, Marcar como contactado o Marcar contactado, Limpiar seguimiento, Abrir Caso 360 o Abrir Lead 360 | Se conservan las condiciones de cada registro, incluidas las del caso archivado, las fechas y el origen de las tareas. |
| Comparación | Volver, seleccionar identidad principal, reconocer la revisión, escribir FUSIONAR, Fusionar de forma segura | La última acción consolida identidades y requiere gestión. La identidad secundaria se conserva como alias. La confirmación muestra las consecuencias antes de habilitar el envío. |

### Resultados funcionales

- Las cinco rutas se renderizaron con sesiones de prueba y registros ficticios en PGlite. Pasaron los dos alias, los enlaces de expediente, la búsqueda combinada con fuente y propiedad, el orden alfabético, la vista individual y el CSV real descargado. El archivo incluyó la identidad seleccionada y excluyó la otra. Se comprobaron por separado búsqueda, estado, fuente, propiedad, intervalo y orden, además de la segunda página, la búsqueda sin resultados y la advertencia por filtro no válido.
- La cuenta sin acceso llegó a la página de acceso restringido y obtuvo HTTP 403 en el CSV. Una sesión de lectura descargó el CSV pero su POST real de nota fue rechazado. La recarga confirmó la ausencia de esa nota. El rechazo actual de ese formulario se presenta como error de servidor HTTP 500 en desarrollo. La comprobación de gestión se ejecuta en el servidor y algunos controles son visibles para lectores.
- La cuenta con gestión cambió el estado individual, programó un seguimiento y guardó una nota. Se comprobaron los datos después de recargar. También se guardó una nota compartida y se verificó desde el caso una fecha modificada desde el centro. El fixture incorpora la tabla de actividad que consulta el filtro de propiedad.
- El primer intento de guardar estado en la base aislada detectó SQLSTATE 42P18 en el registro de auditoría. Se tiparon los estados como texto y el identificador de nota como UUID dentro de las dos llamadas existentes a `jsonb_build_object`. Se conservaron claves JSON, valores, transacciones, permisos y semántica de auditoría. El flujo real de guardado y recarga pasó después de esa corrección.
- Se fusionaron dos identidades ficticias desde el formulario. La segunda quedó como identidad principal. Tras recargar y abrir el identificador anterior se recuperaron el mismo expediente, dos notas, el teléfono, el correo, la propiedad y el seguimiento programado. Se comprobaron las seis fuentes en el expediente resultante. Una consulta de solo lectura sobre una copia de la base persistida confirmó cuatro filas de los formularios de registro/perfil/consultas de comprador y vendedor, dos filas de visitas, dos notas y una entrada de correo enviado en la identidad principal. Quedaron cuatro tipos de eventos de gestión (estado, seguimiento, nota y fusión), una auditoría de fusión con instantánea y conteos y el alias de la secundaria. Los contratos aislados adicionales cubren documentos, relaciones, conflictos, idempotencia y reversión.
- Las capturas comparativas de directorio y centro usaron el mismo conjunto, sesión, fecha de observación y viewport. Directorio: identidades **34**, nuevas hoy **0**, últimos siete días **8**, registro prioritario **1**, múltiples interacciones **1**. Centro: vencidos **2**, hoy **0**, próximos siete días **7**, nuevos sin seguimiento **8**, sin actividad reciente **0**. Las capturas posteriores de interacción pueden reflejar otra fecha o escrituras ficticias.
- En las cinco páginas se midió el ancho del documento en 11 tamaños entre 360 y 1920 px, incluido 844 × 390. El ancho se mantuvo dentro del viewport. Chromium aplicó zoom nativo al 100, 125, 150 y 200 % en cada página. Axe comprobó el contenido del módulo a 1440 y 360 px. Se corrigieron los hijos inválidos de la lista de definiciones en el resumen de correos y la comprobación final quedó sin infracciones detectadas. Se verificaron los nombres accesibles, flechas, Fin, Escape, foco inicial de Cancelar y retorno del foco. El control de movimiento reducido se conserva.
- Pasaron **107 pruebas** de contratos, consultas e integración, **3 pruebas Playwright** de rutas y **2 regresiones** del menú y diálogo compartidos. Se volvieron a ejecutar los 11 casos directamente afectados por los ajustes finales. ESLint terminó con cero errores y tres avisos previos de imágenes en otros módulos. Pasaron TypeScript, la compilación de producción y la comprobación de espacios de Git. El servidor local de la compilación devolvió **404** en la galería, su composición integrada y la vista de prueba del shell. La ruta de Leads sin sesión redirigió al login.

### Reproducción y límites

`node tests/fixtures/seed-lead-workspace.mjs` crea una base temporal nueva y devuelve su ruta y los identificadores ficticios. El servidor local de pruebas debe apuntar a esa misma base con el adaptador PGlite del proyecto. La prueba `e2e/lead-workspace.spec.ts` usa `E2E_BASE_URL` de loopback, `E2E_LEAD_WORKSPACE=1`, el secreto exclusivo del fixture y los tres identificadores de la salida del generador. La prueba de fusión se habilita con `E2E_LEAD_MUTATIONS=1` y consume un par por ejecución. Ejecutarla con un solo proyecto Chromium y trabajador por fixture.

La aceptación física del propietario y la prueba con lector de pantalla siguen pendientes. El origen de la intermitencia histórica del cajón móvil sigue abierto. La aserción histórica de Dashboard quedó resuelta en 3.2. El almacenamiento privado, la entrega de correo y los enlaces a aplicaciones de teléfono y correo se validaron por contrato o destino. La evidencia visual procede de rutas locales con datos sintéticos. La siguiente migración en la hoja de ruta es Borikí Sign y requiere autorización expresa.

[Capturas a resolución original y recorrido grabado](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-leads33/index.html) · [Comparación de directorio y persona](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-leads33/comparacion.png) · [Grabación](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-leads33/recorrido.mp4).


Implementación y pruebas versionadas en el commit local `e8da1fc`.
## Fase 3.4 · Borikí Sign

La implementación local parte de `75edba4`. El commit `5e8c117` integra Firmas con los componentes congelados de Admin 2.2. Las comparaciones se hicieron en rutas reales con PGlite, PDFs ficticios, almacenamiento en disco y entrega simulada. La cuenta de lectura, la de gestión y la cuenta sin acceso son identidades de prueba.

### Cobertura por ruta

| Ruta bajo `/admin/signatures` | Elementos verificados | Integración o excepción |
|---|---|---|
| Inventario | Búsqueda, estado, cinco vistas, filas, progreso, última actividad, expiración, entrega, vacío y Acciones | Encabezado, filtros, botones, insignias y menú compartidos. Las cifras corresponden a cada solicitud. |
| `/nuevo` | PDF, tipo documental, destinatarios vinculados, fecha y firma final del corredor cuando procede | Primer paso, controles y foco de carga. El servicio valida el documento original. |
| `/[id]` | Borrador, participantes, grupos, campos, validación, envío, seguimiento y descargas según estado | Se conservan el resumen de ruta, el editor y su preflight. Los destinos internos enlazan preparación, resumen, destinatarios, datos históricos disponibles y evidencia. |
| `/plantillas` | Búsqueda, estado, uso y gestión de las plantillas autorizadas | Tarjetas y controles del sistema. |
| `/plantillas/[id]/usar` | Título, vencimiento en hora de Puerto Rico, participantes nuevos y corredor cuando se requiere | Reutiliza la estructura aprobada del documento. La plantilla solicita identidades nuevas. |
| `/gobernanza` | Estado operativo, autorización y recuperación | Presentación compartida con sus comprobaciones especializadas. |
| `/gobernanza/gestion` | Lista, descripción, alcance, alta y controles condicionales de clasificación | Se conservan la elegibilidad y las aprobaciones existentes. |
| `/configuracion` | Redirección al inventario para la cuenta de la muestra | Se mantiene el comportamiento de compatibilidad. |
| `/isolated-delivery` | Entrega de prueba en desarrollo | Acceso limitado por entorno, transporte local y superadministrador. |

### Acciones, permisos y confirmaciones

El inventario sólo ofrece el menú a quienes tienen gestión de Firmas. Un usuario de lectura pudo consultar solicitudes y abrir el PDF original autorizado. Una cuenta sin acceso llegó a `/admin/sin-acceso` y recibió HTTP 404 al solicitar el mismo PDF. Cada descarga conserva su autorización de servidor. Los endpoints, las acciones de servidor y la política de elegibilidad permanecen en sus archivos originales.

| Acción | Condición de presentación | Destino o confirmación |
|---|---|---|
| Editar | Borrador | Preparación del expediente |
| Ver | Estado distinto de borrador | Resumen |
| Reenviar o recordar | Enviado, visto o firmado parcialmente | Destinatarios y sus controles de invitación |
| Descargar PDF original | Fuente disponible | Descarga protegida `source` |
| Descargar PDF firmado | Completado | Descarga protegida `final` |
| Descargar certificado | Completado | Descarga protegida `certificate` |
| Ver historial | Estado distinto de borrador | Expediente y datos históricos disponibles en su resumen |
| Detalles avanzados | Completado | Enlace a la evidencia técnica protegida |
| Guardar como plantilla | Fuente disponible | Diálogo con nombre obligatorio y descripción opcional |
| Corregir | Enviado, visto o firmado parcialmente | Diálogo de fecha para preparar la corrección |
| Archivar | Solicitud visible y estado archivable | Diálogo con nota opcional. Conserva el estado de firma. |
| Desarchivar | Oculta operativamente | Diálogo de restauración |
| Cancelar solicitud | Enviado, visto o firmado parcialmente | Confirmación destructiva con nota opcional |
| Eliminar definitivamente | Elegibilidad calculada por el servidor | Confirmación explícita con el título de la solicitud y alternativa de cancelar |

El panel reutiliza `AdminActionsMenu`, `AdminMenuItem`, `AdminDialog`, `AdminStepper`, `StatusBadge`, la cabecera y los controles de Admin 2.2. La tecla Escape devuelve el foco al disparador incluso cuando el elemento elegido ha desaparecido. Las cinco etapas siguen siendo Documento, Destinatarios, Campos, Revisar y Enviar. La paleta, la superficie PDF, los gestos y las propiedades conservan su implementación especializada. Los estilos se limitan a Firmas.

### Editor e integridad

| Medición | Antes | Después |
|---|---:|---:|
| Espacio bajo el visor en escritorio, 1440 × 900 y ajuste de página | 211 px | 1 px |
| Exceso de ancho del documento a zoom interno del 150 %, escritorio de 1440 px | 126 px | 0 px |
| Exceso de ancho del documento a zoom interno del 150 %, tableta de 768 px | 190 px | 0 px |
| Exceso de ancho del documento a zoom interno del 150 %, móvil de 390 px | 179 px | 0 px |

El nuevo límite de ancho pertenece a la cuadrícula y al contenedor desplazable del visor. A 390 px, el PDF mantiene 187 px de recorrido horizontal interno al 150 %. En escritorio la paleta tiene desplazamiento propio cuando supera la altura disponible. En tabletas y móviles los paneles se apilan, por lo que la altura de los controles bajo el visor forma parte de la composición.

Se conservaron los siete campos del punto de control con sus identificadores, página, destinatario, geometría de página y rectángulo normalizado. En un PDF adicional de tres páginas se comprobaron formatos de 612 × 792, 792 × 612 y 612 × 792 con rotación de 90°. A ajuste, 75 %, 100 %, 125 % y 150 %, el error máximo entre la posición renderizada y la normalizada fue inferior a 0,015 px CSS en las quince combinaciones. El hash SHA-256 de la descarga original coincidió con el persistido. En un borrador independiente se movió y redimensionó un campo, se cambió su destinatario y se movió mediante emulación táctil. Las nuevas dimensiones, posición y asignación persistieron al recargar.

### Diagnóstico del borrado y comprobaciones de diseño

La primera prueba de eliminación devolvió PostgreSQL `42P01`. A la instantánea inicial le faltaban `signature_document_deletion_events` y `signature_test_cleanup_events`. La operación se revirtió y dejó el borrador visible. Una segunda instantánea permitía la eliminación directa, pero conservaba una versión anterior de los controles de archivado y rechazaba el segundo ciclo. La instantánea local preexistente `isolated-pglite-deletefix` tiene los comprobantes y los controles de ciclos repetibles. En una copia desechable pasaron la eliminación directa y archivar → restaurar → volver a archivar → eliminar. La comprobación adicional de gobernanza confirmó la ausencia del registro tras recargar. Se usaron las mismas acciones de servidor que en la fase 3.3.

El inventario, la carga, el editor, el seguimiento, las plantillas, su reutilización, las clasificaciones, el soporte, la redirección, la entrega aislada y el inventario vacío se midieron entre 360 y 1920 px, incluyendo 844 × 390. Las once vistas se mantuvieron dentro del ancho de página en los doce tamaños examinados. Chromium verificó zoom nativo del 100 %, 125 %, 150 % y 200 % en inventario, edición y clasificaciones. Axe no encontró incidencias WCAG A/AA en las cinco muestras de contenido examinadas. Las comprobaciones en dispositivo físico, con lector de pantalla y la causa de la intermitencia histórica del drawer siguen pendientes. El control de lectura de Lead 360 y la revisión global del Dashboard conservan el estado documentado en sus fases.

### Evidencia de aceptación de la fase 3.4

La comparación final emparejó nueve filas con el mismo título y las mismas cifras de progreso, actividad, vencimiento y entrega. En los tres borradores históricos se comprobaron los siete rectángulos renderizados contra sus coordenadas persistidas. El error máximo fue 0,0141 px CSS. En las rutas reales se abrieron menús de borrador, activo, cancelado, archivado y completado. Las condiciones de visto, parcialmente firmado y expirado se comprobaron también por contrato. Los diálogos conservaron la confirmación explícita y la devolución de foco.

La prueba aislada completó consentimiento, campo de firma, cierre, generación de PDF y certificado y verificación de la cadena de eventos. Ambos artefactos se descargaron por sus rutas administrativas con HTTP 200 y coincidieron con sus hashes persistidos. La reutilización de una plantilla conservó grupos, campos y firma final del corredor y requirió destinatarios nuevos. Los 76 contratos iniciales, los 14 de gobernanza y eliminación y los 17 del firmante pasaron. Playwright verificó el flujo de preparación, las plantillas, la eliminación y el reflujo del editor. La simulación de entrega se mantuvo local.

El build de producción local compiló correctamente. Las dos composiciones de la galería y la vista previa del shell devolvieron HTTP 404. La entrega aislada redirigió al login sin sesión y devolvió HTTP 404 con sesión de prueba y PGlite disponible bajo el build local. TypeScript pasó. ESLint registró tres avisos previos de imágenes en archivos ajenos a Firmas y cero errores.

El paquete local de revisión se encuentra en el directorio de evidencias de este chat, bajo `boriki-sign34/index.html`. Incluye las capturas a resolución completa, `comparacion.jpg`, el vídeo de interacción de 29 segundos `interaccion.webm` y el recorrido ampliado `recorrido.webm`. Las imágenes muestran datos ficticios. La revisión física del propietario y con lector de pantalla sigue pendiente.
La ejecución final de las dos pruebas móviles de gobernanza pasó a 360, 390 y 412 px. Se precisaron el nombre accesible del enlace Dashboard y la medición de controles visibles para excluir el drawer cerrado e inerte. La causa histórica de la intermitencia del drawer sigue abierta.

## Fase 3.5 · Testimonios

El propietario aprobó técnicamente Firmas con su aceptación visual pendiente. La migración de Testimonios parte de `0e8717c`. La implementación y la regresión del foco quedaron guardadas en `e09b54f`.

| Ruta administrativa | Acceso | Cobertura y componentes |
|---|---|---|
| `/admin/testimonios` | Lectura o gestión | Inventario, filtro Compradores/Vendedores, cuatro métricas del conjunto filtrado, autor, ubicación, texto, imagen o inicial, tipo, visibilidad, destacado y orden. Usa AdminDesignScope, AdminPageHeader, AdminMetricCard, StatusBadge, menú compartido, EmptyState y AdminAlert. El orden sigue siendo `orden ASC, created_at DESC`. El único filtro es el tipo. |
| `/admin/testimonios/nuevo` | Gestión | AdminPageShell, AdminPageHeader, AdminField y AdminButton. Conserva el siguiente orden sugerido por el servidor, visibilidad y destacado, selector de una imagen y validación del servidor. |
| `/admin/testimonios/[id]/editar` | Gestión | Los mismos campos con los valores persistidos, controles de foto y publicación y enlace al sitio. Se conserva TranslationAdminPanel con su configuración editorial original. El encabezado «Contenido del testimonio» diferencia esta sección de la región de traducción. |

**Acciones.** Nuevo testimonio navega al alta. Editar abre la ficha desde la fila o desde el menú. Publicar en el website / Ocultar del website invierte la visibilidad actual. Marcar como destacado / Quitar destacado invierte la prioridad editorial. Eliminar, separado del resto, requiere confirmación y sigue enviando `BORRAR` al servidor. La cuenta de lectura consultó el inventario sin controles de gestión. La cuenta sin acceso fue redirigida. Una sesión que perdió gestión con el formulario o el diálogo ya abierto recibió una denegación del servidor al guardar y al borrar. En desarrollo ambas respuestas fueron HTTP 500 y el registro permaneció intacto tras recargar. Se conservaron las acciones y las reglas de autorización existentes.

**Regresión histórica.** El elemento del menú desaparecía al abrir la confirmación y el diálogo perdía la referencia de retorno. Ahora usa el disparador de la fila como destino explícito y Cancelar como foco inicial. Playwright recorrió por teclado Editar → disparador → Eliminar → diálogo, comprobó la contención de Tab, cerró con Cancelar y con Escape, y verificó el foco y el registro tras recargar. Pasó en escritorio y móvil. La eliminación confirmada llevó el foco al filtro superviviente. Se comprobó también el cierre del menú al pulsar fuera y su colocación en el viewport de 360 px.

**Funcional.** Se usaron las tres rutas reales, sesiones ficticias y una copia local de PGlite con tablas de prueba. Se comprobó tras recarga el alta, edición, orden, cambios de publicación y destacado en ambos sentidos, filtro individual y eliminación. El filtro Vendedores se verificó también con cero coincidencias. Se conservó MediaDropZone. Se ejercitaron la apertura por teclado del selector nativo, selección simple, rechazo de formato, vista previa, incorporación y retirada de la imagen. El transporte de archivo y sus bytes servidos fueron simulados localmente. El valor de la foto sí se persistió en PGlite y el inventario renderizó la miniatura. La validación de nombre en blanco se ejercitó mediante el formulario real.

**Presentación y accesibilidad.** El inventario original y el migrado muestran los mismos tres registros con iguales permisos, zoom y viewport de 1440 × 900. Las cuatro métricas coinciden (3 en total, 2 publicados, 1 destacado y 0 con imagen). Se midieron las tres rutas en diez viewports de 360 a 1920 px, incluyendo 844 × 390, sin desbordamiento horizontal del documento. Chromium mantuvo el ancho correcto al 100 %, 125 %, 150 % y 200 % en inventario, alta y edición. Axe verificó el ámbito de Testimonios en inventario, alta y edición, y por separado el diálogo. Se corrigió el hallazgo de regiones homónimas en edición y se comprobó de nuevo a 360 y 1440 px. Se probó el menú con movimiento reducido.

**Validación técnica.** Pasaron 38 contratos focalizados de administración e integración editorial y las dos ejecuciones Playwright de la regresión del foco. Pasaron TypeScript por separado, el build local de producción y la comprobación de espacios de Git. ESLint terminó con cero errores y tres avisos anteriores en archivos ajenos al módulo. Las dos vistas de galería y la vista previa del shell devolvieron HTTP 404. La entrega aislada redirigió al login sin sesión y devolvió HTTP 404 con sesión ficticia. La implementación de los componentes compartidos, los módulos aprobados y el sitio público permanecieron intactos.

**Evidencia y continuidad.** El directorio local de evidencias de este chat contiene `boriki-test35/index.html`, capturas completas, `comparacion.jpg` e `interaccion.webm`. Los resultados de ejecución están en `%TEMP%/boriki-test35` (contratos, foco, visual, zoom, permisos, persistencia, multimedia y build). La evidencia usa datos ficticios. Permanecen pendientes la revisión visual del propietario, dispositivos físicos y lector de pantalla. Se arrastran la intermitencia histórica del drawer, la presentación de controles de lectura y el HTTP 500 de Lead 360, las observaciones menores de Dashboard reservadas para 3.8 y la aceptación visual de Firmas. La próxima fase del plan es 3.6, sujeta a autorización.

## Fase 3.6 · Analytics

El propietario aprobó las direcciones visuales y las implementaciones técnicas de Firmas y Testimonios. Continúan sus requisitos de aceptación física, lector de pantalla y revisión final. La migración de Analytics parte de `2cd64ab`.

| Ruta bajo /admin/analytics | Informes y controles conservados | Integración de presentación |
|---|---|---|
| Resumen | Visitantes, páginas vistas, conversiones y sesiones activas de GA4, salud y enlaces de los proveedores, actualización manual y enlace a Leads según acceso. | AdminDesignScope, AdminPageHeader, AdminMetricGroup y AdminMetricCard. Se conservan los iconos y la identidad de cada proveedor. |
| /ga4 | Seis indicadores, actividad en tiempo real, embudo, páginas, fuentes, dispositivos, eventos y rendimiento por propiedad. Rangos Hoy, 7, 30 y 90 días. Actualización manual o automática a 30, 60 o 120 segundos. | AdminSectionNav, enlaces con aria-current, controles compartidos, regiones de gráfico con nombre, tabla de propiedades con cabeceras de columna y región desplazable por teclado. |
| /clarity | Ocho indicadores de tráfico y comportamiento, páginas, señales de interacción, dispositivos y fuentes. Conserva la ventana efectiva de los últimos tres días y la actualización aproximada cada doce horas. | Misma base de encabezado y métricas. Se conserva la explicación de la disponibilidad de Clarity y su control de actualización desactivado. |
| /vercel | Visitantes, páginas vistas, disponibilidad del tiempo real y eventos. Rutas, referidos, dispositivos, eventos y aviso del proveedor. Actualización manual. | Misma base de encabezado, métricas y controles. Se conserva el valor N/A para tiempo real. |

**Componentes especializados.** Recharts mantiene barras horizontales y verticales, anillos, ejes, leyendas y tooltips. El componente de línea existe en el repositorio pero estas rutas no lo montan. El embudo conserva su propia escala y tasas. La tabla mantiene siete columnas, ordenación por cabecera, selección de propiedad y desglose anunciado; por debajo de 768 px ya existía una presentación por fichas. Las páginas no implementan exportación, paginación ni fechas personalizadas. No se tocaron proveedores, consultas, cachés, normalización ni instrumentación pública.

**Comparación reproducible.** Se renderizaron las rutas de ambos commits con la misma cuenta ficticia, sesión PGlite, intervalo de 30 días, viewport de 1440 × 900 y zoom del 100 %. En una copia de prueba fuera del repositorio se sustituyó el cliente de GA4 por respuestas deterministas. La aplicación siguió transformando esas respuestas con su adaptador habitual. Coincidieron los 22 pares etiqueta/valor (4 + 6 + 8 + 4), las tres filas del fixture histórico de propiedades y los ejes, leyendas y valores de tooltip de los siete gráficos de GA4. El resumen mostró 4,110 visitantes, 8,220 páginas vistas, 20,550 conversiones y 4,110 sesiones activas. Son cifras de prueba; «última actualización» refleja la hora de cada captura. Se verificaron también respuestas locales pobladas de Clarity y Vercel, incluyendo 23,456,789 páginas vistas y una ruta larga.

**Intervalos y disponibilidad.** Se comprobaron los cuatro enlaces en GA4, conservación del parámetro de prueba y retorno a 30 días con un rango inválido. La prueba del cálculo existente de Vercel con reloj fijo cubrió el cambio de año y el paso del febrero bisiesto a marzo. Se ejercitaron actualización pendiente y completada, valor cero, ausencia de filas, integración sin configurar, fallo de servicio y resultados parciales por una dimensión de distribución no disponible. Sigue vigente la ambigüedad original: conversiones/eventos clave pueden mostrar cero cuando GA4 no responde, y ciertos contadores de Clarity y Vercel pueden mostrar cero a partir de colecciones vacías. Otros indicadores conservan «Pendiente». Las métricas de proveedores distintos no se mezclaron.

**Reflujo, teclado y acceso.** Se midieron las cuatro rutas en diez viewports de 360 a 1920 px, incluyendo 844 × 390. A 768 px, la tabla de 940 px ocupó una región de 668 px y la flecha derecha desplazó 40 px su contenido. El documento conservó el ancho. Se probaron ordenación, selección de fila, tarjetas móviles, rangos y el selector de actualización con etiqueta explícita. En Chromium nativo se verificaron 100 %, 125 %, 150 % y 200 %. Durante el cambio de 150 % a 200 % se detectó un ancho transitorio previo al recálculo de Recharts. La restricción local del gráfico toma el ancho de su contenedor. Se verificó que el gráfico siguiera visible, con ejes y tooltip intactos. Las cuentas de administración y de lectura pudieron consultar los cuatro informes; la de lectura sin Leads no recibió su enlace. Una cuenta sin permiso de Analytics fue redirigida desde los cuatro destinos y la petición anónima fue redirigida al login. Los datos se cargan en servidor; no se añadió ningún endpoint.

**Resultados y evidencia.** Pasaron los 17 contratos de Analytics, rendimiento por propiedad y autenticación GA4 con identidades federadas. Playwright comprobó desplazamiento por teclado, rango, ordenación y selección con permiso de lectura y la anchura de un gráfico real en tres tamaños. Axe se aplicó al ámbito del módulo, incluyendo sus estados con datos ficticios. Pasaron TypeScript, build local de producción y comprobación del diff. ESLint registró tres avisos previos fuera de Analytics y cero errores. En el build local, las galerías devolvieron 404, la entrega aislada devolvió 307 al login sin sesión y 404 con sesión. La ruta GA4 autenticada con el parámetro del fixture respondió 200 con el informe normal y sin las filas del fixture.

El paquete de evidencia del chat se encuentra en `boriki-analytics36/index.html`, con capturas a resolución completa, comparación y grabación de interacción. Los resultados, datos comparados y scripts de prueba se encuentran en `%TEMP%/boriki-analytics36`. Los commits de implementación y verificación inicial son `07a71f6` y `769d358`. Los mocks externos permanecen fuera de la aplicación. Pendientes: revisión del propietario, dispositivos físicos y lector de pantalla, incluida la interpretación de gráficos interactivos. La prueba aislada no verifica datos ni disponibilidad de los servicios en vivo. Se conservan las limitaciones históricas de navegación móvil, Lead 360, las denegaciones HTTP 500 en desarrollo de Testimonios y los ajustes menores de Dashboard reservados para 3.8.

## Fase 3.7 · Equipo, Mi perfil y cierre de cobertura

Base b6192ef. Presentación 7a129e4, navegación tras guardado 8692b54, prueba de teclado 3ce8dac. La presentación de 3.6 queda aprobada por el propietario. Esta fase queda para su revisión.

### Matriz acumulada al 12 de diciembre de 2026

Comparación exacta entre las primeras 37 filas de la auditoría y los 37 archivos page.tsx de app/admin. Coinciden también los segmentos dinámicos. Hay 23 vistas migradas en 3.1–3.6, seis en 3.7, cuatro redirecciones, tres interfaces de autenticación conservadas y una herramienta aislada. No hay pantallas administrativas pendientes de clasificación. La columna original conserva los códigos de la auditoría. La matriz consolida los resultados anteriores sin repetir las verificaciones de otros módulos.

Todas las rutas requieren sesión salvo los flujos de autenticación. Super indica superadministración. La clave del módulo indica acceso de lectura o superior, M indica gestión. Los controles de escritura mantienen sus guardas específicas. R indica alias sin presentación propia, P identifica flujos de acceso preservados y X excluye la entrega aislada del producto publicado. La navegación Adaptive Glass y el pie autenticado son compartidos y se conservan. Las páginas públicas, incluida la firma del destinatario, quedan fuera. /admin-design-system-preview (también ?vista=inventario) y /admin-shell-preview son demostraciones de desarrollo externas al recuento.

| Ruta | Módulo | Original | Fase | Acceso | Base reutilizada | Especialización | Disposición y límite |
|---|---|---|---|---|---|---|---|
| `/admin` | Dashboard | P/C | 3.2 | Sesión, accesos por módulo | Cabecera, métricas, botones | Consumo de traducción y atajos | Aprobada · D |
| `/admin/propiedades` | Propiedades | P/C | 3.1 | properties | Métricas, filtros, menú | Miniaturas y destacadas | Aprobada · G |
| `/admin/propiedades/nueva` | Propiedades | P/C | 3.1 | properties M | Formulario | Características y medios | Aprobada · G |
| `/admin/propiedades/[id]/editar` | Propiedades | P/C | 3.1 | properties M | Formulario | Medios y protección de edición | Aprobada · G |
| `/admin/leads` | Lead 360 | P/C | 3.3 | leads | Métricas, filtros | Directorio canónico y CSV | Aprobada · L |
| `/admin/leads/seguimientos` | Lead 360 | P/C | 3.3 | leads | Filtros y estados | Cola de seguimiento | Aprobada · L |
| `/admin/leads/[id]` | Lead 360 | C y muestra dinámica del directorio | 3.3 | leads | Cabecera y controles | Historial individual | Aprobada · L |
| `/admin/leads/casos/[id]` | Lead 360 | C y muestra dinámica del directorio | 3.3 | leads | Cabecera y controles | Miembros y actividad | Aprobada · L |
| `/admin/leads/[id]/fusionar/[candidateId]` | Lead 360 | C/N | 3.3 | leads, fusión M | Superficies | Comparación y confirmación | Aprobada · L |
| `/admin/lead-groups` | Lead 360 | C | 3.3 | leads | Destino | Alias al directorio | Redirección · R |
| `/admin/lead-groups/[id]` | Lead 360 | C | 3.3 | leads | Destino | Alias a casos | Redirección · R |
| `/admin/signatures` | Firmas | P/C | 3.4 | signatures | Filtros, menú y diálogo | 14 acciones condicionales | Aprobada · F |
| `/admin/signatures/nuevo` | Firmas | P/C | 3.4 | signatures M | Formulario | Clasificación y PDF | Aprobada · F |
| `/admin/signatures/[id]` | Firmas | P/C | 3.4 | signatures M | Pasos y paneles | Editor PDF y seguimiento | Aprobada · F |
| `/admin/signatures/plantillas` | Firmas | P/C | 3.4 | signatures | Controles y vacío | Acciones de plantillas | Aprobada · F |
| `/admin/signatures/plantillas/[id]/usar` | Firmas | C/N | 3.4 | signatures M | Formulario | Uso de plantilla | Aprobada · F |
| `/admin/signatures/gobernanza` | Firmas | P/C | 3.4 | signatures + base admin | Superficies | Gobernanza | Aprobada · F |
| `/admin/signatures/gobernanza/gestion` | Firmas | P/C | 3.4 | Super | Controles | Catálogo y aprobaciones | Aprobada · F |
| `/admin/signatures/configuracion` | Firmas | P/C | 3.4 | signatures | Destino | Alias al inventario | Redirección · R |
| `/admin/signatures/isolated-delivery` | Firmas | C, excluida de producción | 3.4 | Super + entorno aislado | Ninguno | Entrega de prueba | Solo pruebas · X |
| `/admin/testimonios` | Testimonios | P/C | 3.5 | testimonials | Menú, diálogo y estados | Visibilidad, destacado y retorno de foco | Aprobada · T |
| `/admin/testimonios/nuevo` | Testimonios | P/C | 3.5 | testimonials M | Formulario | Medios y edición editorial | Aprobada · T |
| `/admin/testimonios/[id]/editar` | Testimonios | P/C | 3.5 | testimonials M | Formulario | Medios y publicación | Aprobada · T |
| `/admin/analytics` | Analytics | P/C | 3.6 | analytics | Métricas y cabecera | Fuentes del resumen | Aprobada · A |
| `/admin/analytics/ga4` | Analytics | P/C | 3.6 | analytics | Controles y superficies | Recharts y tabla con desplazamiento | Aprobada · A |
| `/admin/analytics/clarity` | Analytics | P/C | 3.6 | analytics | Cabecera y métricas | Clarity | Aprobada · A |
| `/admin/analytics/vercel` | Analytics | P/C | 3.6 | analytics | Cabecera y métricas | Web Analytics | Aprobada · A |
| `/admin/equipo` | Equipo | P/C | 3.7 | Super | Cabecera y badges | Directorio y avatar | Migrada 3.7 · E |
| `/admin/equipo/nuevo` | Equipo | P/C | 3.7 | Super | Controles y alertas | Roles profesionales e invitación | Migrada 3.7 · E |
| `/admin/equipo/[userId]` | Equipo | P/C | 3.7 | Super | Badges, diálogos y alertas | Acceso por módulo, corredor y revisión | Migrada 3.7 · E |
| `/admin/equipo/[userId]/editar` | Equipo | C/N | 3.7 | Super, otro usuario | Destino | Alias a perfil profesional | Redirección · R |
| `/admin/equipo/[userId]/perfil-profesional` | Equipo | C/N | 3.7 | Super | Formulario y alertas | Foto, licencia y editor delegado | Migrada 3.7 · E |
| `/admin/profile` | Mi perfil | P/C | 3.7 | Sesión propia | Cabecera, controles y diálogo | Consentimiento, correo y contraseña | Migrada 3.7 · E |
| `/admin/login` | Acceso | C. Fuera del rediseño | 2.0 | Pública | Glass Ejecutivo | Login | Protegida · P |
| `/admin/forgot-password` | Acceso | C. Fuera del rediseño | Anterior | Pública | Original | Recuperación | Protegida · P |
| `/admin/reset-password` | Acceso | C. Fuera del rediseño | Anterior | Token válido para cambiar | Original | Restablecimiento y configuración | Protegida · P |
| `/admin/sin-acceso` | Acceso | C/N | 3.7 | Sesión | Superficie y botón | Alerta de acceso denegado | Migrada 3.7 · G |

### Acciones y garantías

Se aplicaron AdminDesignScope, AdminPageShell, AdminPageHeader, estilos control y button, StatusBadge, AdminAlert y AdminDialog dentro del ámbito congelado. Sin cambios globales. Se conserva el estado vacío, sin agregar buscador, menú emergente, filtros ni borrado. Cada fila abre su ficha. El avatar de Equipo usa el dorado del sistema sobre azul oscuro porque la sustitución del dorado para texto sobre blanco reducía el contraste. El selector de archivo sigue teniendo un botón de teclado, sin otra parada invisible. Se mantienen RolePicker, ProfilePhotoControl, PasswordField, la licencia condicional, el máximo de dos roles y la distinción entre identidad profesional y permisos.

| Acción | Condición y efecto | Comprobación local |
|---|---|---|
| Añadir miembro → Crear y enviar invitación | Super, alta pendiente, sin promoción a Super | Persistió. Entrega deshabilitada y aviso correcto. Reenviar invitación solo para pendientes, límite de un minuto observado |
| Editar perfil profesional → Guardar cambios | Otra cuenta, desactivada en solo lectura. La propia se deriva a Mi perfil | Alias, destino, biografía tras recarga, validación y aviso |
| Cambiar acceso → Actualizar acceso | Otra cuenta no Super ni desactivada, diálogo | Miembro → Administrador → Miembro, permisos efectivos tras recarga |
| Acceso a módulos | Miembro ajeno, cada selector envía su propia clave | Analytics sin acceso → Ver → Administrar → sin acceso. Mutación enviada con sesión de miembro rechazada sin cambios |
| Desactivar cuenta / Reactivar y enviar invitación | Otra cuenta no Super, según estado, con confirmación | Cancelación, desactivación y retorno a pendiente tras recarga, sin correo real |
| Aprobar perfil / Retirar aprobación | Perfil ajeno pendiente o aprobado, con confirmación | Consentimiento, aprobación, cancelación de deshabilitación propia y retirada |
| Autorizar corredor(a) / Revocar autorización | Otra cuenta no Super, alta exige actividad, rol y licencia | Concesión y revocación verificadas |
| Corredor asignado → Guardar | Miembro ajeno, selección elegible | Asignación y retirada persistentes |
| Mi perfil | Solo cuenta propia | Biografía y correo persistentes, contraseña actual incorrecta rechazada, cambio válido, nueva sesión operativa y anterior redirigida al login |

Los dos formularios activos de Equipo capturaban la excepción de redirect después de persistir. Se trasladó solo la navegación fuera del try/catch en createMemberAction y updateTeamProfessionalProfileAction. Se verificaron created_delivery_failed y professional_updated. Sin cambios de autorización, consultas, políticas ni destinos. El manejador anterior updateMemberProfileAction no está conectado al alias de edición y se conserva. Las consultas de propiedades siguen seleccionando la proyección profesional con aprobación y consentimiento para el listado y el folleto. No se alteraron consumidores públicos ni comunicaciones.

### Validación y evidencia

- Rutas reales locales, cuentas ficticias y PGlite temporal con esquema de prueba, sin servicios externos. Miembro redirigido a /admin desde directorio, alta, ficha y edición. Sin sesión, Equipo y Mi perfil redirigen al login. Autoedición derivada a Mi perfil y desactivación propia ausente.
- Seis vistas en 1920×1080, 1440×900, 1366×768, 1280×800, 1024×768, 768×1024, 844×390, 412×915, 390×844 y 360×800 sin desbordamiento de documento. Nombre extenso verificado a 360. Zoom real de Chromium en cinco vistas de Equipo y perfil al 100/125/150/200 %, ancho útil y documento coincidentes a 1422/1138/948/711 px.
- Axe sin infracciones en el ámbito migrado a 1440 y 360 con movimiento reducido y en la confirmación móvil. Foco inicial en Cancelar, Tab contenido, Escape, clic exterior y retorno al disparador. Archivo inválido rechazado y PNG simulado con vista previa y retirada. No hubo subida a R2 ni entrega real.
- 42 pruebas de contratos e integración y dos ejecuciones Playwright de teclado aprobadas. El primer selector de alerta también encontraba el anunciador de Next y se acotó al contenido principal. ESLint sin errores, tres avisos heredados (dos img y una referencia de PropertyShareKit). Build de producción local correcto. TypeScript independiente aprobado tras terminar el build que regeneraba routes.js durante la primera comprobación concurrente.
- HTTP local de producción: ambas galerías, incluida la composición de inventario, devolvieron 404. Entrega aislada 307 sin sesión y 404 con sesión. GA4 con el parámetro de prueba devolvió el informe normal sin filas ficticias.
- Evidencia en boriki-team37/index.html del directorio de visualizaciones del chat, con comparativa a 1440×900 antes de mutaciones y recorrido.webm. Registros en %TEMP%/boriki-team37 (final, ui, zoom, changes, access, extra, broker, photo, account, last, focus, contracts, http y build). No versionar datos, sesiones ni artefactos.

### Pendientes acumulados para la revisión posterior

- G, general. Aceptación del propietario, dispositivos físicos, lector de pantalla, causa de la intermitencia histórica del drawer y límites históricos de la auditoría. Sin certificación WCAG.
- D, Dashboard. Doble presentación de salida, separación vertical del encabezado, atajos impares y continuidad del fondo en páginas cortas.
- L, Lead 360. Controles de escritura visibles en lectura y HTTP 500 en desarrollo al enviar sin permiso.
- T, Testimonios. HTTP 500 en desarrollo tras revocar permisos aunque se rechaza la mutación. Mantener la corrección de foco.
- F, Firmas. Preservar la cobertura de geometría, aceptación física y tecnologías de apoyo. A y F conservan sus componentes especializados.
- A, Analytics. Ambigüedad entre cero e indisponibilidad, lector de pantalla en gráficos e integración en vivo sin verificar mediante mocks.
- E, Equipo y perfil. Validación física y asistida de permisos, diálogos y foto. El ensayo de foto cubre interfaz y respuesta simulada, sin almacenamiento remoto. Correo real excluido. Severidad media, falso error tras guardar corregido en las rutas activas (work.log frente a changes.log). Verificar antes de reutilizar el manejador antiguo. Severidad media, contraste de iniciales corregido (ui.log frente a final.log). Conservar ambas regresiones en revisión futura.

Sin inicio de 3.8 ni autorización de publicación.

## Fase 3.8 · Auditoría integral y punto de recuperación · 12 de diciembre de 2026

Rama codex/boriki-admin-2-2-design-system. Base local aprobada a03a322, referencia de producción documentada c67ab47. Sin consulta al entorno activo. El inventario de 3.7 sigue siendo la matriz final por ruta. La conciliación de archivos con ambos documentos no encontró altas, bajas ni cambios de clasificación.

| Conjunto | Migradas hasta 3.6 | Migradas 3.7 | Otras | Regresión y fuente |
|---|---:|---:|---:|---|
| Dashboard y Propiedades | 4 | 0 | 0 | Bienvenida, accesos según permiso, sin salida duplicada. Datos, formularios y ciclo de inventario de 3.1/3.2 conservados. |
| Lead 360 | 5 | 0 | 2 | Cinco vistas locales, permisos, nota y CSV. Alias lead-groups intactos. Persistencia y fusión de 3.3 reutilizadas. |
| Borikí Sign | 7 | 0 | 2 | Configuración redirige, entrega de prueba protegida. Sin cambio de editor, rutas de documentos, 14 acciones, invitaciones, validación, hash o auditoría. Pruebas de geometría y ciclo seguro de 3.4 siguen aplicando. |
| Testimonios | 3 | 0 | 0 | Inventario, edición, denegación de borrado y foco. Alta y persistencia según 3.5. |
| Analytics | 4 | 0 | 0 | Resumen, GA4, Clarity y Vercel. Estados, tablas y gráficos con proveedores simulados. |
| Equipo, perfil, acceso denegado | 0 | 6 | 1 | Alias editar. Acceso denegado y zoom de perfil, evidencia 3.7 de diálogo, permisos, guardas de cuenta, perfil delegado y foto simulada. |
| Autenticación | 0 | 0 | 3 | Login correcto e incorrecto, sesión obsoleta rechazada, recuperación y configuración accesibles sin enviar correo. Logout seguido por 307 en /admin. |
| Total | 23 | 6 | 8 | 37 rutas, 4 redirecciones, 3 interfaces de autenticación preservadas y 1 herramienta aislada. Cero sin clasificar. |

### Cambios comprobados

- 630f9ff. Presentación de lectura, rechazo controlado en Leads y Testimonios. Se comprobó la persistencia tras cambiar de sesión entre carga y envío, equivalente a perder gestión para la operación. No se modificaron cuentas ni se sustituyeron los controles del servidor.
- 3a67ebc. Con datos completos a 30 días se conservaron 22/22 indicadores (4 resumen, 6 GA4, 8 Clarity, 4 Vercel). Con datos parciales, dos señales de Clarity sin muestra ya no aparentan ser cero. Sin configuración, los indicadores sin respaldo pasan a Sin configurar. GA4 a 90 días mostró Error de consulta y mantuvo tiempo real 4.110. Hoy preservó ceros explícitos. A siete días se comprobaron 959, 1918, 2877, 3836, 4795 y 4110. No se agregó un estado de carga artificial ni se cambió la actualización. Tabla a 768 px, contenedor de 668, tabla de 940 y desplazamiento interno de 120 sin ensanchar la página. Siete comparaciones de rótulos, leyendas y texto de tooltip disponibles coinciden.
- cd5a3f6. Dashboard limita el espaciado vertical del encabezado a 1,5 rem y extiende el último atajo impar desde 48 rem. Fondo del contenedor solo si contiene el ámbito del sistema. Sin cambios de navegación, pie ni pantallas de acceso.
- d7f9ca6. Espera de hidratación en la prueba del drawer, contratos de disponibilidad y aserción de enlace a Leads que exige la condición real y un solo destino. El registro de incidencias y sus límites se mantiene en la sección 3.8 de la auditoría.

### Validación acumulada

- Node con tsx, 65 archivos del script test y contratos adicionales, 699 aprobadas y una aserción de sintaxis desactualizada de 700, sin omisiones. El grupo afectado pasó 6/6 tras corregirla. Son 700 casos distintos cubiertos por combinación, no una segunda ejecución completa. Se reutilizaron pruebas costosas previas de documentos, propiedades y fusión.
- Playwright inicial, 12 aprobadas, 30 omitidas por habilitación, proyecto o evidencia, dos fallos. La grabación de login agotó el plazo al cerrar el contexto y pasó aislada 1/1. El drawer falló antes de la corrección y pasó 3/3 después. Galería habilitada explícitamente, 19/22, tres omisiones (matriz exclusiva de escritorio y dos HTTP comprobados aparte). En conjunto 33 casos de proyecto aprobados, 11 omitidos de 44. Las repeticiones no suman casos únicos.
- Rutas locales con PGlite y datos ficticios. Dashboard, sin-acceso, cinco páginas de Leads, Testimonios y cuatro de Analytics a 1920, 1440, 1366, 1280, 1152, 1024, 844 × 390, 768, 412, 390 y 360. Cero desbordes del documento en 132 combinaciones. Zoom nativo Chromium con tabs.setZoom/getZoom y verificación de DPR, 100/125/150/200 % en Dashboard, directorio, seguimientos, Testimonios, Analytics y perfil. 24/24 sin desborde.
- Axe en el ámbito data-admin-design a 360 de las doce vistas y en tres informes con valores desplegados, sin infracciones detectadas. Galería, teclado, menú, foco de confirmación, archivo, movimiento reducido y cuenta verificados. No certifica WCAG ni sustituye la experiencia con lector.
- TypeScript, build optimizado y diff --check correctos. ESLint sin errores con tres avisos heredados (G3). HTTP local de producción, 404 anónimo y autenticado para galería, inventario integrado y shell de muestra. isolated-delivery dio 307 sin sesión y 404 con sesión. GA4 autenticado ignoró propertyPerformanceFixture y no incluyó la fila de prueba. visualState de login sigue condicionado a desarrollo en código. Ningún acceso sintético agregado a producción.
- Diferencia acumulada con c67ab47 antes del cierre documental, 132 archivos (73 app, 29 componentes, 3 documentos, 12 e2e, 14 pruebas incluidas muestras, 1 lib). Fuera de los directorios administrativos, pruebas y documentación solo aparecen estilos administrativos del Dashboard y Lead 360 en globals.css y el adaptador de página de administración. Sin cambios de paquetes, esquemas, middleware, políticas, infraestructura, proveedores, páginas públicas, formularios públicos, perfil público, folletos, firma pública o instrumentación. Revisión por diff y contratos, sin recorrido en vivo del sitio.
- Rendimiento. Misma cantidad de archivos JS/CSS bajo static/chunks (66), 2.344.512 bytes en el build 3.7 y 2.346.202 en 3.8 (+1.690 sin comprimir). Es el conjunto del build local, no transferencia por ruta. No se añaden solicitudes para los valores de gráficos, que reutilizan la serie en memoria y agregan filas al DOM. No se amplían consultas, listas ni límites. Sin evidencia de regresión que justifique sustituir Recharts, virtualizar el inventario o alterar el lienzo PDF. Sin medición de campo, CLS o Lighthouse.

### Congelación, evidencia y aceptación

Se recomienda conservar el inventario y los tokens de la sección 3.0. AdminDesignScope, AdminPageShell, AdminPageHeader, métricas, botones, filtros, campos, tablas, estados, menús, diálogos y pasos mantienen su API y escala. Las extensiones se limitan al fondo administrativo, Dashboard y la representación accesible de informes. Se preservan medios, fichas de Lead, editor PDF, flujos de firmas, gráficos, foto y permisos especializados. No se requiere otra biblioteca. La decisión final sigue reservada al propietario.

Punto de recuperación local: %USERPROFILE%/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-audit38/index.html y recorrido.webm. Contiene comparaciones, capturas y referencias a los paquetes anteriores. Registros en %TEMP%/boriki38. Último commit técnico d7f9ca6, cierre documental identificable con git log -1 -- docs/boriki-admin-2-2-design-system.md. Sin pruebas técnicas fallidas abiertas dentro de la muestra. No se ha iniciado 3.9.

**Aceptación pendiente, únicamente con sesión local aislada y datos ficticios.**

1. Windows y Edge. Login y recuperación, Tab y Escape en navegación y cuenta, métricas, filtros y formulario de Propiedades, lectura de Lead, pasos y selección PDF, cancelar en Testimonios, valores y tabla de Analytics, permisos y foto en Equipo/perfil, zoom y salida.
2. Galaxy S22 Ultra y Samsung Internet. Repetir el recorrido con teclado virtual, drawer, rotación, desplazamiento y cierre, objetivos táctiles, PDF ampliado y tabla desplazable. Sin enviar ni guardar. El servidor de prueba estuvo limitado a loopback, sin habilitar acceso físico por red.
3. Narrador o NVDA y TalkBack. En esas vistas comprobar nombres y orden de encabezados, errores, estados y permisos, métrica con valor, descripción y lista de gráfico, controles y destinatario de campo PDF, contención y retorno de foco de menús y diálogos. No había lector conectado a la sesión automatizada. Registrar navegador, dispositivo y cualquier excepción.
4. Antes de liberar, decidir sobre los pendientes manuales y cualquier validación con proveedores reales. PGlite, archivos sintéticos y respuestas locales no validan Neon, R2, correo, traducción ni Analytics en vivo. No hay bloqueo técnico reproducido en la muestra. Requiere autorización expresa para la siguiente fase.

## Fase 3.9 · Candidato de congelación definitiva

RC1 corresponde a 7a35ef2aaf4b59e00747eb32398d28d2ece8458f. Sin modificación de código, tokens, rutas o dependencias en esta fase. Se conserva íntegra la matriz de 37 páginas. La nueva validación técnica pasó 783 casos Node y 36 casos Playwright, con ocho omisiones de proyecto detalladas en la auditoría. La propuesta de congelación continúa pendiente de aceptación visual expresa.

El [expediente de entrega](boriki-admin-2-2-release.md) contiene las puertas de aceptación, las instrucciones locales de revisión, el borrador de PR, los límites de compatibilidad y el procedimiento de reversión. Ninguna operación remota está autorizada.

## Fase 3.9 · RC2 · 12 de diciembre de 2026

Aplicación local `82575f3e072b840943be7be19fb2a65747327455`. El propietario encontró satisfactoria la revisión general de RC1 y solicitó dos correcciones. Se mantienen las primitivas congeladas, las reglas de negocio y los módulos aprobados.

- En Firmas se compactaron grupos y controles de la paleta. El selector nativo presenta primero el nombre y luego el rol, con título completo, color, indicador de firma final y propietario originales. A 100 % las doce herramientas caben sin desplazamiento interno en las cuatro pantallas de escritorio. Se conservan objetivos táctiles de 44 px y desplazamiento cuando la altura es insuficiente.
- En Equipo cada fila sigue siendo un enlace. La cuadrícula alinea identidad, información profesional, rol administrativo y estado. Alternancia discreta, líneas divisorias, ajuste de correo y nombre, foco visible y adaptación a una columna. Se probaron siete cuentas ficticias con y sin licencia.
- La evidencia RC2 incluye comparaciones a 1440, 1366, 768, 390, 360 y zoom 150 %, detalles de cada módulo, selección y adición de Iniciales. El índice de entrega, las pruebas y las puertas constan en [la actualización de lanzamiento](boriki-admin-2-2-release.md#rc2).

## Aprobación definitiva y cierre del desarrollo · 13 de diciembre de 2026

El propietario aprueba el candidato técnico y visual RC2, la auditoría, la paleta de Firmas y el directorio interno. La evaluación independiente comunicada por el propietario fue **9,6/10**, dentro del objetivo de 9,5 a 9,8. Esta valoración corresponde a la revisión visual. Las pruebas operativas conservan su estado propio.

Queda aprobado el **Design System Freeze definitivo** de la aplicación `82575f3e072b840943be7be19fb2a65747327455`, documentada en `6e75bf9a6a5234dbd5545034fda1917bfd0249ff`. Se fijan identidad, colores, tipografía, tokens, superficies, jerarquía, cabeceras con acento dorado, acciones azules, formularios, métricas, menús, diálogos, estados, foco, patrones responsive y componentes especializados. Se mantienen Glass Ejecutivo, navegación horizontal Adaptive Glass con sus puntos de corte, cuenta, drawer móvil sin logo, salida global y pie autenticado. Incluye las doce herramientas y selector de destinatarios, y la alineación, separación y ajuste de texto en Equipo. El mantenimiento posterior requiere control de cambios y regresiones acordes al alcance.

Secuencia original completada y aceptada, sin abrir nuevas fases.

| Fase | Alcance |
|---|---|
| 1 | Auditoría administrativa |
| 2 | Sistema de diseño unificado |
| 2.1 | Refinamiento visual premium |
| 2.2 | Pulido final |
| 3.0 | Congelación provisional |
| 3.1 | Propiedades |
| 3.2 | Dashboard |
| 3.3 | Lead 360 |
| 3.4 | Borikí Sign |
| 3.5 | Testimonios |
| 3.6 | Analytics |
| 3.7 | Equipo, Mi perfil y páginas restantes |
| 3.8 | Auditoría integral y regresiones |
| 3.9 | Aprobación final y preparación de entrega |

La publicación y producción siguen sujetas al [registro operativo](boriki-admin-2-2-release.md#control-de-publicación-rc2). No se crea RC3.
