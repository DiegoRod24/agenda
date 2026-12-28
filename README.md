# Mi Agenda Familiar

Agenda móvil instalable (PWA), pensada inicialmente para un familiar y preparada para cuentas individuales. Repositorio: https://github.com/DiegoRod24/agenda. Proyecto Cloudflare Pages: https://agenda-aob.pages.dev/. Producción: Pages conectado a D1 con el binding `DB`.

## Funciona hoy

- Registro e inicio de sesión; cada usuario accede solo a sus actividades.
- Crear y editar actividad, marcarla como realizada o cancelarla.
- Calendario mensual y actividades del día seleccionado.
- Detectar cruces de horario y consultar espacios disponibles de 08:00 a 20:00.
- Añadir enlace HTTPS para abrir una reunión.
- Dictado asistido cuando el navegador lo permite. Reconoce «hoy/mañana/pasado mañana a las 10», fechas como «5 de enero de 2027 a las 10» y duraciones como «por 30 minutos». Solo propone campos si entiende fecha y hora; siempre debes revisar y pulsar Guardar.
- Diseño adaptable e instalable desde el navegador.
- Calendario mensual con acceso rápido a enero de 2027, navegación entre meses, actividades del día y resumen de próximas actividades.

**Pendiente antes de uso diario:** notificaciones remotas automáticas, horarios recurrentes, recuperación de contraseña, verificación de correo, límites de intentos de acceso y validación en móviles físicos. No confiar en el prototipo como única fuente de recordatorios.

## Dictar una actividad

1. Pulsa **Nueva actividad** y di o escribe «Reunión con Carlos el 5 de enero de 2027 a las 10 por 30 minutos».
2. Revisa título, fecha de inicio y fin. La duración predeterminada es una hora; el máximo es 24 horas. Si cambias el inicio, el fin se mueve a una hora después hasta que edites el fin manualmente.
3. Pulsa **Guardar actividad**. Si no se reconoce fecha y hora, el dictado queda visible sin alterar el formulario. Puedes usar el texto como título de forma explícita.

El dictado depende del navegador y puede interpretar mal palabras. No uses el texto reconocido sin revisarlo.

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

**Estado comprobado el 2026-12-28:** registro e inicio de sesión operativos en producción con D1. `/api/health` responde listo. Las instrucciones anteriores sirven para recrear otro entorno; no crees otra base para la instalación actual.

Mantén producción en `main` y desarrolla en ramas por función. El historial de Git conserva cada cambio; `CHANGELOG.md` resume las entregas y `docs/DECISIONES.md` explica por qué se hicieron. La misma cuenta puede iniciar sesión desde celular y laptop: los eventos viven en D1; la sesión de cada navegador es independiente.

## Seguridad y datos

Contraseñas derivadas con PBKDF2/SHA-256 y sal por cuenta; sesiones aleatorias con vencimiento de 30 días y token guardado en `localStorage` para que siga abierta al cerrar y reabrir la app. Cierra sesión en dispositivos compartidos. Toda consulta SQL de eventos filtra por usuario y usa parámetros. Es un punto de partida, no una auditoría de seguridad. Antes de ofrecer acceso público, incorporar recuperación y verificación de correo, protección contra fuerza bruta y una revisión de seguridad. Los horarios se guardan en UTC y se presentan en la zona local del dispositivo; el diseño de zona horaria por cuenta queda para la siguiente etapa.

## Organización

`public/` interfaz; `functions/api/` entrada de Cloudflare Pages; `src/` API y lógica; `migrations/` estructura D1; `tests/` pruebas; `docs/` decisiones y plan. Consultar [plan de trabajo](docs/PLAN.md) antes de desarrollar funciones nuevas.
