# Borikí Admin 2.2 — Auditoría y plan del sistema de diseño

**Fase 1 · 4 de diciembre de 2026.** GitHub y Vercel coinciden en el merge c67ab476eb214d93eae10f3b1e28a7a010f5eb30, PR #38, producción 8289414088. El árbol local conserva el commit documental de Admin 2.1 y los archivos ajenos. La sesión autenticada de Microsoft Edge Personal 2 se usó para navegar y medir el panel real.

**Evidencia:** **P** = observación nueva de producción, **C** = código inspeccionado, **A** = prueba aislada con datos ficticios, **I** = inferencia o propuesta, **N** = pendiente. Las fotos de producción son recortes de controles sin datos de registros.

## A. Resumen ejecutivo

La base ya es coherente en Dashboard y Propiedades: superficies claras, jerarquía legible, separación de acciones y metadatos, azul de marca y uso discreto del oro. La inconsistencia se concentra en los filtros, el feedback, los estados y la implementación de menús y confirmaciones. El código ya tiene componentes compartidos suficientes para empezar. No se necesita otra librería.

Dos problemas verificados merecen tratamiento durante la implementación: el ancho intrínseco del inventario de Propiedades desborda el documento a 768 y 844 px, y el diálogo de eliminación de Testimonios pierde el foco al cancelar tras abrirse desde el menú. Firmas tiene variantes especializadas válidas y un menú casi duplicado con el general. Su editor necesita una frontera explícita entre presentación y funcionamiento.

El login Glass Ejecutivo, la cabecera y navegación Adaptive Glass, el menú de cuenta, el cajón móvil sin logo, el pie aprobado, autenticación y autorización son la base. El trabajo propuesto se concentra en el contenido de las rutas autenticadas.

## B. Inventario de rutas

**37 páginas encontradas bajo app/admin.** Los parámetros se muestran entre corchetes. El layout de cada módulo filtra lectura y algunas subrutas exigen además gestión. Equipo y el catálogo de clases tienen controles específicos de superadministración.

| Ruta | Pantalla o propósito | Evidencia |
|---|---|---|
| /admin | Dashboard, inventario resumido, accesos, uso de traducción según acceso. | P/C |
| /admin/propiedades | Inventario y gestión de publicación. | P/C |
| /admin/propiedades/nueva | Alta, características, asociación y medios. | P/C |
| /admin/propiedades/[id]/editar | Gestión de una ficha. No existe pantalla administrativa independiente /propiedades/[id]. | P/C |
| /admin/leads | Directorio unificado de personas y casos. | P/C |
| /admin/leads/seguimientos | Cola operativa y seguimiento de personas o casos. | P/C |
| /admin/leads/[id] | Expediente individual Lead 360. | C y muestra dinámica del directorio |
| /admin/leads/casos/[id] | Expediente de caso, miembros, notas y actividad. | C y muestra dinámica del directorio |
| /admin/leads/[id]/fusionar/[candidateId] | Comparación y confirmación de fusión en dos pasos. | C/N |
| /admin/lead-groups | Alias anterior a /admin/leads. | C |
| /admin/lead-groups/[id] | Alias anterior al expediente de caso. | C |
| /admin/signatures | Inventario, vistas operativas y menú Acciones. | P/C |
| /admin/signatures/nuevo | PDF, clasificación y configuración inicial. | P/C |
| /admin/signatures/[id] | Preparación del borrador o seguimiento del documento. El layout exige gestión. | P/C |
| /admin/signatures/plantillas | Buscar, filtrar y administrar plantillas. | P/C |
| /admin/signatures/plantillas/[id]/usar | Configurar una solicitud a partir de una plantilla habilitada. | C/N |
| /admin/signatures/gobernanza | Estado, soporte, activación, recuperación y controles condicionados. | P/C |
| /admin/signatures/gobernanza/gestion | Catálogo de clases, revisión y aprobación. Superadministración. | P/C |
| /admin/signatures/configuracion | Compatibilidad: redirige a Firmas. | P/C |
| /admin/signatures/isolated-delivery | Herramienta de entrega sintética, protegida por entorno y rol. | C, excluida de producción |
| /admin/testimonios | Inventario, tipo, visibilidad y destacado. | P/C |
| /admin/testimonios/nuevo | Alta editorial y medios. | P/C |
| /admin/testimonios/[id]/editar | Edición editorial, visibilidad y medios. | P/C |
| /admin/analytics | Resumen ejecutivo y fuentes. | P/C |
| /admin/analytics/ga4 | Tráfico, conversiones, embudos y rendimiento por propiedad. | P/C |
| /admin/analytics/clarity | Señales de experiencia. | P/C |
| /admin/analytics/vercel | Web Analytics técnico y estado de fuente. | P/C |
| /admin/equipo | Directorio de cuentas, perfiles y estados. | P/C |
| /admin/equipo/nuevo | Alta e invitación de configuración. | P/C |
| /admin/equipo/[userId] | Identidad, permiso efectivo y acciones de cuenta. | P/C |
| /admin/equipo/[userId]/editar | Alias protegido al perfil profesional de otra cuenta válida. | C/N |
| /admin/equipo/[userId]/perfil-profesional | Editar el perfil profesional ajeno. | C/N |
| /admin/profile | Mi perfil, identidad, correo de acceso y seguridad. | P/C |
| /admin/login | Acceso Glass Ejecutivo. | C. Fuera del rediseño |
| /admin/forgot-password | Solicitud de recuperación. | C. Fuera del rediseño |
| /admin/reset-password | Configurar contraseña con enlace válido. | C. Fuera del rediseño |
| /admin/sin-acceso | Permiso insuficiente. | C/N |

**Enlaces operativos [C].** /admin/signatures/[id]/{source,final,certificate,evidence} y /admin/signatures/[id]/pages/[pageIndex] son descargas o rasterización bajo control documental. /admin/leads/[id]/documents/[source]/[documentId] administra acceso a documentos. /api/admin/leads/export genera CSV. /api/admin/propiedades/[id]/{brochure,private-showing-link} atiende acciones. /api/admin/upload gestiona medios. /api/admin/signatures/drafts y /api/admin/signatures/templates/[id]/instantiate crean documentos. /api/admin/signatures/isolated-sink es del laboratorio. /admin-shell-preview pertenece al fixture de desarrollo. No se abrieron PDF privados ni exportaciones en producción.

## C–D. Hallazgos de cada módulo y controles

