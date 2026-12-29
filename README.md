# Mi Agenda Familiar

Agenda móvil instalable (PWA), pensada inicialmente para un familiar y preparada para cuentas individuales. Repositorio: https://github.com/DiegoRod24/agenda. Proyecto Cloudflare Pages: https://agenda-aob.pages.dev/. Producción: Pages conectado a D1 con el binding `DB`.

## Funciona hoy

- Registro e inicio de sesión; cada usuario accede solo a sus actividades.
- Crear y editar actividad, marcarla como realizada o cancelarla.
- Calendario mensual y actividades del día seleccionado.
- Detectar cruces de horario y consultar espacios disponibles de 08:00 a 20:00.
- Añadir enlace HTTPS para abrir una reunión desde la propuesta de voz o el formulario.
- Avisos dentro de la agenda para compromisos pendientes de hoy y de dentro de dos días; aparecen al abrirla o volver a ella.
- Consultas habladas o por botones: próximas 24 horas, resto de esta semana, resto de este mes y todas las próximas citas pendientes. La lista se pagina y la voz resume las primeras.
- Descargar un evento `.ics` y preparar un correo para compartirlo con el destinatario elegido por el usuario.
- Asistente de voz desde el inicio: agenda por fecha concreta, día de la semana o referencia como mañana; consulta actividades por día y disponibilidad por hora. Si falta un dato, pregunta y conserva la idea hasta completarla. También acepta texto si no hay micrófono. La propuesta pide confirmación antes de guardarse.
- Diseño adaptable e instalable desde el navegador.
- Calendario mensual con acceso rápido a enero de 2027, navegación entre meses, actividades del día y próxima actividad en los siguientes 180 días.

**Pendiente antes de confiar en avisos con la app cerrada:** notificaciones remotas automáticas, horarios recurrentes, recuperación de contraseña, verificación de correo, límites de intentos de acceso y validación en móviles físicos. No confiar en el prototipo como única fuente de recordatorios.

## Dictar una actividad

1. En la pantalla principal toca **Hablar** o escribe «Reunión con Carlos el 5 de enero de 2027 a las 10 por 30 minutos».
2. Revisa la propuesta. Pulsa **Sí, guardar** o toca **Hablar** otra vez y di «confirmar». «Cancelar» descarta la propuesta. Puedes pegar el enlace Meet en la propuesta; **Editar detalles** abre el formulario para incluir lugar o notas.
3. Para consultar, di «¿Qué tengo hoy?», «Mis citas de esta semana», «¿Qué tengo en las próximas 24 horas?» o «¿Estoy libre mañana a las 11?». También puedes tocar 24 horas, Esta semana, Este mes o Todas las próximas. La respuesta aparece en pantalla y, si hablaste y el navegador lo permite, se lee en voz alta. Si la hora está libre, basta responder con el nombre del compromiso.
4. La duración predeterminada es una hora; el máximo es 24 horas. Al cambiar el inicio en el formulario, el fin se mueve una hora después hasta que edites el fin manualmente.

Admite «el 15 de enero de 2027», «15/01/2027», «el viernes», «el próximo viernes», «a las 16:30», «a las tres de la tarde» y «por dos horas». Entre la 1 y las 7 sin indicar mañana o tarde, pregunta antes de proponer. Pulsa **Empezar de nuevo** o di «cancelar» para borrar una frase incompleta. No entiende todavía recurrencias, «cada lunes», ni todas las formas libres de hablar.

El micrófono se activa con un toque; no escucha permanentemente. El dictado y la lectura dependen del navegador. Si no se reconoce fecha y hora, muestra una ayuda sin guardar. La propuesta no se conserva al cerrar la página. Si hay cruce con otra actividad, no guarda y muestra cuál coincide. No hay recordatorios automáticos todavía. Consulta también [pruebas manuales](docs/PRUEBAS.md).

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

`public/` interfaz; `functions/api/` entrada de Cloudflare Pages; `src/` API y lógica; `migrations/` estructura D1; `tests/` pruebas; `docs/` decisiones y plan. Consultar [flujo y avisos](docs/FLUJO_Y_AVISOS.md) y [plan de trabajo](docs/PLAN.md) antes de desarrollar funciones nuevas.

**Alcance de “todas”:** todas las actividades pendientes cuyo fin aún no pasó, con páginas de 50; no incluye canceladas ni historial realizado. La semana va de lunes a domingo y el mes es calendario. Las próximas 24 horas son un intervalo exacto desde el momento de la consulta.
