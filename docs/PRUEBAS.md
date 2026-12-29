# Revisión de la versión 0.8.0

Antes de entregar una nueva versión, ejecutar `npm test`, `npm run check` y `git diff --check`. Revisar la compilación de GitHub Actions y la respuesta de `/api/health` en producción.

## En un teléfono real con sesión iniciada

1. Tocar **Hablar**, permitir el micrófono y decir «Reunión con Ana mañana a las 10». Ver la propuesta y comprobar fecha, hora y título. Confirmar con botón; revisar el calendario.
2. Repetir con otra actividad y confirmar con la segunda pulsación del micrófono diciendo «confirmar». Verificar que exista una sola actividad.
3. Probar «cancelar» ante una propuesta. Verificar que no aparezca en el calendario.
4. Preguntar «¿Qué tengo hoy?» y «¿Qué tengo mañana?». Comprobar texto y audio según soporte del navegador.
5. Intentar el mismo horario de una actividad existente. Debe mostrar el cruce y no crear otra. Usar **Editar detalles** para corregir la hora.
6. Decir una frase sin fecha. No debe guardar; debe mostrar ayuda. Probar la entrada por texto y el formulario manual.
7. Decir «reunión con Juan» y después «el próximo viernes a las tres de la tarde». Revisar la propuesta. Decir «cancelar» y verificar que no se guarde.
8. Preguntar «¿Estoy libre mañana a las 11?». Si está libre, decir «reunión con Ana» y revisar que conserve el horario. Si está ocupado, comprobar que muestre el cruce y alternativas.
9. Probar con 320 px de ancho, orientación vertical y horizontal, teclado abierto, navegador Android y Safari en iPhone. Verificar botones, scroll, permiso de micrófono y lectura.

La prueba automatizada cubre interpretación y compilación. Este archivo distingue claramente las comprobaciones que aún requieren teléfonos físicos.

10. Crear una actividad con enlace Meet desde la tarjeta de confirmación; comprobar que se abra desde la tarjeta del evento. Un enlace que no empiece con HTTPS debe mostrar error.
11. Crear una actividad para hoy y otra para dentro de dos días; volver a abrir la agenda y comprobar los dos avisos. Una actividad realizada o cancelada no debe aparecer.
12. Descargar `.ics` e importarlo al calendario del teléfono; comprobar hora y enlace. Tocar **Compartir correo** y revisar el borrador antes de enviarlo.

13. Consultar por voz y por botones 24 horas, semana, mes y todas las próximas. Revisar límites de domingo/lunes y diciembre/enero, lista «Ver más» y acceso a Meet.