| Módulo | Evidencia y oportunidades |
|---|---|
| **Dashboard** | **P/C.** Bienvenida con superficie, etiqueta de sección y CTA, banda de métricas, accesos con icono y panel de traducción. No hay línea de tiempo genérica de actividad en esta vista. Adoptar la jerarquía 24/28 px, sección a 18 px, CTA visible, metadato secundario y vacío con orientación. Mantener la cuadrícula de acceso rápido y sus métricas como composición propia. |
| **Propiedades** | **P/C.** Breadcrumb, cuatro totales, texto de búsqueda y tres selects (estado, tipo, destacado), aplicar/limpiar, miniatura, tipo, estado, precio, interacción y contactos. «Editar» está separado del botón de puntos. Menú real: Ver en sitio, Generar brochure, Enlace privado de visita, Quitar destacado, selector Cambiar estado y Eliminar propiedad. Código alterna Marcar/Quitar destacado y presenta diálogos de enlace/copia, regeneración y eliminación. Extraer escala, filtros, avisos y botones. Mantener el inventario como tarjeta operativa, con variantes de ancho intermedio. |
| **Formularios de Propiedades** | **P/C.** Alta y edición con texto, número, URL, textarea, fecha/hora, select y checkbox. Agrupan datos, origen externo y permisos, traducción, visita/showing y medios. PropertyCharacteristicsFields contiene valores/unidades opcionales, aproximación, revisión histórica y confirmación de cambio de tipo. Galería permite carga y orden. Usar FormSection, campo y feedback compartido. Preservar condiciones, guardado y relaciones con medios. |
| **Leads** | **P/C.** Vista operativa e individual, cinco selects y búsqueda, clasificación, fuente, propiedad, fecha y orden, tarjetas distintas para persona/caso, paginación y vacío/error. Menú observado: Ver detalle, Enviar correo, Llamar, Ver seguimientos. Correo y teléfono son condicionales. Exportar abre diálogo nativo y queda deshabilitado donde no aplica. Compartir filtro, encabezado, estados y paginación donde haya otro consumidor. Conservar CSV y criterios de adquisición. |
| **Lead 360 y seguimientos** | **P/C.** Centro de seguimientos y muestra de expediente real. Código: datos de contacto/copia, propiedad vinculada, fuentes, notas, casos, historial y documentos. Seguimiento con fecha/hora, prioridad y estado. Fusión compara identidades, usa radios de identidad principal y checkbox de confirmación. Base común para fecha, feedback y encabezados. Conservar cronología y semántica del CRM. |
| **Borikí Sign** | **P/C.** Inventario, filtros, vistas, estados de documento y entrega, detalle, Documento, Plantillas, Estado y soporte y Clasificaciones. Campos, rutas, acciones y límites en E. Compartir marco visual, menús y feedback. El visor, las plantillas, el preflight y el envío conservan flujos especializados. |
| **Testimonios** | **P/C.** Cabecera, resumen, select de tipo, filas, medios, alta/edición y vacío. Menú: Editar, Ocultar/Publicar en el website, Quitar/Marcar como destacado y Eliminar. Se abrió la confirmación y se canceló. No se encontró una cola separada de aprobación. Usar variantes compartidas y corregir retorno de foco. Mantener tipo, visibilidad y énfasis como ejes distintos. |
| **Analytics** | **P/C.** Resumen, GA4, Clarity y Vercel. Enlaces de subnavegación/rango, métricas, gráficos, leyendas, fecha de actualización, estados de proveedor y tabla de rendimiento. No se encontró acción de exportación en estas páginas. Compartir cabecera, estado y rango. Conservar gráficos, cálculos, fuentes y contenedor de tabla. |
| **Equipo** | **P/C.** Directorio, alta y detalle, identidad profesional, rol de sistema y ciclo de cuenta. Código de diálogos para Cambiar acceso, Desactivar o Reactivar y Reenviar invitación si está pendiente. Filtro de autoridad depende de rol y cuenta. Compartir badges y formularios. Mantener TeamMemberMeta y sus matrices de autorización. |
| **Mi perfil** | **P/C.** Tres formularios. Código de foto/arrastre, combobox de roles con chips, licencia condicional, canales profesionales y WhatsApp, switch de perfil público con confirmación, correo de acceso y contraseña con mostrar/ocultar. Feedback de campo y pendiente. Compartir estilos y anuncios. Mantener combobox y foto especializados. |

**Familias de interacción [C/P].** Botones primarios/secundarios, enlaces terciarios, iconos, peligro, deshabilitado y pendiente. También hay menú, disclosure, select nativo, combobox múltiple, búsqueda, inputs, textarea, checkbox, radio, switch, fechas, paginación, badges, alertas, modales, confirmaciones, drawer, dropzone, progreso y vacíos. Las vistas de Firmas/Analytics son navegación por enlace con aria-current. Perfil y multimedia muestran trabajo pendiente inline. No se encontró infraestructura compartida de toast ni skeleton ni loading.tsx bajo app/admin. Unificar el tratamiento de patrones repetidos antes de crear nuevas familias.

## E. Borikí Sign — inventario de acciones y editor

### Menú Acciones de solicitudes

SignatureDocumentActions es el único consumidor de SignatureActionsMenu localizado. Se instancia por fila del inventario. El detalle auditado tiene acciones directas y anclas. El menú de lista requiere administración base o signatures:manage. El permiso de lectura conserva la fila sin ese menú. **Gestión** en esta tabla se refiere a esa condición. El servidor aplica sus propios guards.

| Etiqueta visible | Cuándo aparece | Acceso y destino o confirmación | Presentación recomendada |
|---|---|---|---|
| Editar | draft. | Gestión → detalle #preparacion. | Enlace con icono en menú compartido. |
| Ver | Estado distinto de draft, incluidos históricos. | Gestión → #resumen. | Enlace con icono. |
| Reenviar o recordar | sent, viewed, partially_signed. | Gestión → #destinatarios. El enlace lleva al control, sin enviar por sí mismo. | Enlace con icono de reintento. |
| Descargar PDF original | sourceAvailable. | Gestión → source, guard documental. | Menú compartido con descarga especializada. |
| Descargar PDF firmado | completed. | Gestión → final, guard documental. | Icono de descarga. También hay CTA directo «Descargar documento firmado». |
| Descargar certificado | completed. | Gestión → certificate, guard documental. | Icono de descarga y CTA secundario directo. |
| Ver historial | Todo salvo draft. | Gestión → #historial. | Menú compartido con cronología especializada. |
| Detalles avanzados | completed. | Gestión → #detalles-avanzados. | Engranaje. El acceso a evidencia conserva sus condiciones. |
| Guardar como plantilla | sourceAvailable. | Gestión → diálogo con nombre obligatorio y descripción opcional. Reutiliza PDF, campos y ruta, sin datos reales de firmantes. | Diálogo normal con feedback y pendiente. |
| Corregir | sent, viewed, partially_signed. | Gestión → fecha de expiración y «Preparar corrección». Crea borrador vinculado. | Diálogo normal. |
| Archivar | Visible en draft, sent, viewed, partially_signed, completed, voided o expired. | Gestión → nota opcional. Cambia visibilidad operativa y mantiene el estado. | Diálogo normal. |
| Desarchivar | operationallyHidden, incluido el archivado histórico elegible. Puede coexistir con un estado activo o cerrado. | Gestión → diálogo de restauración. | Diálogo normal. |
| Cancelar solicitud | sent, viewed, partially_signed. | Gestión → nota opcional y confirmación. Revoca accesos pendientes según reglas. | Rojo, divisor visual y confirmación destructiva. |
| Eliminar definitivamente | Elegibilidad calculada en servidor. | Gestión → confirmación irreversible. Aviso adicional para completados. | Rojo, divisor y confirmación destructiva. |

