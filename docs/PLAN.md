# Plan de entregas

## Entrega 1 — base local (implementada)

Registro, inicio, eventos, cruces, horarios libres, enlace de Meet, dictado asistido y calendario mensual. La interfaz está publicada en Pages y D1 está enlazada; las cuentas ya funcionan. La voz propone título y horario solo cuando reconoce ambos datos y exige revisión. Verificar con `npm test` y pruebas manuales en celular.

## Entrega 1.5 — inicio conversacional (implementada)

Acción de voz y texto en el panel principal, consulta de hoy/mañana, confirmación de voz o toque, respuesta hablada cuando existe soporte, edición de detalles y mensaje ante cruce. No hay escucha permanente ni creación sin confirmación.

## Entrega 1.6 — conversación contextual (implementada)

Fechas habladas y numéricas, días de semana, hora con palabras, duración, preguntas de agenda por fecha y disponibilidad con sugerencias. Si faltan datos, pide el siguiente y conserva la frase dentro de la sesión de la página. Se mantiene confirmación explícita y bloqueo de cruces en servidor.

## Entrega 1.7 — revisión, avisos visibles y compartir (implementada)

Enlace Meet opcional en la confirmación rápida, avisos de hoy y de dentro de dos días al abrir/volver a la agenda, acceso directo a Meet, exportación `.ics` y borrador de correo. Ver [flujo y avisos](FLUJO_Y_AVISOS.md) para límites y pasos de integración.

## Entrega 1.8 — consultas por período (implementada)

Voz y botones para 24 horas, semana, mes y todas las próximas pendientes. API autenticada con paginación de 50, total y orden estable; resumen hablado de las primeras y lista visible con acceso al día y Meet.

## Entrega 2 — avisos fiables (prioridad máxima)

Preferencias por cuenta y por evento: 2 días antes, mismo día y minutos antes. Web Push con permiso explícito y suscripciones por dispositivo. Tarea programada que respete zona horaria; registro de entrega, reintentos e idempotencia. Probar en Android y iPhone instalados, con app cerrada y teléfono bloqueado. Incorporar aviso visible cuando permisos estén desactivados.

## Entrega 3 — acceso y comodidad

Verificar correo, recuperación de contraseña, límite de intentos, sesiones por dispositivo y cierre remoto. Ampliar interpretación de voz a recurrencias y cambios de eventos existentes con confirmación. Eventos recurrentes y reportes semanales.

## Entrega 4 — conexiones opcionales

Agenda compartida con invitación y permisos, sincronización con Google Calendar, propuesta de enlaces Meet y respaldo/exportación. Requerirá autorización explícita del dueño de la agenda para compartir sus eventos.

## Forma de trabajar

Una rama y un cambio coherente por función. Antes de fusionar: actualizar este plan si cambia el alcance, agregar prueba de comportamiento cuando corresponda, revisar en celular y resumir cambios en `CHANGELOG.md`. No registrar datos reales ni claves en Git.
