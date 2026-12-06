# Encuesta de producto — Marca Luxury (versión modernizada)

Actividad 2 de **Diseño Web II** — *Modernización de un proyecto frontend existente*.

Proyecto base: `11_lab_product_survey` del repositorio
[sehrishjaved19/learn-javascript](https://github.com/sehrishjaved19/learn-javascript/tree/main/11_lab_product_survey).

## Archivos

| Archivo | Contenido |
| --- | --- |
| `encuesta_producto.html` | Estructura semántica de la página (header, main, section, article, footer, form, dialog). |
| `encuesta_producto.css` | Estilos con variables CSS, tema claro/oscuro, animaciones y diseño responsive. |
| `encuesta_producto.js` | Validación, vista previa, historial en `localStorage`, confirmación de eliminación, borrador y tema. |

## Cómo ejecutarlo

1. Abre la carpeta en **VS Code**.
2. Con `encuesta_producto.html` abierto, pulsa **Go Live** (extensión *Live Server*).
   - También puede abrirse con doble clic, pero el comportamiento de `localStorage` con
     URL `file:` no está garantizado por los navegadores; Live Server es lo recomendable.
3. Abre las herramientas de desarrollo (F12) → pestaña **Consola**: no debe aparecer ningún error.

## Qué se modificó

### HTML (semántica y accesibilidad)
- `lang="es"`, `meta charset`, `meta viewport` y `meta description`.
- `<header>`, `<main>`, dos `<section>` con `aria-labelledby`, `<article>` por cada respuesta
  guardada, `<footer>`, `<fieldset>`/`<legend>`, `<dl>`, `<blockquote>`, `<time>`.
- `<form>` real con `novalidate` (antes no existía; los atributos `required` nunca se aplicaban).
- Enlace "Saltar al contenido", `aria-live`, `aria-describedby`, `aria-invalid`, `aria-pressed`.
- Se eliminó el `style="display:none"` en línea y los `<br>` usados como espaciado.

### CSS (tres mejoras)
1. **Variables CSS** (`:root` y `[data-theme="dark"]`): esquema de colores unificado y tema oscuro.
2. **Transiciones y animaciones**: `@keyframes aparecer`, transiciones en campos, botones y tarjetas;
   se respeta `prefers-reduced-motion`.
3. **Responsive mobile-first**: rejilla de dos columnas desde 641 px, ajustes bajo 400 px.
   (La media query original apuntaba a `.survey-container`, una clase inexistente.)

### JavaScript (funcionalidades nuevas)
1. Validación robusta por campo con mensajes en línea.
2. Vista previa/confirmación antes de enviar (`<dialog>`).
3. Persistencia de respuestas en `localStorage` (historial con contador).
4. Confirmación antes de eliminar una respuesta o todo el historial.
5. Borrador automático del formulario y tema claro/oscuro persistentes.
6. Correcciones: `textContent` en lugar de `innerHTML` (evita inyección de HTML), `Enter` ya no
   envía desde el `<textarea>`, el mensaje de agradecimiento solo aparece si el envío es válido.

## Créditos y licencia

Código base: *Learn_JavaScript exercises* (uso y adaptación con fines de aprendizaje, según su README original).
Modificaciones: ver el informe técnico en PDF entregado con esta actividad.