[C] signatureActionPolicy gobierna estado y visibilidad. inspectSignatureDeletionEligibility examina borrador inerte, prueba interna o registro cerrado. Considera versiones, dependencias, sesiones, tokens, entregas, retención legal, artefactos y autorizaciones según modo. La etiqueta Archivado o la vista activa no concede elegibilidad. Los rótulos de negocio son Borrador, Enviado, Visto, Firmado parcialmente, Completado, Cancelado, Expirado y Archivado. Referencias: lib/signatures/action-policy.ts, lib/signatures/admin-ux.ts, lib/signatures/draft-lifecycle.ts y app/admin/signatures/actions.ts.

[P] Se observó una fila real activa con ocho acciones. El menú flotaba en 288 px, iconos de 17 px, filas de mínimo 44 px, azul visible al enfocar y rojo/una línea antes de peligro. A 390 × 844 quedó dentro de la pantalla. A 844 × 390 midió ~366 px de alto y tuvo 22 px de desplazamiento interno. Enter abrió, las flechas navegaron, Escape devolvió foco y el clic exterior cerró. Las opciones condicionales se omiten. Cada formulario deshabilita el envío pendiente [C]. Falta validar la tabulación y variantes de permiso con todos los estados.

[A] En un borrador sintético se observaron Editar, Descargar PDF original, Guardar como plantilla, Archivar y Eliminar definitivamente. Se abrieron y cerraron los tres diálogos sin confirmar. El correo público y el canario estaban deshabilitados. La prueba usó una copia del fixture PGlite existente y almacenamiento local de auditoría, sin migraciones ni conexión a Neon.

### Inventario, preparación, detalle y otras herramientas

- **Solicitudes [P/C].** Se recorrieron Todos, Borradores, Pendientes de firma, Completados y Archivados. Título, resumen de participantes, fechas, estado operativo y entrega son dimensiones distintas. Buscar y filtrar, estados vacíos, estado de error y accesos a plantillas/Documento. En detalle hay Abrir PDF según disponibilidad, progreso, invitación por destinatario, historial, descarga y evidencia según estado. «Intentar envío pendiente» y «Reenviar invitación» son formularios de destinatario con feedback, independientes del enlace de menú. Existe una función de expiración en servidor, sin botón de expiración manual conectado encontrado.
- **Plantillas [P/C].** Lista, búsqueda y select. Usar plantilla requiere activa y gestión. «Administrar plantilla» es un disclosure. Dentro: renombrar/editar descripción, duplicar, archivar para activas y eliminar con checkbox de reconocimiento. Los botones muestran pendiente. No se instanció una plantilla real.
- **Gobernanza [P/C].** Estado y soporte, recuperación y renovación condicionada. Hay un catálogo con clasificación normal/personalizada y pasos de revisión/aprobación. La ruta Configuración redirigió al inventario. BrokerSettingsControl está definido sin un consumidor activo encontrado. La entrega sintética está restringida al entorno aislado.
- **Stepper [P/C/A].** **Documento → Destinatarios → Campos → Revisar → Enviar.** Escritorio enumera y muestra ✓ al completar. La vista móvil usa texto y barra. Documento combina PDF, clasificación, CRM opcional, fecha y ruta paralela/orden/grupos. Destinatarios distingue propietario, rol y grupo, con edición y validación. Revisar sintetiza documento, participantes y campos y puede llevar al problema. Enviar usa elegibilidad, bloqueo y preflight. Se llegó a Enviar bloqueado en el fixture y no se activó la acción.
- **Herramientas PDF [C/A].** Barra, paleta por destinatario, páginas anterior/siguiente y select, ajuste y 75/100/125/150 %, lienzo, propiedades, estado seleccionado y panel de validación. Herramientas: Firma, Iniciales, Fecha de firma, Nombre del firmante, Texto, Fecha, Número, Correo, Teléfono, Casilla, Selección exclusiva y Lista desplegable. El código soporta arrastre/soltar, toque, mover y redimensionar por puntero y teclado. En la muestra se añadió y seleccionó un campo ficticio, se actuó por teclado sobre mover/redimensionar y se cambió de página. Rotación, arrastre táctil y tamaños de varios PDF requieren pruebas adicionales.

### Origen del espacio y del desbordamiento del editor

[C/A] El ajuste mide el ancho, usa max(240, innerHeight−300), limita el ancho de referencia a 900 px y respeta la relación del cropBox corregida por rotación. La cuadrícula reserva min-height:calc(100dvh−10rem), laterales de 13 y 16 rem y filas por contenido. El PDF de prueba de retrato midió 424 × 549 px a 1440 × 900 en ajuste. El área central terminó en y=1056 y el marco en y=1295: aproximadamente **239 px bajo el centro**, asociados a la paleta de 908 px, más alta que el área central de 670 px. A anchos intermedios se apilan paleta y propiedades a la izquierda y el lienzo ocupa ambas filas. Hasta 767 px el orden pasa a una columna. En móvil el lienzo puede empezar debajo del primer viewport. El blanco interno de un PDF real concreto depende del archivo y queda sin verificar.

[A] En los siete tamaños 1440/1280/1024/844/768/390/360, el documento no desbordó en «Ajustar página». Al **150 % del zoom interno del visor**, el exceso de documento fue 126/46/302/228/190/179/164 px respectivamente en el PDF sintético. El wrapper recibe width:150% con máximo 1350 px y la zona de lienzo carece de un scroll horizontal local apropiado. La página escalada supera su pista y el exceso llega al documento. Es un defecto del editor observado en aislamiento. No se atribuye a 2.1 ni se extrapola a todos los PDF. Proponer un carril local y tratar el espacio de paneles por separado, manteniendo el sistema de coordenadas. Exigir comparación geométrica antes de aprobar.

## F–G. Arquitectura e inconsistencias

