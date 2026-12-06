/* ==========================================================================
   Encuesta de producto — Marca Luxury
   Modernización Actividad 2 (Diseño Web II)

   Funcionalidades nuevas:
   1. Validación robusta por campo (mensajes en línea + atributos ARIA).
   2. Vista previa / confirmación antes de enviar (<dialog>).
   3. Persistencia de respuestas en localStorage (historial).
   4. Confirmación antes de eliminar una respuesta o todo el historial.
   5. Borrador automático del formulario y tema claro/oscuro persistentes.
   ========================================================================== */
'use strict';

/* ---------- Constantes y referencias al DOM ---------- */
const CLAVE_RESPUESTAS = 'luxury_encuestas_v1';
const CLAVE_BORRADOR = 'luxury_borrador_v1';
const CLAVE_TEMA = 'luxury_tema_v1';
const MIN_RETRO = 10;
const MAX_RETRO = 500;

const PRODUCTOS = { perfume: 'Perfume', crema: 'Crema', aceites: 'Aceites' };

const formulario = document.getElementById('formEncuesta');
const botonTema = document.getElementById('botonTema');
const textoTema = document.getElementById('textoTema');
const mensajeEstado = document.getElementById('mensajeEstado');
const listaRespuestas = document.getElementById('listaRespuestas');
const estadoVacio = document.getElementById('estadoVacio');
const contadorRespuestas = document.getElementById('contadorRespuestas');
const botonBorrarTodo = document.getElementById('botonBorrarTodo');
const contadorCaracteres = document.getElementById('contadorCaracteres');

const CAMPOS = ['nombre', 'edad', 'correo', 'trabajo', 'area', 'tipoProducto', 'textoRetroalimentacion'];
const ETIQUETAS = {
    nombre: 'Nombre',
    edad: 'Edad',
    correo: 'Correo',
    trabajo: 'Trabajo',
    area: 'Área',
    tipoProducto: 'Tipo de producto',
    textoRetroalimentacion: 'Retroalimentación'
};

let temporizadorEstado = null;

/* ---------- localStorage seguro (puede fallar o estar bloqueado) ---------- */
function leerAlmacen(clave, valorPorDefecto) {
    try {
        const crudo = localStorage.getItem(clave);
        return crudo === null ? valorPorDefecto : JSON.parse(crudo);
    } catch (error) {
        console.warn('No se pudo leer localStorage:', error);
        return valorPorDefecto;
    }
}

function escribirAlmacen(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
        return true;
    } catch (error) {
        console.warn('No se pudo escribir en localStorage:', error);
        return false;
    }
}

function borrarAlmacen(clave) {
    try {
        localStorage.removeItem(clave);
    } catch (error) {
        console.warn('No se pudo borrar de localStorage:', error);
    }
}

function cargarRespuestas() {
    const datos = leerAlmacen(CLAVE_RESPUESTAS, []);
    return Array.isArray(datos) ? datos : [];
}

