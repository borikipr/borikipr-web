# Características de propiedades · Fase 8A

## Autorización de escritura

El alta y el editor completo conservan la autorización de administrador con permiso de gestión de propiedades. En local, las escrituras requieren el adaptador PGlite, una URL de prueba en loopback y un directorio desechable. La suite PostgreSQL solo acepta su base desechable en loopback y usa el driver `postgres` con conexiones independientes.

Las escrituras del alta y del editor completo están deshabilitadas por defecto. Para una futura activación, el código exige todos estos valores en el mismo despliegue.

- `VERCEL=1`, `VERCEL_ENV=production`, `VERCEL_TARGET_ENV=production` y `VERCEL_GIT_COMMIT_REF=main`.
- `PROPERTY_CHARACTERISTICS_WRITES=enabled`, exclusivamente en el entorno de producción cuando se autorice la activación.
- `PROPERTY_CHARACTERISTICS_WRITER_HOST` y `PROPERTY_CHARACTERISTICS_WRITER_ROLE` coinciden exactamente con el endpoint Neon y el rol de escritura aprobados.
- `DATABASE_URL` usa ese hostname y rol con contraseña, la base `neondb`, TLS del driver y una URI PostgreSQL sin puerto, parámetros ni fragmento.
- `ALLOW_ISOLATED_DATABASE` y `SIGNING_ISOLATED_DATABASE_DIR` están ausentes.

Preview y los despliegues de otras ramas quedan bloqueados aunque se copie la configuración de activación. No se cambió ninguna variable de producción durante 8A.

## Editores obsoletos

La versión `xmin` se compara con la fila bloqueada mediante `FOR UPDATE` dentro de la misma transacción. Un formulario de la versión nueva con una revisión vieja, ausente o duplicada se rechaza. El bloqueo detecta también el efecto de cambios concurrentes de estado y destacado sobre un editor abierto. Las acciones de estado, destacado y enlace privado siguen escribiendo solo sus campos operativos. El borrado conserva su flujo existente.

Un despliegue anterior con una sesión válida y privilegios en Neon puede ejecutar su propio INSERT o UPDATE sin pasar por el código nuevo. Podría crear registros sin revisión o editar columnas históricas y el tipo de propiedades revisadas. La aplicación nueva no puede bloquear esos escritores por sí sola. Eliminar alias de navegación tampoco revoca el acceso a despliegues anteriores o conexiones ya abiertas.

Para 8B se requiere un inventario de los endpoints antiguos y de sus roles, incluidas conexiones pooler y directas. El aislamiento mínimo propuesto para aprobación es asignar un rol distinto al despliegue autorizado y retirar del rol anterior la capacidad de insertar o editar propiedades y sus imágenes, con revocación efectiva de sesiones abiertas o cierre de acceso equivalente. Si el rol anterior es propietario, hereda permisos o comparte obligaciones operativas, verificar cierre efectivo y adaptar la separación antes de diseñar la activación. Demostrar que un despliegue viejo y su credencial fallan en un ensayo aislado y que los flujos operativos del nuevo rol funcionan. La existencia de la comprobación de hostname y rol por sí sola no demuestra la revocación.

## Límites de las siguientes autorizaciones

- **8B** requiere verificar el esquema y recuperación de Neon, aprobar el rol y el mecanismo de cierre de escritores anteriores, ensayar el corte y acordar condiciones de detención y recuperación. Las migraciones 0061 y 0062 son la base de las pruebas aisladas.
- **8C** requiere autorización separada para aplicar esos controles, desplegar, activar conjuntamente administración, sitio público y folletos, y verificar el resultado en producción.