| Familia | Reutilización actual y diferencias | Migración propuesta |
|---|---|---|
| Contenedor, encabezado, breadcrumbs | AdminPageShell fija máximo 1480 px, espacio y paddings. AdminPageHeader y AdminBreadcrumbs se usan en varios módulos. Dashboard/Analytics tienen cabecera propia. | Extender variantes de cabecera y zona de acciones. Mantener el ancho y composición especializada. Bajo. |
| Tarjeta, sección y métrica | AdminUI exporta AdminCard, SectionHeader, SummaryCard, FilterBar, FormSection, EmptyState y DetailSection. Se repiten tarjetas de métrica en Dashboard, Leads, Propiedades y Analytics. | Consolidar contenido de métrica y variantes banda/tarjeta. Reutilizar lo existente. Bajo. |
| Botón, campo e icono | btn-primary/secondary, input-premium, clases inline y varias alturas. Acciones de Testimonios 36 px, menús generales 40 px y Firmas 44 px. Botón destructivo definido de tres formas. | Recetas común primaria/secundaria/terciaria/peligro y medidas. Estado ocupado sin mover el ancho. Labels, fieldset, ayuda y error asociados. Bajo. |
| Menú y diálogo | AdminActionsMenu/AdminActionDialog y SignatureActionsMenu/SignatureActionDialog duplican portal, anclaje, listeners y navegación. Exportación Leads usa diálogo nativo con retorno explícito. | Un motor accesible con variante de menú de acciones y disclosure distinto para controles. Asegurar altura, foco e inactividad antes de migrar Firmas. Medio–alto. |
| Alertas y badges | AdminAlert tiene cuatro tonos y sin anuncio por defecto. Leads, Perfil y Firmas tienen feedback local. StatusBadge, PublicProfileStatusBadge, TeamMemberMeta y signatureStatusTone repiten presentación. | Badge semántico y política de notificación: status para actualización, alert cuando proceda y mensajes de campo asociados. Mantener mapeos del dominio. Bajo–medio. |
| Lista, tabla, filtros y pestañas | Grids propios de inventarios, tabla de Analytics y paginación Leads. Las vistas de Firmas y Analytics se implementan como rutas. | Marco extensible para filtros y listas, paginación cuando haya otro consumidor. Conservar tarjetas, tablas y navegación por URL según semántica. Medio. |
| Especializados | MediaDropZone y carga de foto/archivo, gráficos y leyendas, editor, stepper, vista de propiedades y preflight PDF. | Compartir la apariencia de los controles y la carga. Mantener interacción y datos en el módulo. Alto si cambia geometría o negocio. |

**Diferencias de escala verificadas [C/P].** AdminPageHeader y Analytics comparten una jerarquía de título de 24/28 px con colores de texto diferentes. Las subsecciones «Inventario» de Propiedades y «Accesos rápidos» de Dashboard usan 18 px. La cabecera interna de resultados de Leads usa 24 px. Propiedades define filtros de 44 px y marco de 12 px de radio con 16 px de padding. Leads reutiliza clases de campo y emplea seis pistas en `lg` con 16 px de separación. En Propiedades, «Limpiar» se presenta como enlace discreto. Leads usa un botón secundario. Unificar jerarquía, límites y estados de los controles permite conservar la estructura de cada inventario.

## H–I. Responsividad y accesibilidad

**Matriz [P].** Ocho páginas principales y muestra amplia de altas, configuraciones y rutas dinámicas en 1920×1080, 1536×864, 1440×900, 1366×768, 1280×800, 1152×768, 1024×768, 844×390, 844×800, 768×1024, 412×915, 390×844 y 360×800. Sin exceso de documento observado en las muestras de ediciones de propiedad/testimonio, detalle de Firmas, un expediente de Leads y detalle de Equipo. Las inspecciones de transiciones no son certificación de todos los registros, niveles de zoom, dispositivos o lectores.

| Hallazgo | Evidencia y tratamiento |
|---|---|
| **Propiedades ensancha la página.** | **P/C.** 768×1024: 753 px útiles y 874 desplazables (+121). 844×390 y ×800: +45. A 390 y 1024 sin exceso. A 768 el interior disponible es 705 px y la pista de .property-inventory-page mide ~850. El filtro md tiene mínimos 240 + 3×144 px, columnas auto y gaps/padding. La fila fija 132 px de miniatura, ≥144 precio, ≥176 actividad y acciones auto. El tamaño intrínseco fuerza la pista, incluida la cabecera. Código del módulo idéntico al baseline de 2.0. Probar pista minmax(0,1fr) y variantes por ancho disponible de filtros/filas, incluyendo «Limpiar». |
| **Analytics GA4 tiene scroll interno legítimo.** | **P.** A 768, tabla 940 px dentro de wrapper 654 px con overflow-x:auto. El documento no presentó exceso. Una lectura inmediata de GA4/Vercel tras resize no se reprodujo entrando directamente en 412/768. Preservar el scroll local, su acceso por teclado y alternativa móvil. |
| **Testimonios pierde foco al cancelar.** | **P/C.** Menú → Eliminar → Cancelar deja foco en body. El menú desmonta el ítem, mientras el diálogo guarda el elemento activo para devolver foco. Pasar ref explícita al disparador y probar Cancelar, Escape y cierre exterior. Confirmado en esta ruta, pendiente en otros consumidores. |
| **Select dentro de role=menu.** | **P/C.** Propiedades mezcla menú de acciones y un select. El cursor por flechas de AdminActionsMenu solo enumera menuitem. Probar teclado y separar select en disclosure o control propio, manteniendo la acción de estado. |
| **Semántica de error y progreso.** | **C.** Hay roles de aviso inconsistentes. El stepper no declara aria-current=step aunque diferencia por clase y numeración. Añadir semántica y probar anuncio, contraste (incluido dorado sobre blanco), foco, targets y movimiento reducido. |
| **Ventanas bajas.** | **P/C.** Menú de Firmas tiene scroll interno a 844×390. El general usa overflow:hidden sin el mismo tope de alto. Reproducir clipping antes de atribuirlo a todos los consumidores, con zoom/ventana corta y menús largos. |
| **Zoom interno PDF.** | **A/C.** Exceso confirmado solo con el PDF aislado a 150 % según la sección E. Mantener escala y coordenadas. Contener scroll en el carril del visor y verificar navegación/foco. |

## J. Tokens y estado semántico propuestos

Punto de partida [C/P]: .admin-app de app/globals.css ya define navy, azul, dorado y superficies. surface-card, surface-muted, eyebrow y los controles de Dashboard/Propiedades establecen el tratamiento operativo claro.

| Grupo | Valores iniciales [I] |
|---|---|
| Marca | Azul #11518b, hover #0d406d, navy #0d1b2a, oro #d4af37 de acento. Texto dorado sobre claro parte de #765f12. |
| Área operativa | Fondo #f8f8f8, tarjeta #ffffff, secundaria #f8fafc, texto #0f172a, secundario #475569, metadatos #5b6b80, borde decorativo #e2e8f0. Para un contorno de control que deba ser visible, usar #8190a2 como punto de partida. |
| Escala | Tipografía actual, h1 24/28 px, h2 18 px, texto 14/20 y meta 12/16. Pesos 400/500/600/700. Espacios 4, 8, 12, 16, 20, 24 y 32 px. |
| Forma y foco | Radios 8 control, 12 bloque compacto y 16 tarjeta/diálogo. Sombra baja en tarjeta y mayor para flotantes. Iconos 16 meta, 18 acción, 20–24 jerarquía. Meta táctil 44 px en acciones frecuentes. Menús densos 36–40 px solo con prueba. Foco de 2 px y separación. |
| Estado | Éxito #166534/#dcfce7, información #1e40af/#dbeafe, advertencia #854d0e/#fef3c7, pendiente #5b21b6/#ede9fe, error #991b1b/#fee2e2 y neutral #334155/#f1f5f9 (texto/fondo). Peligro es una variante de acción. Disabled lleva atributo y señal visual. Validar contraste de los pares y su hover/foco. |
| Movimiento | 120–180 ms para hover y apertura simple. Respetar prefers-reduced-motion y conservar tiempos de la navegación aprobada. |

