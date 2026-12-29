# Decisiones técnicas

## 001 — Aplicación web instalable

**Fecha:** 2026-12-28. **Decisión:** PWA con interfaz adaptable y Cloudflare Pages Functions para la API. **Motivo:** un solo código para teléfono y escritorio, instalación sencilla, actualizaciones centralizadas y compatibilidad con el proyecto Pages `agenda-aob`. **Revisar si:** los avisos o el dictado muestran límites en los teléfonos de la familia.

## 002 — Datos y aislamiento

**Decisión:** D1 con `user_id` en eventos; todas las consultas pasan por sesión autenticada. **Motivo:** varios usuarios con agendas separadas. La tabla de sesiones almacena únicamente el resumen criptográfico del token.

## 003 — Voz asistida y confirmación

**Decisión:** dictado del navegador y reconocimiento conservador de fecha relativa. **Motivo:** la voz puede entender mal nombres, fechas y horas. La app nunca guarda automáticamente lo dictado; muestra campos editables para confirmar. Soporte variable por navegador.

## 004 — Recordatorios

**Decisión:** no afirmar que los avisos están operativos hasta implementar y probar suscripciones Web Push, tarea programada, permisos y reintentos. **Motivo:** un recordatorio que parece activado pero no llega puede perjudicar al usuario.

## 005 — Dictado y duración coherente

**Fecha:** 2026-12-28. **Decisión:** analizar el texto solo cuando haya fecha y hora reconocibles, limpiar la expresión temporal del título y conservar el texto original editable. **Motivo:** una frase irrelevante dictada no debe reemplazar el nombre de la actividad. Al cambiar el inicio de una actividad nueva, el fin se calcula a una hora después hasta que la persona edite el fin; si la duración supera 24 horas, se muestra un error específico junto al campo. No hay guardado automático.

## 006 — Inicio conversacional con confirmación

**Fecha:** 2026-12-28. **Decisión:** micrófono y texto en el inicio, interpretación local limitada a crear eventos y consultar hoy/mañana, propuesta visible y segundo toque o segundo dictado de confirmación. La consulta lee actividades desde la API de la cuenta; la propuesta no se guarda ni se sincroniza hasta confirmar. **Motivo:** reducir escritura sin crear compromisos por un error de reconocimiento. El micrófono se activa únicamente al tocarlo y la voz sintetizada solo responde a una consulta hablada. Un navegador incompatible conserva el camino por texto y formulario. Los cruces siguen validándose en servidor.

## 007 — Completar frases sin inventar horarios

**Fecha:** 2026-12-28. **Decisión:** conservar temporalmente la frase incompleta en la página y pedir el dato faltante. Fechas concretas, numéricas y días de semana se interpretan localmente; horas entre 1 y 7 sin periodo piden aclaración. Una consulta de disponibilidad usa los eventos de la cuenta y puede preparar el horario libre para que el usuario diga el título después. **Motivo:** permitir una conversación breve sin guardar una fecha o una hora supuesta. El contexto no se guarda en D1 ni persiste al cerrar la página. Los recordatorios siguen fuera de esta entrega.

## 008 — Aviso visible y compartir sin conexión externa

**Fecha:** 2026-12-29. **Decisión:** mostrar compromisos de hoy y de dentro de dos días dentro de la PWA, permitir Meet opcional en la confirmación y ofrecer `.ics` y borrador `mailto:`. **Motivo:** dar utilidad inmediata sin simular notificaciones con la app cerrada ni acceso a una cuenta de correo no autorizada. Push y OAuth requieren infraestructura, permisos y pruebas por dispositivo; quedan diseñados en `FLUJO_Y_AVISOS.md`.

## 009 — Consultas de agenda sin recorte oculto

**Fecha:** 2026-12-29. **Decisión:** «todas mis citas» significa todas las pendientes que aún no terminan. El servidor cuenta el total y devuelve páginas de 50 por hora e ID, filtradas por la sesión. 24 horas es un intervalo móvil; semana y mes se consultan desde ahora hasta el siguiente lunes o primer día del mes. La voz resume tres resultados y la pantalla permite seguir viendo el resto. **Motivo:** una lectura interminable por voz y un límite de 12 meses habrían omitido citas o confundido al usuario.