/* ---------- 1. Validación ---------- */
const REGEX_NOMBRE = /^\p{L}[\p{L}\s'.-]{1,59}$/u;
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Devuelve '' si el valor es válido o el mensaje de error en caso contrario.
function validarCampo(id, valor) {
    const texto = String(valor).trim();

    switch (id) {
        case 'nombre':
            if (!texto) return 'Escribe tu nombre.';
            if (!REGEX_NOMBRE.test(texto)) return 'Usa solo letras (2 a 60 caracteres).';
            return '';
        case 'edad': {
            if (!texto) return 'Escribe tu edad.';
            const edad = Number(texto);
            if (!Number.isInteger(edad)) return 'La edad debe ser un número entero.';
            if (edad < 18 || edad > 99) return 'La edad debe estar entre 18 y 99 años.';
            return '';
        }
        case 'correo':
            if (!texto) return 'Escribe tu correo.';
            if (!REGEX_CORREO.test(texto)) return 'Ingresa un correo válido (ej. nombre@dominio.com).';
            return '';
        case 'trabajo':
        case 'area':
            if (!texto) return `Escribe tu ${ETIQUETAS[id].toLowerCase()}.`;
            if (texto.length < 2) return 'Debe tener al menos 2 caracteres.';
            return '';
        case 'tipoProducto':
            if (!texto) return 'Selecciona un tipo de producto.';
            if (!(texto in PRODUCTOS)) return 'Selecciona una opción de la lista.';
            return '';
        case 'textoRetroalimentacion':
            if (!texto) return 'Escribe tu retroalimentación.';
            if (texto.length < MIN_RETRO) return `Escribe al menos ${MIN_RETRO} caracteres (llevas ${texto.length}).`;
            if (texto.length > MAX_RETRO) return `Máximo ${MAX_RETRO} caracteres.`;
            return '';
        default:
            return '';
    }
}

function mostrarError(id, mensaje) {
    const campo = document.getElementById(id);
    const salida = document.getElementById(`error-${id}`);
    salida.textContent = mensaje;
    if (mensaje) {
        campo.setAttribute('aria-invalid', 'true');
    } else {
        campo.removeAttribute('aria-invalid');
    }
}

function validarFormulario() {
    let primerInvalido = null;
    CAMPOS.forEach((id) => {
        const mensaje = validarCampo(id, document.getElementById(id).value);
        mostrarError(id, mensaje);
        if (mensaje && !primerInvalido) primerInvalido = document.getElementById(id);
    });
    if (primerInvalido) primerInvalido.focus();
    return !primerInvalido;
}

function leerDatosFormulario() {
    const datos = {};
    CAMPOS.forEach((id) => {
        datos[id] = document.getElementById(id).value.trim();
    });
    datos.edad = Number(datos.edad);
    return datos;
}

/* ---------- Mensajes de estado ---------- */
function mostrarEstado(texto) {
    window.clearTimeout(temporizadorEstado);
    mensajeEstado.textContent = texto;
    // Sin texto no se muestra la barra de estado (evita una caja vacía).
    mensajeEstado.classList.toggle('visible', texto !== '');
    if (texto === '') return;
    temporizadorEstado = window.setTimeout(() => {
        mensajeEstado.textContent = '';
        mensajeEstado.classList.remove('visible');
    }, 4500);
}

/* ---------- 2 y 4. Diálogo de confirmación reutilizable ---------- */
const dialogo = document.getElementById('dialogoConfirmacion');
const dialogoTitulo = document.getElementById('dialogoTitulo');
const dialogoCuerpo = document.getElementById('dialogoCuerpo');
const dialogoAceptar = document.getElementById('dialogoAceptar');
const dialogoCancelar = document.getElementById('dialogoCancelar');

// Devuelve una promesa que resuelve true si la persona acepta.
function confirmar({ titulo, cuerpo, textoAceptar, textoCancelar, peligro = false }) {
    dialogoTitulo.textContent = titulo;
    dialogoCuerpo.replaceChildren(cuerpo);
    dialogoAceptar.textContent = textoAceptar;
    dialogoCancelar.textContent = textoCancelar;
    dialogoAceptar.classList.toggle('boton-peligro', peligro);

    // Respaldo para navegadores sin <dialog>: usa confirm() nativo.
    if (typeof dialogo.showModal !== 'function') {
        return Promise.resolve(window.confirm(`${titulo}\n\n${cuerpo.textContent}`));
    }

    return new Promise((resolver) => {
        dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'aceptar'), { once: true });
        dialogo.returnValue = 'cancelar';
        dialogo.showModal();
        // En acciones destructivas el foco inicial va a "Cancelar".
        (peligro ? dialogoCancelar : dialogoAceptar).focus();
    });
}