**Contraste de los pares propuestos [I].** El oro corporativo sobre blanco mide 2,10:1, por lo que se reserva para acentos decorativos acompañados de señales legibles. El dorado de texto propuesto sobre blanco mide 6,15:1, el metadato sobre el fondo operativo 5,12:1 y el contorno de control sobre blanco 3,26:1. Los seis pares base de badges miden entre 6,15:1 y 9,45:1. Estas cifras comparan colores planos. Queda comprobar todos los estados y fondos renderizados.

| Módulo | Presentación actual [C] | Mapeo sugerido [I] |
|---|---|---|
| Propiedades | «Disponible» verde. «Bajo contrato» y «Próximamente» comparten ámbar. El destacado es oro con estrella. | Éxito para Disponible, información para Bajo contrato, pendiente para Próximamente y neutro para los históricos. Mantener destacado como distinción editorial. |
| Leads | Fondo neutro para fuentes, oro para caso, azul claro para `new`, verde para `active`, ámbar para `on_hold`, rojo para `do_not_contact` y gris para cerrado/archivado. El seguimiento usa alertas propias. | Mantener fuente y clasificación como metadatos. Preservar la prominencia de «No contactar» y distinguir el vencimiento de la clasificación del lead. |
| Firmas | Completado verde. Enviado, Visto y Firmado parcialmente azules. Borrador ámbar. Cancelado, Expirado y Archivado neutros. Entrega tiene texto y estado propios. | Usar éxito, información, pendiente y neutro según el contexto. Reservar advertencia y error para incidencias de operación o entrega. Mantener archivo, estado de solicitud y preflight como dimensiones distintas. |
| Testimonios | Publicado verde, Oculto gris sólido, Destacado delineado con estrella. | Éxito o neutro para visibilidad. Tipo y destacado son metadatos editoriales. |
| Equipo | Activo verde, Pendiente de configuración ámbar, Desactivado gris. El rol de sistema tiene otro badge. | Éxito, pendiente y neutro para ciclo de cuenta. Mantener rol y visibilidad profesional independientes. |

Conservar rótulos, valores de negocio y una señal textual para cada estado. Validar los tonos en contexto antes de migrar un módulo.

## K–O. Plan, excepciones, riesgo y aceptación

| Fase futura | Alcance | Salida esperada |
|---|---|---|
| **2. Fundamentos** | Tokens y recetas encapsulados en contenido Admin. Extender AdminPageHeader, AdminBreadcrumbs, AdminUI, AdminAlert y StatusBadge. | Piloto con botón, campo, filtro, métrica y vacío. Bajo riesgo con API gradual y estilos limitados. |
| **3. Módulos** | Calibrar Dashboard/Propiedades. Aplicar a Testimonios/Equipo, Leads/Perfil y marco de Analytics. Ultimar Firmas comenzando por encabezado/filtro/estilos del menú. | Comparación por ruta. Conservar handlers, permisos y copias de negocio. Medio para interfaces con muchos consumidores. |
| **4. Responsive y accesibilidad** | Corregir la rejilla de Propiedades, consolidar foco/menú y distinguir controles ARIA, probar altura y zoom. Tratar el carril del visor como ajuste especializado con evidencia geométrica. | Teclado, contraste, lector focalizado, zoom y límites de viewport. Riesgo alto solo donde cambia DOM/medidas del editor. |
| **5. Regresión, lanzamiento y aceptación** | Pruebas aisladas, comparación visual por módulo, revisión física Windows/Galaxy y despliegue bajo autorización. | Humo de rutas y permisos, revisiones de login, menú de cuenta, footer y drawer, evidencia y aceptación. |

**Componentes.** Preferir reutilizar AdminCard, SectionHeader, FormSection, FilterBar, EmptyState y DetailSection. Introducir una variante o fachada únicamente con consumidores comprobados. Reutilizar estilo sobre AnalyticsChartCard/AnalyticsEmptyState, MediaDropZone, LeadsPagination y SignatureStepProgress. No hay justificación actual para otra librería, tabla universal, editor común, toast global o skeleton universal.

**Excepciones.** Mantener especializados gráficos, exportación y tabla analítica, historial/experiencia CRM, datos/reordenamiento de medios y toda la geometría y seguridad del PDF. La propuesta preserva identidad del firmante, ACL, tokens, correos, R2 privado, coordenadas y escala, captura y validación de firma, integridad, hash, historial, lifecycle, clasificación y expiración. Mantener sin cambios la fusión y atribución de Leads y los cálculos de Analytics.

**Pruebas de implementación.** Windows y Galaxy, viewport completo y zoom real 100/125/150/200 %. Textos largos, cero resultados, errores, condiciones pendientes y permisos de lectura/gestión. Eliminar overflow global accidental y diferenciar contenedores desplazables intencionales. Teclado: Tab, flechas, Escape, cierre exterior, restauración e impedimento de foco de fondo si corresponde. Contraste y lector focalizado. Firmas: matriz borrador/activo/cerrado/archivado × permiso y archivos, y PDF sintéticos de retrato/paisaje, rotación, arrastre, resize, zoom y coincidencia del mismo rectángulo persistido. En pruebas de publicación, mantener acciones de negocio en fixtures y navegación en producción de solo lectura.

**Pruebas existentes para reutilizar [C].**

| Área | Cobertura de partida y adición focalizada |
|---|---|
| Navegación y login | `e2e/admin-shell.spec.ts` y `e2e/admin-login.spec.ts`. Conservar aprobaciones de 2.1. Añadir una comprobación visual de alcance de tokens solo en contenido. |
| Dashboard y Propiedades | `tests/admin-dashboard-modernization.test.mjs`, `tests/admin-properties-modernization.test.mjs` y `e2e/property-characteristics-admin.spec.ts`. Añadir regresión que compare scrollWidth y clientWidth del documento a 768 y 844, con filtros y acciones visibles. |
| Leads | `tests/admin-leads-modernization.test.mjs`, `tests/lead-follow-up-center.test.mjs`, `tests/leads-export.test.mjs` y `tests/lead-360.test.mjs`. Añadir teclado y capturas de expediente/seguimiento con datos ficticios. |
| Firmas | `e2e/signing-admin-lifecycle.spec.ts`, `tests/signature-admin-prototype.test.mjs` y `tests/signature-pdf-prototype.test.mjs`. Añadir menú por estado, foco desde disparador, scroll local con zoom del visor y conservación de coordenadas. |
| Testimonios, Equipo, Perfil y Analytics | Reutilizar las pruebas `admin-testimonios-modernization`, `admin-team-management`, `admin-profile-professional-roles` y `admin-analytics-modernization` en `tests/`. Añadir restauración de foco y comprobaciones con lector de pantalla. |

