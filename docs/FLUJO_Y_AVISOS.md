# Flujo de agenda, avisos y conexiones

## Experiencia de la persona

1. Inicia sesión en su celular o laptop. Cada cuenta ve solo sus eventos.
2. Habla o escribe una idea. La agenda pide los datos faltantes y muestra título, fecha, hora y enlace de Meet opcional.
3. La persona revisa y confirma, corrige en el formulario o cancela. El servidor comprueba cruces antes de guardar.
4. El evento aparece en el calendario. Desde la tarjeta puede abrir Meet, descargar un archivo `.ics` o preparar un correo para compartir. El correo se envía desde la app de correo del dispositivo y el usuario elige destinatarios.
5. Pregunta por próximas 24 horas, semana, mes o todas las próximas citas, o toca el botón correspondiente. La voz resume hasta tres; la lista visual permite ver más en páginas de 50.
6. Al abrir o volver a la agenda, la pantalla muestra compromisos pendientes de hoy y de dentro de dos días. Si tienen enlace, ofrece **Abrir Meet**.

## Lo que funciona ahora

- Avisos **dentro de la agenda** al cargarla o volver a ella. No dependen del permiso de notificaciones y no aparecen cuando la página está cerrada.
- Enlace HTTPS opcional en la propuesta de voz y en el formulario manual; se almacena en el evento de la cuenta.
- Archivo `.ics` para importar el evento al calendario del teléfono, incluyendo horario y enlace. Importar no sincroniza futuras ediciones hechas en Mi Agenda.
- **Compartir correo** abre un borrador en el cliente de correo. No envía nada por sí solo ni conecta la cuenta de Gmail.

## Próxima etapa: avisos con la app cerrada

- Pedir permiso explícito por dispositivo e instalar un service worker para recibir Web Push.
- Guardar suscripciones por usuario y dispositivo en D1, con cancelación y revocación.
- Definir preferencias por evento o cuenta: dos días antes, día del evento y, después, minutos antes; guardar zona horaria de cada cuenta y calcular el momento en UTC.
- Ejecutar un Worker programado con Cron Trigger que lea los avisos vencidos y envíe Push; registrar cada intento, evitar duplicados por evento/tipo/fecha y reintentar errores transitorios.
- Mostrar en la interfaz el estado real del permiso y del último envío. Probar Android e iPhone instalados con la app cerrada y el teléfono bloqueado. La entrega final también depende del navegador, sistema y conectividad.

Cloudflare documenta los [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) para un Worker con `scheduled()`; MDN describe [Push y service workers](https://developer.mozilla.org/es/docs/Web/API/Push_API). Este proyecto sigue usando Pages Functions para la API actual.

## Próxima etapa: Google Calendar, Meet e invitados

- Conectar Google mediante OAuth con consentimiento por cuenta; el correo usado para registrarse en Mi Agenda **no** concede acceso a su buzón ni calendario.
- Crear o vincular eventos en el calendario elegido por la persona y guardar el identificador externo para actualizar o cancelar sin duplicar.
- Solicitar un enlace Meet desde Calendar únicamente cuando el usuario lo pida. Conservar la opción de pegar un enlace propio. Pedir permiso antes de invitar a contactos y registrar qué correos fueron añadidos.
- Proteger y revocar credenciales; definir qué calendario es la fuente principal y cómo resolver cambios hechos desde Google o desde Mi Agenda.

La [guía oficial de Calendar](https://developers.google.com/workspace/calendar/api/guides/create-events) documenta creación de eventos y conferencias; la API de [inserción de eventos](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert) documenta asistentes y `sendUpdates`. No se ha activado OAuth ni envío automático de invitaciones en esta versión.

## Orden de implementación

1. Probar el flujo actual en teléfonos reales y recoger frases que la voz interprete mal.
2. Crear avisos Push con suscripciones y pruebas de entrega; luego habilitar el botón de permiso.
3. Integrar OAuth/Calendar/Meet con una cuenta de prueba y consentimiento explícito.
4. Sincronización bidireccional, invitados y reportes, con historial por evento.