function crearResumen(datos) {
    const lista = document.createElement('dl');
    const filas = [
        ['Nombre', datos.nombre],
        ['Edad', String(datos.edad)],
        ['Correo', datos.correo],
        ['Trabajo', datos.trabajo],
        ['Área', datos.area],
        ['Producto', PRODUCTOS[datos.tipoProducto]],
        ['Opinión', datos.textoRetroalimentacion]
    ];
    filas.forEach(([etiqueta, valor]) => {
        const dt = document.createElement('dt');
        dt.textContent = etiqueta;
        const dd = document.createElement('dd');
        dd.textContent = valor; // textContent evita inyección de HTML
        lista.append(dt, dd);
    });
    return lista;
}

/* ---------- 3. Historial persistente ---------- */
function formatearFecha(iso) {
    const fecha = new Date(iso);
    return Number.isNaN(fecha.getTime())
        ? ''
        : fecha.toLocaleString('es-BO', { dateStyle: 'medium', timeStyle: 'short' });
}

function crearTarjeta(respuesta) {
    const articulo = document.createElement('article');
    articulo.className = 'respuesta';
    articulo.dataset.id = respuesta.id;

    const cabecera = document.createElement('header');
    const titulo = document.createElement('h3');
    titulo.textContent = `${PRODUCTOS[respuesta.tipoProducto] || 'Producto'} · ${respuesta.nombre}`;
    const hora = document.createElement('time');
    hora.dateTime = respuesta.fecha;
    hora.textContent = formatearFecha(respuesta.fecha);
    cabecera.append(titulo, hora);

    const datos = document.createElement('dl');
    [['Edad', respuesta.edad], ['Correo', respuesta.correo], ['Trabajo', respuesta.trabajo], ['Área', respuesta.area]]
        .forEach(([etiqueta, valor]) => {
            const dt = document.createElement('dt');
            dt.textContent = etiqueta;
            const dd = document.createElement('dd');
            dd.textContent = String(valor);
            datos.append(dt, dd);
        });

    const cita = document.createElement('blockquote');
    cita.textContent = respuesta.textoRetroalimentacion;

    const pie = document.createElement('footer');
    const botonEliminar = document.createElement('button');
    botonEliminar.type = 'button';
    botonEliminar.className = 'boton-secundario boton-peligro';
    botonEliminar.textContent = 'Eliminar';
    botonEliminar.setAttribute('aria-label', `Eliminar la retroalimentación de ${respuesta.nombre}`);
    botonEliminar.addEventListener('click', () => eliminarRespuesta(respuesta.id));
    pie.append(botonEliminar);

    articulo.append(cabecera, datos, cita, pie);
    return articulo;
}

function pintarHistorial() {
    const respuestas = cargarRespuestas();
    listaRespuestas.replaceChildren(...respuestas.map(crearTarjeta));
    contadorRespuestas.textContent = String(respuestas.length);
    const hayRespuestas = respuestas.length > 0;
    estadoVacio.hidden = hayRespuestas;
    botonBorrarTodo.hidden = !hayRespuestas;
}

async function eliminarRespuesta(id) {
    const respuestas = cargarRespuestas();
    const objetivo = respuestas.find((r) => r.id === id);
    if (!objetivo) return;

    const parrafo = document.createElement('p');
    parrafo.textContent = `¿Eliminar la retroalimentación de ${objetivo.nombre}? Esta acción no se puede deshacer.`;

    const aceptado = await confirmar({
        titulo: 'Eliminar retroalimentación',
        cuerpo: parrafo,
        textoAceptar: 'Sí, eliminar',
        textoCancelar: 'Cancelar',
        peligro: true
    });
    if (!aceptado) return;

    escribirAlmacen(CLAVE_RESPUESTAS, respuestas.filter((r) => r.id !== id));
    pintarHistorial();
    mostrarEstado('Retroalimentación eliminada.');
}

async function borrarTodo() {
    const total = cargarRespuestas().length;
    if (total === 0) return;

    const parrafo = document.createElement('p');
    parrafo.textContent = `Se eliminarán ${total} retroalimentación(es) guardada(s). Esta acción no se puede deshacer.`;

    const aceptado = await confirmar({
        titulo: 'Borrar todo el historial',
        cuerpo: parrafo,
        textoAceptar: 'Sí, borrar todo',
        textoCancelar: 'Cancelar',
        peligro: true
    });
    if (!aceptado) return;

    borrarAlmacen(CLAVE_RESPUESTAS);
    pintarHistorial();
    mostrarEstado('Historial borrado.');
}