### Referencias de implementación

- Contenido y navegación aprobada: [layout de administración](../app/admin/layout.tsx), [AdminShell](../components/admin/AdminShell.tsx), [estilos del shell](../components/admin/AdminShell.module.css), [AdminNav](../components/admin/AdminNav.tsx), [AdminFooter](../components/admin/AdminFooter.tsx).
- Base visual: [CSS global](../app/globals.css), [AdminPageShell](../components/admin/AdminPageShell.tsx), [AdminUI](../components/admin/AdminUI.tsx), [AdminAlert](../components/admin/AdminAlert.tsx), [StatusBadge](../components/admin/StatusBadge.tsx).
- Menús y confirmaciones: [primitiva general](../components/admin/AdminActionsMenu.tsx), [acciones de Propiedades](../app/admin/propiedades/PropiedadRowActions.tsx), [acciones de Testimonios](../app/admin/testimonios/TestimonioRowActions.tsx), [acciones de Equipo](../app/admin/equipo/TeamMemberActions.tsx).
- Firmas: [política de acciones](../lib/signatures/action-policy.ts), [formulario Documento](../app/admin/signatures/nuevo/NewSignatureDraftForm.tsx), [progreso](../components/admin/signatures/SignatureStepProgress.tsx), [editor](../components/admin/signatures/SignatureDraftEditor.tsx), [menú y diálogo](../components/admin/signatures/SignatureActionsMenu.tsx), [variantes por solicitud](../components/admin/signatures/SignatureDocumentActions.tsx), [controles de plantillas](../components/admin/signatures/SignatureTemplateActions.tsx) y [controles de destinatario](../components/admin/signatures/SignatureInvitationActions.tsx).

## P. Evidencia visual

La [lámina local de producción](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/contacto-produccion.png) reúne recortes del panel real. Los encuadres excluyen filas personales, documentos y campos con datos de cuenta. La [carpeta local de evidencia](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit) conserva los recortes originales y siete imágenes de la sesión aislada.

| Evidencia | Qué permite revisar |
|---|---|
| [Dashboard, acciones](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/24-dashboard-cta.jpg) y [acceso rápido](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/25-dashboard-acceso.jpg) | CTA sólido, acción secundaria y tarjeta de acceso. |
| [Propiedades a 768 px](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/21-propiedades-768-desborde.jpg) y [filtros en móvil](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/22-propiedades-filtros-movil.jpg) | Corte del inventario en el primer caso y disposición de los filtros en el segundo. |
| [Menú real de Firmas](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/04-firmas-acciones.jpg) | Ocho acciones visibles de una solicitud activa. |
| [Documento y stepper](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/11-firmas-documento.jpg), [Plantillas](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/12-firmas-plantillas.jpg) y [Clasificaciones](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/14-firmas-clasificaciones.jpg) | Cabeceras y navegación secundaria de rutas reales. |
| [Editor aislado a 1440 px](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/aislado-firmas-editor-1440.png) y [a 390 px](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/aislado-firmas-editor-390.png) | PDF y firmante ficticios, paneles, campo seleccionado y prioridad de la paleta en móvil. |
| [Acciones del borrador ficticio](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/aislado-firmas-menu-borrador.png) y [confirmación ficticia](C:/Users/csan3/.codex/visualizations/2026/11/29/01a22825-b840-7251-80d2-e0c5ec4016d4/boriki-admin-2-2-audit/aislado-firmas-dialogo-eliminar.png) | Acciones condicionales y el tratamiento visual de la confirmación sin ejecutar el borrado. |

## Q. Límites y estado de Fase 1

- El inventario de páginas y las condiciones de las acciones se verificaron en fuente. La observación en producción cubrió una sola sesión autorizada y una muestra de expedientes. Quedaron sin inspección visual las pantallas de fusión, uso de plantilla, edición profesional ajena, acceso denegado y variantes con permisos limitados.
- Firmas cubrió en directo un estado activo y en aislamiento un borrador. Queda la inspección interactiva de filas completadas, archivadas y de otras elegibilidades de eliminación, además de la geometría de PDF en paisaje o rotado y la interacción de arrastre y resize por puntero o toque. El análisis del espacio se refiere al PDF sintético.
- La matriz es de viewports CSS en Edge. Quedaron pendientes el zoom nativo de navegador, el lector de pantalla, una medición de contraste de todos los estados, los casos de texto extremo de cada ruta y la revisión física. Los estados raros de carga, error y recuperación se documentaron principalmente a partir del código.
- Los diagnósticos de layout y foco se entregan como hallazgos de auditoría. El único archivo nuevo del repositorio es este informe local. Las pruebas de Firmas usaron datos desechables aislados y la sesión de producción se limitó a navegar y abrir o cerrar controles.

**Estado de Fase 1 — PARTIAL.** Informe y plan disponibles para revisión. Las verificaciones restantes quedan identificadas arriba. La implementación de Admin 2.2 queda pendiente de aprobación expresa.

**Continuación aprobada.** La base, la galería local y el plan detallado de la futura migración se documentan en [Borikí Admin 2.2 — Sistema de diseño](boriki-admin-2-2-design-system.md). Los resultados y las verificaciones pendientes de la auditoría conservan su estado histórico.

## Seguimiento de la auditoría · Lead 360

