# Historial de cambios

Formato por versión: qué cambió, por qué y qué falta validar.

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