/* ---------- Envío del formulario ---------- */
async function enviarDatos(evento) {
    evento.preventDefault();
    if (!validarFormulario()) {
        mostrarEstado('');
        return;
    }

    const datos = leerDatosFormulario();
    const aceptado = await confirmar({
        titulo: 'Revisa tu retroalimentación',
        cuerpo: crearResumen(datos),
        textoAceptar: 'Confirmar y enviar',
        textoCancelar: 'Volver a editar'
    });
    if (!aceptado) return;

    const respuesta = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fecha: new Date().toISOString(),
        ...datos
    };

    const respuestas = cargarRespuestas();
    respuestas.unshift(respuesta); // la más reciente primero
    const guardado = escribirAlmacen(CLAVE_RESPUESTAS, respuestas);

    pintarHistorial();
    formulario.reset();
    CAMPOS.forEach((id) => mostrarError(id, ''));
    actualizarContador();
    borrarAlmacen(CLAVE_BORRADOR);
    mostrarEstado(guardado
        ? '¡Gracias por su valiosa retroalimentación! Quedó guardada en este navegador.'
        : '¡Gracias! No se pudo guardar en este navegador (almacenamiento no disponible).');
}

/* ---------- Contador de caracteres y borrador ---------- */
function actualizarContador() {
    const longitud = document.getElementById('textoRetroalimentacion').value.length;
    contadorCaracteres.textContent = `${longitud} / ${MAX_RETRO} caracteres (mínimo ${MIN_RETRO})`;
    contadorCaracteres.classList.toggle('contador-limite', longitud >= MAX_RETRO);
}

function guardarBorrador() {
    const borrador = {};
    CAMPOS.forEach((id) => {
        borrador[id] = document.getElementById(id).value;
    });
    escribirAlmacen(CLAVE_BORRADOR, borrador);
}

function restaurarBorrador() {
    const borrador = leerAlmacen(CLAVE_BORRADOR, null);
    if (!borrador || typeof borrador !== 'object') return;
    CAMPOS.forEach((id) => {
        if (typeof borrador[id] === 'string') document.getElementById(id).value = borrador[id];
    });
}

/* ---------- 5. Tema claro / oscuro ---------- */
function aplicarTema(tema) {
    document.documentElement.setAttribute('data-theme', tema);
    const oscuro = tema === 'dark';
    botonTema.setAttribute('aria-pressed', String(oscuro));
    textoTema.textContent = oscuro ? 'Modo claro' : 'Modo oscuro';
}

function temaInicial() {
    const guardado = leerAlmacen(CLAVE_TEMA, null);
    if (guardado === 'dark' || guardado === 'light') return guardado;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

botonTema.addEventListener('click', () => {
    const nuevo = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    aplicarTema(nuevo);
    escribirAlmacen(CLAVE_TEMA, nuevo);
});

/* ---------- Eventos y arranque ---------- */
formulario.addEventListener('submit', enviarDatos);
botonBorrarTodo.addEventListener('click', borrarTodo);

CAMPOS.forEach((id) => {
    const campo = document.getElementById(id);
    // Valida al salir del campo y limpia el error en cuanto se corrige.
    campo.addEventListener('blur', () => {
        if (campo.value !== '' || campo.hasAttribute('aria-invalid')) {
            mostrarError(id, validarCampo(id, campo.value));
        }
    });
    campo.addEventListener('input', () => {
        if (campo.hasAttribute('aria-invalid')) mostrarError(id, validarCampo(id, campo.value));
        if (id === 'textoRetroalimentacion') actualizarContador();
        guardarBorrador();
    });
});

aplicarTema(temaInicial());
restaurarBorrador();
actualizarContador();
pintarHistorial();