La fase 3.3 contrastó los hallazgos iniciales con cinco páginas reales, dos alias históricos y tres niveles de acceso en PGlite. La comparación de fusión, la escritura de notas, el seguimiento y la exportación filtrada se comprobaron en rutas reales. Los resultados por acción, los estados semánticos, la evidencia de recarga y las limitaciones están en el [registro de migración de Lead 360](./boriki-admin-2-2-design-system.md#fase-33--lead-360). Se conserva el inventario histórico de esta auditoría.

## Seguimiento de la auditoría · Fase 3.4

La migración de Firmas conservó las nueve rutas auditadas y los catorce rótulos del menú. El panel histórico de actividad ya había sido retirado en el commit d2163a4. El enlace de historial lleva al expediente y el de detalles avanzados a la evidencia existente. La comparación de escritorio redujo el espacio inferior de 211 a 1 px. El desbordamiento de página a 390 px y zoom interno del 150 % pasó de 179 a 0 px. Las mediciones, condiciones de cada acción, excepciones especializadas y limitaciones se conservan en el [registro de la fase 3.4](boriki-admin-2-2-design-system.md#fase-34--borikí-sign).

## Seguimiento de la auditoría · Fase 3.5

La regresión de foco documentada para Testimonios quedó verificada en las rutas reales con datos ficticios. Cancelar y Escape regresan al menú de la misma fila; tras confirmar la eliminación, el filtro sigue accesible y recibe el foco. La ruta de edición también diferencia sus regiones de contenido y traducción para lectores de pantalla. La cobertura por ruta, los permisos y las limitaciones se registran en la [verificación de Testimonios](boriki-admin-2-2-design-system.md#fase-35--testimonios).

## Seguimiento de la auditoría · Fase 3.6

A 768 px se conservó la tabla GA4 de 940 px; en la composición migrada su región visible midió 668 px. El control por teclado, la ordenación y la selección se verificaron en la ruta real con datos ficticios. Se mantuvieron el desglose móvil y los gráficos especializados de los tres proveedores. Véanse la [matriz por ruta, las comparaciones y los límites de la verificación](boriki-admin-2-2-design-system.md#fase-36--analytics).

## Seguimiento de la fase 3.7 · 12 de diciembre de 2026

Las 37 rutas originales coinciden con el árbol de páginas. La matriz acumulada y sus excepciones se mantienen en [el sistema de diseño](boriki-admin-2-2-design-system.md#fase-37--equipo-mi-perfil-y-cierre-de-cobertura). Equipo mantiene acciones directas y no ofrece borrado. Se verificaron los avisos tras guardar, contraste de iniciales y retorno de foco de diálogos con cuentas ficticias. La evidencia histórica de esta auditoría se conserva.

## Fase 3.8 · Resolución acumulada al 12 de diciembre de 2026

La matriz de 37 filas del documento de diseño conserva por ruta la descripción, fase, permiso y evidencia. El contraste de los 37 archivos page.tsx con ambos inventarios dio cero ausencias. La tabla siguiente sustituye los pendientes históricos cuando existe nueva evidencia. Las referencias a registros de ejecución son locales, en %TEMP%/boriki38. Las pruebas de producción corresponden al build local.

| ID · gravedad | Vista y problema original | Causa, reproducción y decisión | Evidencia y disposición |
|---|---|---|---|
| N1 · media | Drawer, enlace activo intermitente | Con JavaScript retrasado, pushState nativo anterior a la hidratación dejaba aria-current vacío. La prueba ahora espera el enlace de Next con History antes de simular la ruta. Se conservan las aserciones y el componente. | race.log, drawer.log 3/3. **Resuelto en la prueba**. En rutas reales pasaron diez ciclos, cuatro rápidos, Escape, foco, bloqueo, giro, historial, cruce de 1152 y salida. El cierre exterior se cubrió en la matriz del shell. Sin evidencia de una causa universal en dispositivos físicos. |
| L1 · media | Lead, caso, fusión y seguimientos mostraban escritura en lectura | La página comprobaba lectura y renderizaba también los formularios. Se mantienen los resúmenes y la confirmación solo para gestión o administrador base. | access.log. Gestión 4/7/1/43 formularios en la muestra, lectura 0. Cinco páginas denegadas sin permiso, CSV 200 en lectura. **Resuelto**. |
| L2/T1 · alta | Nota, edición y eliminación de testimonio devolvían 500 en desarrollo al perder gestión | AdminAccessError de requireModuleAccess salía de la Server Action. El adaptador dirige a login o sin-acceso y relanza errores inesperados. En seguimientos queda fuera del bloque de errores operativos. Sin cambiar transacciones. | deny.log y revoke.log. Sesión sustituida por otra de lectura con formulario abierto. POST 200 de navegación, destino sin-acceso, sin nota, nombre y registro intactos tras recarga. Primera edición bloqueada por tabla de traducciones ausente en la copia de prueba, corregida solo en PGlite. **Resuelto en los casos ejecutados**. El 500 anterior no se reprodujo en producción. |
| T2 · media | Testimonios, cancelar perdía el foco al desmontar el menú | Referencia estable al disparador desde 3.5. Regiones de edición con nombres diferenciados. | Dos pruebas reales de teclado, Cancelar y Escape en escritorio y móvil. **Sin regresión**. |
| A1 · media | Analytics mostraba ceros ante respuestas ausentes | Valores por defecto y recuentos de arrays de respaldo. Se usa el estado del informe sin invalidar números disponibles. | full.log, valid.log, gacheck.log. **Resuelto en presentación**. Si el adaptador ya entrega un 0 sin procedencia, conservarlo. Distinguirlo exigiría un cambio de contrato con autorización aparte. |
| A2 · media | Gráficos dependientes de color o puntero | Se identificaron gráficos y se añadió una lista de valores desplegable por teclado. Trazos diferenciados en la variante lineal reutilizable. | chart.log, valores-*.png, axe. **Resuelto para acceso textual**. Locución real pendiente, sin afirmar navegación por cada marca SVG. |
| D1–D3 · baja | Dashboard duplicaba salida, separaba la bienvenida y dejaba un hueco con atajos impares | Se conserva salida global de cuenta y drawer, acción de alta según gestión, espaciado local y último atajo impar a lo ancho. | antes-dash y final-dash1440, 917 → 888 px de alto del contenido. Siete y cuatro accesos según sesión. **Resuelto**. Aserción histórica de Dashboard resuelta en 3.2. |
| W1 · baja | Fondo discontinuo en vistas cortas | El fondo terminaba con main. El contenedor de contenido con data-admin-design mantiene #f3f5f8 sin tocar la altura. | sin-acceso, 271 de 782 px y 303 de 682 px. **Resuelto**. |
| P1 · media | Propiedades, desborde a 768/844, texto de Destacada y selector anidado | Correcciones locales de filtros, etiqueta y selector nativo en 3.1/3.2. | Evidencia del piloto y 3.2. **Resuelto**, sin cambios a estos controles. |
| F1 · alta | Editor, reflujo y seguimiento de borrado incompleto en copia local | Contención interna y copia PGlite compatible, sin cambiar geometría ni reglas. | 3.4, siete campos, tres orientaciones, hash y ciclo repetido. **Resuelto**. Estados raros según matriz de contratos, sin ensayo real de entrega. |
| E1 · media | Equipo, falso error al guardar y contraste de iniciales | Las rutas activas ya separan la navegación del manejo de errores. Contraste ajustado en 3.7. | Evidencia de 3.7. **Resuelto**. Revisar el manejador antiguo antes de cualquier reutilización. |
| G1 · media | Todas las rutas, lector y hardware reales | Sin sesión asistida disponible en Chromium automatizado. | **Pendiente de lector y dispositivos físicos**. Lista en el documento de diseño. |
| G2 · media | Servicios externos, simulación y casos límite | Límites de seguridad. No se alteraron servicios para inducir fallos. | **Pendiente de proveedor real** bajo autorización. Estados raros, textos extremos y contraste exhaustivo no certificados. |
| G3 · baja | ESLint, tres advertencias anteriores a 2.2 | ProfileForms.tsx:50 y TeamMemberAvatar.tsx:10 usan img para foto o vista previa. PropertyShareKit.tsx:146 lee qrTriggerRef.current durante limpieza en sitio público. | lint.log, cero errores. **Diferido**. Cambiar el tratamiento de imágenes exige volver a probar URLs locales/remotas. El QR público queda fuera del alcance. |

Otras acciones de Propiedades y Firmas también usan comprobaciones directas de módulo. Compartir ese patrón no establece que el mismo fallo se reproduzca. No se extendió el adaptador sin evidencia. No se cambiaron políticas de acceso. Para las pantallas poco frecuentes de la sección Q prevalece la verificación aislada de las fases 3.3–3.7, sin convertirla en observación de producción.

## Fase 3.9 · Reconciliación de pruebas de RC1

Candidato y límites en [preparación de entrega](boriki-admin-2-2-release.md). Se mantiene el historial de 3.8. Aquel 699/700 más 6/6 fue un resultado combinado. La aserción de admin-growth-role-audit exigía sintaxis ternaria aunque la interfaz ya usaba &&. Su sustitución exige la condición de administrador base o acceso a Leads y exactamente un enlace protegido. Conserva la comprobación de documento privado. El timeout de grabación de login y la carrera previa a la hidratación del drawer no reaparecieron en la corrida final sin reintentos. La ejecución Node nueva pasó 783/783 en un solo proceso coordinador.

### Once omisiones anteriores

Se ejecutaron los cuatro archivos admin-design-system, admin-shell, admin-login y testimonios-focus de e2e con la base de desarrollo aislada, la base y directorio de producción locales, grabaciones habilitadas y cuenta ficticia. Números de la corrida RC1. Ninguna omisión pendiente deja una prueba lógica sin verificar.

| Caso y proyecto previamente omitido | Condición y motivo | Evidencia RC1 y bloqueo |
|---|---|---|
| 10 · admin-design-system, una compilación de producción responde 404 en la galería, escritorio | Faltaba E2E_ADMIN_DESIGN_PRODUCTION_BASE | Ejecutada, 404. No bloquea. |
| 32 · misma comprobación, móvil | Faltaba la misma base HTTP | Ejecutada, 404. No bloquea. |
| 21 · admin-shell, records responsive navigation with isolated example content, escritorio | Requería ADMIN_SHELL_EVIDENCE_DIR | Ejecutada y vídeo guardado. No bloquea. |
| 20 · admin-shell, a drawer link runs normal protected navigation and closes the drawer, escritorio | Requiere proyecto táctil | Omitida por diseño, 42 móvil pasó. No bloquea. |
| 31 · admin-design-system, inventario integrado reusa el shell y permite operar con la muestra, móvil | La matriz multiancho se ejecuta desde escritorio | Omitida, 9 pasó. No bloquea. |
| 37 · admin-login, records synthetic login interactions, móvil | Una grabación de escritorio | Omitida, 15 pasó y 34–36 verificaron login móvil. No bloquea. |
| 38 · admin-shell, desktop fits every authorized destination on one line and restores the full workspace, móvil | Matriz exclusiva de escritorio | Omitida, 16 pasó. No bloquea. |
| 39 · admin-shell, account disclosure works by keyboard, stays in bounds with a long name, and uses the existing logout form, móvil | Cuenta desplegable de escritorio | Omitida, 17 pasó. No bloquea. |
| 40 · admin-shell, drawer keeps targets accessible with or without scrolling and restores focus and body scrolling, móvil | Matriz explícita de móvil y tableta en proyecto de escritorio | Omitida, 18 pasó y 42 cubrió toque. No bloquea. |
| 41 · admin-shell, restricted access and reduced motion apply in both layouts, including zoom-equivalent widths, móvil | Una matriz de permisos con los dos formatos | Omitida, 19 pasó. No bloquea. |
| 43 · admin-shell, records responsive navigation with isolated example content, móvil | Una grabación que cambia de formato | Omitida, 21 pasó. No bloquea. |

Persisten G1–G3 con las disposiciones descritas. Sin aceptación física o auditiva inferida de Playwright. La reproducción inicial del piloto de Propiedades tenía copias temporales incompletas. El ensayo asistido usa una copia separada de datos ficticios con inventario y alta verificados. Los perfiles no representan una base completa de producción.

## Addenda de revisión RC2 · 12 de diciembre de 2026

Misma muestra sintética, permisos, PDF, destinatarios y escala por pareja. El exceso vertical de la paleta, medido como altura desplazable menos altura interior, cambió de 115, 241, 333 y 311 px a cero en 1920 × 1080, 1440 × 900, 1366 × 768 y 1280 × 800 respectivamente. A 1366 × 550 quedan 121 px de recorrido interno útil. La última herramienta recibe foco y queda en pantalla. El ancho del lienzo de referencia se mantiene. El espacio bajo el visor sigue en 1 px a 1440 y 1920. La paleta condiciona la altura de fila en portátil, con 64 y 36 px bajo el documento a 1366 y 1280 frente a 36 y 8 px de RC1. No se alteró la escala del PDF.

En Equipo, la diferencia entre ancho desplazable y ancho interior del directorio a 360, 390 y 412 pasó de 195, 165 y 143 px a cero. El documento ya conservaba su ancho. Las filas pueden crecer para mantener el correo legible. No se identificaron infracciones axe en las regiones evaluadas de ambos módulos a 1440 y 390. Las limitaciones históricas siguen documentadas. Véanse los [resultados RC2](boriki-admin-2-2-release.md#rc2).

## Disposición final del propietario · 13 de diciembre de 2026

Auditoría, migración, correcciones 3.8 y ajustes RC2 aceptados. El propietario comunicó una evaluación visual independiente de 9,6/10 y aprobó la congelación definitiva. Se conservan los hallazgos históricos y sus comprobaciones. El recuento actual coincide con la matriz de 37 rutas, incluidas nueve de Firmas. Se mantienen 29 vistas migradas, cuatro redirecciones, tres interfaces de autenticación y una herramienta aislada. Continúan pendientes las verificaciones físicas de Windows y Samsung Galaxy S22 Ultra, el lector de pantalla real y los proveedores en vivo. La aprobación visual no acredita su ejecución.

Se conserva fuera del repositorio el ZIP original de RC2 con 115 archivos, 109 capturas, 35 capítulos de escritorio y 18 móviles emulados. SHA-256 reconfirmado `3007a2b623211c4a47b30bbfc4c7ab6448a2f135e218591f868eef4179628639`. La extracción y reproducción verificadas siguen correspondiendo al mismo paquete.
