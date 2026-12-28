# Mi Agenda Familiar

Agenda móvil instalable (PWA), pensada inicialmente para un familiar y preparada para cuentas individuales. Estado: **prototipo funcional local; no desplegado**.

## Funciona hoy

- Registro e inicio de sesión; cada usuario accede solo a sus actividades.
- Crear y editar actividad, marcarla como realizada o cancelarla.
- Vista de hoy y de los próximos siete días.
- Detectar cruces de horario y consultar espacios disponibles de 08:00 a 20:00.
- Añadir enlace HTTPS para abrir una reunión.
- Dictado mediante reconocimiento de voz del navegador cuando está disponible. Reconoce de forma limitada «hoy/mañana/pasado mañana a las 10»; el usuario revisa y confirma los campos.
- Diseño adaptable e instalable desde el navegador.

**Pendiente antes de uso diario:** notificaciones remotas automáticas, horarios recurrentes, recuperación de contraseña, verificación de correo, límites de intentos de acceso y validación en móviles físicos. No confiar en el prototipo como única fuente de recordatorios.

## Ejecutar en tu computadora

1. Instala Node.js y ejecuta `npm install`.
2. Crea la base de datos con `npx wrangler d1 create agenda-familiar` y copia el `database_id` recibido a `wrangler.jsonc`.
3. Ejecuta `npm run db:local` y luego `npm run dev`.
4. Abre la URL local que muestre Wrangler. Ejecuta `npm test` para las reglas de horarios.

## Publicar cuando tengas GitHub y Cloudflare

1. Crea un repositorio **privado** en GitHub y sube el contenido de esta carpeta. Nunca subas contraseñas, tokens ni datos reales de reuniones.
2. Crea una base D1 en Cloudflare, sustituye el ID de ejemplo en `wrangler.jsonc` y ejecuta `npm run db:remote`.
3. Ejecuta `npm run deploy`. Cloudflare publicará el Worker y los archivos de `public/` en la misma aplicación.
4. Comprueba registro, aislamiento de cuentas, horarios, enlaces y comportamiento en los teléfonos antes de compartirla.

Para conectar GitHub a despliegues automáticos, configura la integración de Git con Workers en el panel de Cloudflare cuando exista el repositorio. Mantén producción en `main` y desarrolla en ramas por función. El historial de Git conserva cada cambio; `CHANGELOG.md` resume las entregas y `docs/DECISIONES.md` explica por qué se hicieron.

## Seguridad y datos

Contraseñas derivadas con PBKDF2/SHA-256 y sal por cuenta; sesiones aleatorias con vencimiento de 30 días y token guardado en `sessionStorage` del navegador. Toda consulta SQL de eventos filtra por usuario y usa parámetros. Es un punto de partida, no una auditoría de seguridad. Antes de ofrecer acceso público, incorporar recuperación y verificación de correo, protección contra fuerza bruta y una revisión de seguridad. Los horarios se guardan en UTC y se presentan en la zona local del dispositivo; el diseño de zona horaria por cuenta queda para la siguiente etapa.

## Organización

`public/` interfaz; `src/` API y lógica; `migrations/` estructura D1; `tests/` pruebas; `docs/` decisiones y plan. Consultar [plan de trabajo](docs/PLAN.md) antes de desarrollar funciones nuevas.
