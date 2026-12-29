# Historial de cambios

Formato por versión: qué cambió, por qué y qué falta validar.

## 0.8.0 — 2026-12-29

- Consultas conversacionales y botones para próximas 24 horas, resto de semana, resto de mes y todas las próximas citas pendientes.
- API autenticada paginada sin corte de 12 meses; total y botón «Ver más citas». Lista por fecha y hora con acceso al día y a Meet.
- Respuesta hablada limitada a un resumen y primeras tres citas para mantenerla útil. Pruebas de interpretación, límites de rango y paginación.

## 0.7.0 — 2026-12-29

- Enlace de Meet opcional en la revisión conversacional, con validación HTTPS antes de guardar.
- Avisos visibles al abrir o volver a la agenda: actividades pendientes de hoy y de dentro de dos días; acceso directo a Meet.
- Opciones por evento para exportar `.ics` y abrir un borrador de correo, sin envío automático.
- Flujo de interacción y diseño de avisos Push, Google Calendar, Meet e invitados documentados por separado. Pruebas de agrupación y exportación.

## 0.6.0 — 2026-12-28

- Fechas expresadas como día de semana o número, horas con palabras y duraciones habladas; validación de fechas imposibles y aclaración para «a las 3» sin mañana/tarde.
- Conversación en dos o más intervenciones cuando faltan título, fecha u hora; botón para reiniciar. La frase incompleta no se guarda en la base.
- Consultas de actividades en fechas concretas y de disponibilidad. Si el horario está ocupado, informa el cruce y espacios libres; si está libre, permite completar la propuesta diciendo solo el título.
- Se bloquea el doble envío de una confirmación y se elimina el contexto de voz al cerrar sesión. Pruebas y documentación actualizadas.

## 0.5.0 — 2026-12-28

- Tarjeta conversacional en el inicio con micrófono, entrada por texto, ejemplo y estados de escucha. Propuesta visible; confirmación por botón o segunda pulsación de voz. Cancelar no guarda nada.
- Consultas «¿Qué tengo hoy/mañana?» desde la cuenta, con respuesta escrita y hablada cuando el navegador permite síntesis. Cruces detectados por la API se muestran por nombre y hora.
- Logo vectorial propio para la marca y la PWA; ajustes táctiles y de disposición para pantallas pequeñas.
- Resumen de próxima actividad con búsqueda de hasta 180 días; pruebas de comandos de voz, documentación y lista de revisión manual.

## 0.4.0 — 2026-12-28

- Dictado conservador: frases sin fecha y hora ya no reemplazan el título ni el horario; botón explícito para usar el texto como título.
- Fechas relativas o concretas, horas y duración opcional producen una propuesta editable. El texto original permanece a la vista; no se guarda automáticamente.
- Al cambiar el inicio de una actividad nueva, el fin queda una hora después. Las duraciones mayores de 24 horas muestran el error junto a los campos antes de enviar.
- Pruebas de voz para frase irrelevante, fecha de 2027, duración y fecha inválida. Documentación de uso y decisión técnica actualizadas.

## 0.3.5 — 2026-12-28

- Corregido el registro: Cloudflare Web Crypto rechaza PBKDF2 con más de 100.000 iteraciones; el código pedía 210.000, por lo que no guardaba ninguna cuenta.
- La derivación usa ahora 100.000 iteraciones, dentro del límite confirmado en producción.
- Retirada la ruta temporal de diagnóstico después de identificar el error.

## 0.3.4 — 2026-12-28

- La comprobación de salud verifica todas las columnas que usa la API, además de la existencia de tablas.

## 0.3.3 — 2026-12-28

- El registro distingue un correo ya existente de un error interno; no convierte cualquier fallo en “correo rechazado”.
- Se añadió prueba de cuenta duplicada para evitar sobrescribir una contraseña existente.

## 0.3.2 — 2026-12-28

- Comprobación `/api/health` de las tres tablas necesarias sin devolver datos de usuarios.
- Inicio de sesión devuelve error 401 para una cuenta inexistente sin ejecutar una derivación de contraseña innecesaria.
- Pruebas de ambas rutas para facilitar la revisión del primer registro.

## 0.3.1 — 2026-12-28

- Registro acepta contraseñas desde 8 caracteres en el formulario y en la API; se permiten contraseñas más largas.
- El mensaje ante un error 503 aclara que falta activar la base de datos y que la cuenta no se creó.

## 0.3.0 — 2026-12-28

### Incorporado

- Nueva identidad visual con colores verde profundo, menta y coral, portada de acceso y tarjetas legibles en celular.
- Calendario mensual navegable, salto a enero de 2027, puntos de actividad y selección de día.
- Vista de las actividades del día con acciones para editar, completar, cancelar y abrir el enlace de reunión.
- Resumen mensual y de la próxima actividad; formulario de creación adaptado a pantallas pequeñas.
- Dictado asistido con fechas relativas y fechas expresadas como «5 de enero de 2027», sujeto a confirmación antes de guardar.

### Estado de publicación

- Portada de Cloudflare Pages disponible. El registro depende todavía de conectar y migrar D1 con binding `DB`.
- Avisos automáticos siguen pendientes; no se presenta una función ficticia de recordatorios.

## 0.2.1 — 2026-12-28

- Corregidas las instrucciones de migración D1 con una plantilla local de configuración.
- La sesión persiste al reabrir la app móvil; cerrar sesión elimina el token del dispositivo.
- Añadidos `package-lock.json` y una comprobación automática en GitHub Actions (pruebas, sintaxis y compilación de Pages Functions).

## 0.2.0 — 2026-12-28

### Cambiado

- API adaptada a Cloudflare Pages Functions para el proyecto `agenda-aob`.
- Navegación inferior táctil para celular; campos y botones adecuados a pantallas pequeñas, áreas seguras, orientación y teclado móvil.
- Documentación con pasos precisos para conectar el repositorio a Pages y enlazar D1.

### Pendiente

- Confirmar despliegue real del sitio y vinculación D1 en la cuenta de Cloudflare.
- Probar Android e iPhone físicos; recordatorios automáticos siguen pendientes.

## 0.1.0 — 2026-12-28

### Incorporado

- Primera PWA móvil con cuentas, agenda individual y enlace de reunión.
- API con sesiones, operaciones de eventos, detección de cruces y horarios libres.
- Dictado opcional en navegadores compatibles y confirmación visual antes de guardar.
- Migración inicial de D1, pruebas de reglas de horario y documentación del proyecto.

### Validación pendiente

- Instalación y pruebas en los teléfonos reales.
- Envío de avisos automáticos y recuperación de acceso.
