# Mi Agenda Familiar

Agenda móvil instalable (PWA), pensada inicialmente para un familiar y preparada para cuentas individuales. Repositorio: https://github.com/DiegoRod24/agenda. Proyecto Cloudflare Pages: https://agenda-aob.pages.dev/. **El código publicado en GitHub no implica que la web esté desplegada ni que la base de datos ya esté conectada.**

## Funciona hoy

- Registro e inicio de sesión; cada usuario accede solo a sus actividades.
- Crear y editar actividad, marcarla como realizada o cancelarla.
- Vista de hoy y de los próximos siete días.
- Detectar cruces de horario y consultar espacios disponibles de 08:00 a 20:00.
- Añadir enlace HTTPS para abrir una reunión.
- Dictado mediante reconocimiento de voz del navegador cuando está disponible. Reconoce de forma limitada «hoy/mañana/pasado mañana a las 10»; el usuario revisa y confirma los campos.
- Diseño adaptable e instalable desde el navegador.
- Calendario mensual con acceso rápido a enero de 2027, navegación entre meses, actividades del día y resumen de próximas actividades.

**Pendiente antes de uso diario:** notificaciones remotas automáticas, horarios recurrentes, recuperación de contraseña, verificación de correo, límites de intentos de acceso y validación en móviles físicos. No confiar en el prototipo como única fuente de recordatorios.

## Ejecutar en tu computadora

1. Instala Node.js y ejecuta `npm ci`.
2. Crea la base de datos con `npx wrangler d1 create agenda-familiar`. Copia `wrangler.example.jsonc` a `wrangler.jsonc` y reemplaza `database_id` con el ID real recibido. Este archivo local se ignora en Git.
3. Ejecuta `npm run db:local` y luego `npm run dev`. Wrangler usa una copia local de D1 para el desarrollo.
4. Abre la URL local que muestre Wrangler. Ejecuta `npm test` para las reglas de horarios.

## Publicar cuando tengas GitHub y Cloudflare

1. Conecta `DiegoRod24/agenda` a tu proyecto Pages `agenda-aob`, rama de producción `main`, directorio raíz vacío, comando de compilación vacío y directorio de salida `public`.
2. Crea D1 con nombre `agenda-familiar`. En Workers & Pages → `agenda-aob` → Settings → Bindings, añade una conexión D1 llamada exactamente `DB`, selecciona esa base y vuelve a desplegar. Configura el vínculo tanto para producción como para vista previa si usarás ambas.
3. Con el archivo local `wrangler.jsonc` configurado, aplica la migración antes de registrar usuarios: `npm run db:remote`. Comprueba la cuenta y base elegidas antes de ejecutar el comando.
4. Si no hay integración Git, ejecuta `npm run deploy` desde una sesión Wrangler autenticada. Las Pages Functions en `functions/api/` requieren despliegue de proyecto, no subir solo `public/` como archivos sueltos.
5. Comprueba `/api/me`: debe responder `401` (sin sesión). Si responde `503`, falta vincular `DB`; si responde `404` de Cloudflare, todavía no se desplegaron las Functions. Registra una cuenta de prueba y verifica actividades desde dos teléfonos.

**Estado comprobado el 2026-12-28:** la portada ya responde `200`, pero `/api/me` responde `503`: todavía falta el binding D1 `DB`. La interfaz puede verse, pero el registro no funcionará hasta crear la base, asociarla y ejecutar `migrations/0001_initial.sql`.

Mantén producción en `main` y desarrolla en ramas por función. El historial de Git conserva cada cambio; `CHANGELOG.md` resume las entregas y `docs/DECISIONES.md` explica por qué se hicieron. La misma cuenta puede iniciar sesión desde celular y laptop: los eventos viven en D1; la sesión de cada navegador es independiente.

## Seguridad y datos

Contraseñas derivadas con PBKDF2/SHA-256 y sal por cuenta; sesiones aleatorias con vencimiento de 30 días y token guardado en `localStorage` para que siga abierta al cerrar y reabrir la app. Cierra sesión en dispositivos compartidos. Toda consulta SQL de eventos filtra por usuario y usa parámetros. Es un punto de partida, no una auditoría de seguridad. Antes de ofrecer acceso público, incorporar recuperación y verificación de correo, protección contra fuerza bruta y una revisión de seguridad. Los horarios se guardan en UTC y se presentan en la zona local del dispositivo; el diseño de zona horaria por cuenta queda para la siguiente etapa.

## Organización

`public/` interfaz; `functions/api/` entrada de Cloudflare Pages; `src/` API y lógica; `migrations/` estructura D1; `tests/` pruebas; `docs/` decisiones y plan. Consultar [plan de trabajo](docs/PLAN.md) antes de desarrollar funciones nuevas.
