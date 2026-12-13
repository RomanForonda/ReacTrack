// =============================================================
//  ReacTrack · app.js
//  COMPORTAMIENTO principal de la aplicación (versión 0.6).
//
//  Idea general:
//   - Cada experimento es un objeto de JavaScript: { id, codigo, fecha, ... }.
//   - Todos los experimentos están en la lista "experimentos".
//   - Esa lista se guarda en el navegador (localStorage) como texto JSON.
//   - Hay cuatro "vistas" en index.html: cuaderno, cuadernos, búsqueda
//     y editor. Solo se ve una a la vez (las demás llevan "hidden").
//
//  Otros archivos:
//   - componentes.js → tabla de reactivos, disolventes y productos
//   - cuadernos.js   → cuadernos (proyectos)
//   - busqueda.js    → búsqueda en todos los cuadernos
//   - copias.js      → copia de seguridad completa
//   - estructuras.js → dibujo de moléculas y esquemas
//   - pubchem.js     → conexión con PubChem
//   - archivos.js    → papers y fotos (IndexedDB)
// =============================================================


// -------------------------------------------------------------
// 1. AJUSTES QUE PUEDES CAMBIAR
// -------------------------------------------------------------

// Prefijo de códigos para el primer cuaderno (cada cuaderno tiene el suyo).
const PREFIJO_CODIGO = 'EXP';

// Campos "sencillos" del formulario. Cada nombre coincide con un name="..."
// de index.html. Si añades un campo nuevo al HTML, añade aquí su nombre
// y se guardará y cargará automáticamente.
const CAMPOS = [
  'codigo', 'fecha', 'titulo', 'estado', 'cuadernoId', 'escala',
  'temperatura', 'tiempo', 'unidadTiempo', 'atmosfera',
  'procedimiento', 'purificacion', 'purificacionDetalles', 'observaciones',
];

// Nombre con el que se guardan los datos dentro del navegador.
const CLAVE_ALMACEN = 'reactrack-experimentos';


// -------------------------------------------------------------
// 2. GUARDAR Y CARGAR DATOS
// -------------------------------------------------------------

function cargarExperimentos() {
  const texto = localStorage.getItem(CLAVE_ALMACEN);
  return texto ? JSON.parse(texto) : [];
}

function guardarExperimentos() {
  localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(experimentos));
}

// Mete un experimento en la lista: si ya existe (mismo id) lo sustituye,
// si no, lo añade al final.
function ponerEnLista(experimento) {
  const posicion = experimentos.findIndex(e => e.id === experimento.id);
  if (posicion >= 0) {
    experimentos[posicion] = experimento;
  } else {
    experimentos.push(experimento);
  }
}

// Deja los datos al día: adapta los formatos de versiones anteriores y
// se asegura de que cada reacción tenga cuaderno. Al arrancar y al importar.
function prepararDatos() {
  let hayCambios = false;
  for (const exp of experimentos) {
    if (migrarExperimento(exp)) hayCambios = true; // (componentes.js)
  }
  if (hayCambios) guardarExperimentos();
  prepararCuadernos(); // (cuadernos.js)
}

let experimentos = cargarExperimentos(); // todos los experimentos
let actual = null;                       // el que está abierto en el editor
let hayCambiosSinGuardar = false;
let modoLectura = false;                 // true = reacción cerrada, no se puede editar


// -------------------------------------------------------------
// 3. ELEMENTOS DE LA PÁGINA
// -------------------------------------------------------------
// document.getElementById('x') busca en index.html el elemento con id="x".

const listaExperimentos = document.getElementById('lista-experimentos');
const mensajeVacio = document.getElementById('mensaje-vacio');
const menuPrincipal = document.getElementById('menu-principal');
const formulario = document.getElementById('formulario');
const esquema = document.getElementById('esquema');
const botonBorrar = document.getElementById('btn-borrar');
const botonGuardar = document.getElementById('btn-guardar');
const listaPapers = document.getElementById('lista-papers');
const galeriaFotos = document.getElementById('galeria-fotos');


// -------------------------------------------------------------
// 4. PEQUEÑAS UTILIDADES
// -------------------------------------------------------------

// Crea un elemento HTML. Usa textContent (no innerHTML) para el texto:
// así, si alguien escribe "<" en un título, no rompe la página.
function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto) elemento.textContent = texto;
  return elemento;
}

// Fecha de hoy en formato AAAA-MM-DD (hora local, no UTC).
function hoy() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// "2026-12-13T14:02:00.000Z" → "13/12/26, 15:02" (en la hora local)
function fechaHoraLegible(iso) {
  return new Date(iso).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
}

// Identificador único interno (el usuario no lo ve).
function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Tamaño de archivo legible: 350 KB, 2.4 MB...
function formatearTamano(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

// Icono de candado (para las reacciones cerradas)
const SVG_CANDADO = `<svg class="icono-candado" viewBox="0 0 24 24" aria-label="Cerrada">
  <path d="M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>`;


// -------------------------------------------------------------
// 5. NAVEGACIÓN ENTRE VISTAS (menú principal)
// -------------------------------------------------------------

const VISTAS = ['vista-cuaderno', 'vista-cuadernos', 'vista-busqueda', 'vista-editor'];
let vistaActiva = 'vista-cuaderno';
let vistaAnterior = 'vista-cuaderno'; // a dónde vuelve "← Volver" desde el editor

// Muestra una vista, oculta las demás y la rellena con datos al día.
function mostrarVista(idVista) {
  if (vistaActiva === 'vista-editor' && idVista !== 'vista-editor') {
    liberarUrlsTemporales(); // salimos del editor: liberar fotos y PDFs en memoria
  }
  if (idVista === 'vista-editor' && vistaActiva !== 'vista-editor') {
    vistaAnterior = vistaActiva;
  }
  vistaActiva = idVista;

  for (const id of VISTAS) {
    document.getElementById(id).hidden = id !== idVista;
  }
  // El menú se oculta en el editor (para eso está "← Volver")
  menuPrincipal.hidden = idVista === 'vista-editor';
  for (const boton of menuPrincipal.querySelectorAll('button')) {
    boton.classList.toggle('activo', boton.dataset.vista === idVista);
  }

  // Rellenar la vista (después de mostrarla: los esquemas necesitan estar visibles)
  if (idVista === 'vista-cuaderno') pintarCuaderno();
  if (idVista === 'vista-cuadernos') pintarCuadernos();
  if (idVista === 'vista-busqueda') pintarBusqueda();
  window.scrollTo(0, 0);
}

menuPrincipal.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button');
  if (boton) mostrarVista(boton.dataset.vista);
});


// -------------------------------------------------------------
// 6. VISTA "CUADERNO": las reacciones del cuaderno actual
// -------------------------------------------------------------

function pintarCuaderno() {
  const cuaderno = cuadernoActual();
  document.getElementById('nombre-cuaderno-actual').textContent = cuaderno.nombre;
  document.getElementById('descripcion-cuaderno-actual').textContent = cuaderno.descripcion;

  const suyos = experimentosDelCuaderno(cuaderno.id)
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')); // más recientes primero

  listaExperimentos.innerHTML = ''; // vaciar antes de volver a dibujar
  for (const exp of suyos) {
    listaExperimentos.append(crearTarjetaExperimento(exp));
  }
  mensajeVacio.hidden = suyos.length > 0;
}

// Tarjeta de un experimento (se usa aquí y en la búsqueda).
function crearTarjetaExperimento(exp, mostrarCuaderno = false) {
  const etiquetaEstado = crear('span', 'etiqueta-estado', exp.estado);
  etiquetaEstado.dataset.estado = exp.estado; // styles.css lo usa para el color

  const derecha = crear('span', 'tarjeta-estado');
  if (exp.cerrado) derecha.innerHTML = SVG_CANDADO; // HTML nuestro: seguro
  derecha.append(etiquetaEstado);

  const cabecera = crear('div', 'tarjeta-cabecera');
  cabecera.append(crear('strong', '', exp.codigo), derecha);

  // Línea inferior: (cuaderno), fecha, rendimiento, papers y fotos
  const detalles = [exp.fecha];
  if (mostrarCuaderno) detalles.unshift(buscarCuaderno(exp.cuadernoId)?.nombre); // unshift: al principio
  const rendimientos = (exp.componentes ?? [])
    .filter(c => c.rol === 'producto')
    .map(rendimiento)
    .filter(Number.isFinite);
  if (rendimientos.length) {
    detalles.push('Rend. ' + rendimientos.map(r => r.toFixed(0) + ' %').join(' / '));
  }
  const adjuntos = exp.adjuntos ?? [];
  const numPapers = adjuntos.filter(a => a.categoria === 'paper').length;
  const numFotos = adjuntos.filter(a => a.categoria === 'foto').length;
  if (numPapers) detalles.push(`${numPapers} ${numPapers === 1 ? 'paper' : 'papers'}`);
  if (numFotos) detalles.push(`${numFotos} ${numFotos === 1 ? 'foto' : 'fotos'}`);

  const miniEsquema = crear('div', 'esquema compacto');

  const tarjeta = crear('li', 'tarjeta');
  tarjeta.append(
    cabecera,
    crear('div', '', exp.titulo || '(sin título)'),
    miniEsquema,
    crear('div', 'texto-suave', detalles.filter(Boolean).join(' · ')),
  );
  // structuredClone hace una copia: lo que se edite no toca el original hasta "Guardar".
  tarjeta.addEventListener('click', () => abrirEditor(structuredClone(exp)));

  // El esquema se dibuja justo después de que la tarjeta entre en la página
  // (requestAnimationFrame = "en cuanto el navegador vaya a pintar"), porque
  // los dibujos solo se pueden recortar a su tamaño si ya están visibles.
  requestAnimationFrame(() => {
    const hayEsquema = construirEsquema(miniEsquema, exp, ESCALA_MINI);
    miniEsquema.hidden = !hayEsquema;
    if (hayEsquema) encajarEsquema(miniEsquema);
  });
  return tarjeta;
}


// -------------------------------------------------------------
// 7. VISTA DE EDITOR
// -------------------------------------------------------------

function abrirEditor(experimento) {
  migrarExperimento(experimento); // por si viene de una versión anterior
  actual = experimento;
  modoLectura = Boolean(experimento.cerrado);

  // Opciones del selector de cuaderno (antes de rellenar los campos)
  rellenarSelectCuadernos(formulario.elements.cuadernoId);

  // Rellenar los campos sencillos
  for (const campo of CAMPOS) {
    const elemento = formulario.elements[campo];
    elemento.value = experimento[campo] ?? '';
    // Un <select> sin valor guardado (experimentos antiguos) → primera opción
    if (elemento.tagName === 'SELECT' && elemento.selectedIndex === -1) {
      elemento.selectedIndex = 0;
    }
  }

  // Rellenar la tabla de componentes (una fila vacía si no hay ninguno)
  cuerpoComponentes.innerHTML = '';
  for (const componente of experimento.componentes ?? []) {
    anadirFilaComponente(componente);
  }
  if (cuerpoComponentes.rows.length === 0) {
    anadirFilaComponente();
  }

  // Papers y fotos
  experimento.adjuntos = experimento.adjuntos ?? [];
  archivosPendientes.clear();
  archivosABorrar = [];
  pintarAdjuntos();

  mostrarPestana('panel-datos');
  aplicarModoLectura();
  recalcularComponentes();
  hayCambiosSinGuardar = false;
  mostrarVista('vista-editor');
  pintarEsquema();
  completarSeguridadPendiente(); // pictogramas de compuestos antiguos (componentes.js)
}

// Todo lo que hay ahora mismo en el formulario, como objeto.
function leerFormulario() {
  const datos = {};
  for (const campo of CAMPOS) {
    datos[campo] = formulario.elements[campo].value;
  }
  datos.componentes = leerComponentes();
  return datos;
}

// Esquema de reacción del editor, con lo que haya ahora mismo en el formulario.
// (La función que lo construye está en estructuras.js.)
function pintarEsquema() {
  const hayAlgo = construirEsquema(esquema, leerFormulario());
  document.getElementById('sin-esquema').hidden = hayAlgo;
}

// Redibujar en cada pulsación de tecla sería un desperdicio: esperamos
// a que pasen 400 ms sin escribir y entonces redibujamos una sola vez.
let temporizadorEsquema;
function programarEsquema() {
  clearTimeout(temporizadorEsquema);
  temporizadorEsquema = setTimeout(pintarEsquema, 400);
}

// Copia lo que hay en el formulario al experimento actual y lo guarda.
// Es "async" porque guardar archivos en IndexedDB lleva un momento.
async function guardarActual() {
  Object.assign(actual, leerFormulario()); // copia todos los datos del formulario
  actual.modificado = new Date().toISOString(); // fecha y hora de la última edición

  // Primero los archivos. Si fallan (p. ej. sin espacio), se lanza un
  // error y el experimento no se guarda a medias.
  for (const [id, archivo] of archivosPendientes) {
    await guardarArchivo(id, archivo);
  }
  for (const id of archivosABorrar) {
    await borrarArchivo(id);
  }
  archivosPendientes.clear();
  archivosABorrar = [];

  registrarCierre();
  ponerEnLista(actual);
  guardarExperimentos();
  hayCambiosSinGuardar = false;
}


// -------------------------------------------------------------
// 8. REACCIONES CERRADAS (solo lectura)
//   Al guardar una reacción como "Terminado" queda cerrada: no se puede
//   modificar sin desbloquearla, y cada cierre/desbloqueo queda anotado
//   en su historial, como en un cuaderno de papel firmado.
// -------------------------------------------------------------

// Anota en el historial si la reacción se cierra o se reabre al guardar.
function registrarCierre() {
  const ahora = new Date().toISOString();
  actual.historial = actual.historial ?? [];
  if (actual.estado === 'Terminado') {
    actual.cerrado = ahora;
    actual.historial.push({ fecha: ahora, accion: 'Cerrada' });
  } else if (actual.cerrado) {
    delete actual.cerrado;
    actual.historial.push({ fecha: ahora, accion: `Reabierta (estado: ${actual.estado})` });
  }
}

// Activa o desactiva la edición y muestra el aviso de reacción cerrada.
function aplicarModoLectura() {
  // Un <fieldset disabled> desactiva todos los campos y botones que contiene
  for (const grupo of formulario.querySelectorAll('.panel fieldset')) {
    grupo.disabled = modoLectura;
  }
  botonGuardar.hidden = modoLectura;
  // "Borrar" solo si se puede editar y la reacción ya estaba guardada
  botonBorrar.hidden = modoLectura || !experimentos.some(e => e.id === actual.id);

  const aviso = document.getElementById('aviso-cerrado');
  aviso.hidden = !actual.cerrado;
  if (!actual.cerrado) return;

  document.getElementById('texto-cerrado').textContent = modoLectura
    ? `Reacción cerrada el ${fechaHoraLegible(actual.cerrado)}: solo lectura.`
    : 'Reacción desbloqueada. Al guardarla como «Terminado» se volverá a cerrar.';
  document.getElementById('btn-desbloquear').hidden = !modoLectura;

  const historial = document.getElementById('historial-cerrado');
  historial.innerHTML = '';
  for (const entrada of actual.historial ?? []) {
    historial.append(crear('li', '', `${fechaHoraLegible(entrada.fecha)} · ${entrada.accion}`));
  }
}

document.getElementById('btn-desbloquear').addEventListener('click', () => {
  if (!confirm('Esta reacción está cerrada. ¿Desbloquearla para editarla?\nQuedará anotado en su historial.')) {
    return;
  }
  modoLectura = false;
  actual.historial = actual.historial ?? [];
  actual.historial.push({ fecha: new Date().toISOString(), accion: 'Desbloqueada para editar' });
  hayCambiosSinGuardar = true;
  aplicarModoLectura();
});


// -------------------------------------------------------------
// 9. DUPLICAR (repetir una reacción o cambiarle la escala)
// -------------------------------------------------------------

function duplicarActual() {
  if (hayCambiosSinGuardar &&
      !confirm('Esta reacción tiene cambios sin guardar, que se perderán. ¿Duplicarla igualmente?')) {
    return;
  }
  const datos = leerFormulario();

  // Preguntar la escala de la copia (si la reacción tiene escala)
  const escalaActual = parseFloat(datos.escala);
  let factor = 1;
  if (escalaActual > 0) {
    const respuesta = prompt(
      `Escala de la copia (mmol del limitante).\nDéjala en ${escalaActual} para repetir la reacción tal cual:`,
      escalaActual,
    );
    if (respuesta === null) return; // pulsó "Cancelar"
    const escalaNueva = parseFloat(respuesta.replace(',', '.'));
    if (!(escalaNueva > 0)) {
      alert('Escala no válida.');
      return;
    }
    factor = escalaNueva / escalaActual;
    datos.escala = String(escalaNueva);
  }

  const cuaderno = buscarCuaderno(datos.cuadernoId) ?? cuadernoActual();
  const nota = factor === 1 ? '' : ` a escala ×${texto(factor, 3)}`;
  abrirEditor({
    ...datos, // "..." copia aquí todos los datos de la reacción
    id: nuevoId(),
    cuadernoId: cuaderno.id,
    codigo: siguienteCodigo(cuaderno),
    fecha: hoy(),
    estado: 'Planificado',
    componentes: escalarComponentes(datos.componentes, factor), // (componentes.js)
    observaciones: `Duplicada de ${actual.codigo}${nota}.`,
    adjuntos: [],
    creado: new Date().toISOString(),
  });
  hayCambiosSinGuardar = true; // la copia aún no está guardada
}

document.getElementById('btn-duplicar').addEventListener('click', duplicarActual);


// -------------------------------------------------------------
// 10. PESTAÑAS, PAPERS Y FOTOS
// -------------------------------------------------------------

// Muestra un panel (pestaña) y oculta los demás.
function mostrarPestana(idPanel) {
  for (const panel of formulario.querySelectorAll('.panel')) {
    panel.hidden = panel.id !== idPanel;
  }
  for (const pestana of formulario.querySelectorAll('.pestana')) {
    pestana.classList.toggle('activa', pestana.dataset.panel === idPanel);
  }
}

// Los archivos añadidos no se guardan hasta pulsar "Guardar".
// Mientras tanto se quedan aquí, en memoria:
const archivosPendientes = new Map(); // id → archivo nuevo, aún sin guardar
let archivosABorrar = [];             // ids de archivos quitados, se borran al guardar

// Para mostrar un archivo guardado, el navegador crea una dirección
// temporal "blob:...". Las apuntamos para liberarlas cuando ya no hagan falta.
let urlsTemporales = [];
let turnoPintado = 0;

function liberarUrlsTemporales() {
  turnoPintado++; // cancela un pintado que estuviera a medias
  for (const url of urlsTemporales) URL.revokeObjectURL(url);
  urlsTemporales = [];
}

// Añade a "actual" los archivos elegidos (categoria: 'paper' o 'foto').
function anadirAdjuntos(archivos, categoria) {
  for (const archivo of archivos) {
    const id = nuevoId();
    actual.adjuntos.push({
      id,
      nombre: archivo.name,
      tipo: archivo.type,
      tamano: archivo.size,
      categoria,
      fecha: hoy(),
    });
    archivosPendientes.set(id, archivo);
  }
  hayCambiosSinGuardar = true;
  pintarAdjuntos();
}

function quitarAdjunto(id) {
  const adjunto = actual.adjuntos.find(a => a.id === id);
  if (!confirm(`¿Quitar «${adjunto.nombre}» de este experimento?`)) return;

  actual.adjuntos = actual.adjuntos.filter(a => a.id !== id);
  if (archivosPendientes.has(id)) {
    archivosPendientes.delete(id); // nunca llegó a guardarse
  } else {
    archivosABorrar.push(id);      // se borrará de verdad al pulsar "Guardar"
  }
  hayCambiosSinGuardar = true;
  pintarAdjuntos();
}

// Botón ✕ para quitar un adjunto.
function crearBotonQuitarAdjunto(id) {
  const boton = crear('button', 'btn-quitar quitar-adjunto', '✕');
  boton.type = 'button';
  boton.title = 'Quitar';
  boton.dataset.id = id;
  return boton;
}

// Dibuja la lista de papers y la galería de fotos.
async function pintarAdjuntos() {
  liberarUrlsTemporales();
  const turno = turnoPintado;

  // 1) Conseguir una dirección para cada archivo (de memoria o de IndexedDB)
  const urls = new Map();
  for (const adjunto of actual.adjuntos) {
    try {
      const archivo = archivosPendientes.get(adjunto.id) ?? await leerArchivo(adjunto.id);
      if (archivo) urls.set(adjunto.id, URL.createObjectURL(archivo));
    } catch (error) {
      // Si no se puede leer, se muestra sin enlace.
    }
  }
  // Si mientras tanto se pidió otro pintado (o se cerró el editor), este ya no vale
  if (turno !== turnoPintado) {
    for (const url of urls.values()) URL.revokeObjectURL(url);
    return;
  }
  urlsTemporales = [...urls.values()];

  const papers = actual.adjuntos.filter(a => a.categoria === 'paper');
  const fotos = actual.adjuntos.filter(a => a.categoria === 'foto');

  // 2) Papers: una fila por PDF. Al pulsar el nombre se abre en otra pestaña.
  listaPapers.innerHTML = '';
  for (const paper of papers) {
    const nombre = crear('a', 'adjunto-nombre', paper.nombre);
    if (urls.has(paper.id)) {
      nombre.href = urls.get(paper.id);
      nombre.target = '_blank';
    } else {
      nombre.textContent += ' (no está en este dispositivo)';
    }
    const fila = crear('li', 'adjunto');
    fila.append(
      nombre,
      crear('span', 'texto-suave', formatearTamano(paper.tamano)),
      crearBotonQuitarAdjunto(paper.id),
    );
    listaPapers.append(fila);
  }

  // 3) Fotos: una miniatura por foto. Al pulsarla se abre a tamaño completo.
  galeriaFotos.innerHTML = '';
  for (const foto of fotos) {
    const figura = crear('figure', 'foto');
    if (urls.has(foto.id)) {
      const enlace = crear('a');
      enlace.href = urls.get(foto.id);
      enlace.target = '_blank';
      const imagen = crear('img');
      imagen.src = urls.get(foto.id);
      imagen.alt = foto.nombre;
      imagen.loading = 'lazy';
      enlace.append(imagen);
      figura.append(enlace);
    } else {
      figura.append(crear('div', 'foto-ausente', 'No está en este dispositivo'));
    }
    figura.append(crear('figcaption', 'texto-suave', foto.nombre), crearBotonQuitarAdjunto(foto.id));
    galeriaFotos.append(figura);
  }

  // 4) Contadores de las pestañas y mensajes de "aún no hay..."
  document.getElementById('contador-papers').textContent = papers.length || '';
  document.getElementById('contador-fotos').textContent = fotos.length || '';
  document.getElementById('sin-papers').hidden = papers.length > 0;
  document.getElementById('sin-fotos').hidden = fotos.length > 0;
}


// -------------------------------------------------------------
// 11. EVENTOS: qué pasa al pulsar botones o escribir
// -------------------------------------------------------------

document.getElementById('btn-nuevo').addEventListener('click', () => {
  abrirEditor({
    id: nuevoId(),
    cuadernoId: idCuadernoActual,
    codigo: siguienteCodigo(cuadernoActual()),
    fecha: hoy(),
    estado: 'Planificado',
    componentes: [],
    adjuntos: [],
    creado: new Date().toISOString(),
  });
});

// Un solo "escuchador" para los clics dentro del formulario:
// botones ✕ (tabla y adjuntos) y pestañas.
formulario.addEventListener('click', (evento) => {
  const objetivo = evento.target;

  if (objetivo.classList.contains('quitar-adjunto')) {
    quitarAdjunto(objetivo.dataset.id);
  } else if (objetivo.classList.contains('btn-quitar')) {
    objetivo.closest('tr').remove();
    recalcularComponentes();
    pintarEsquema();
    hayCambiosSinGuardar = true;
  }

  // closest: por si se pulsa sobre el número (el <span>) dentro de la pestaña
  const pestana = objetivo.closest('.pestana');
  if (pestana) {
    mostrarPestana(pestana.dataset.panel);
    // El esquema solo se puede ajustar bien si está visible: redibujarlo al volver
    if (pestana.dataset.panel === 'panel-datos') pintarEsquema();
  }
});

// Elegir archivos → añadirlos al experimento
document.getElementById('input-papers').addEventListener('change', (evento) => {
  anadirAdjuntos(evento.target.files, 'paper');
  evento.target.value = ''; // permite volver a elegir el mismo archivo
});

document.getElementById('input-fotos').addEventListener('change', (evento) => {
  anadirAdjuntos(evento.target.files, 'foto');
  evento.target.value = '';
});

// Si al pulsar "Guardar" falta algún dato obligatorio (el código),
// vuelve a la pestaña "Experimento" para que se vea el aviso.
botonGuardar.addEventListener('click', () => {
  if (!formulario.checkValidity()) {
    mostrarPestana('panel-datos');
  }
});

// Pulsar Enter en un campo no guarda el formulario: solo termina de escribir.
formulario.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter' && evento.target.tagName === 'INPUT') {
    evento.preventDefault();
    evento.target.blur(); // al salir del campo se dispara "change"
  }
});

// Cualquier cosa que se escriba en el formulario → recalcular y redibujar el esquema.
formulario.addEventListener('input', () => {
  recalcularComponentes();
  programarEsquema();
  hayCambiosSinGuardar = true;
});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // evita que el navegador recargue la página
  if (formulario.elements.estado.value === 'Terminado' &&
      !confirm('Al guardarla como «Terminado», la reacción quedará CERRADA (solo lectura).\n' +
               'Podrás desbloquearla, pero quedará anotado. ¿Continuar?')) {
    return;
  }
  botonGuardar.disabled = true; // evita guardar dos veces con un doble clic
  try {
    await guardarActual();
    mostrarVista(vistaAnterior);
  } catch (error) {
    alert('No se pudieron guardar los archivos (¿falta espacio en el dispositivo?).\n' + error.message);
  } finally {
    botonGuardar.disabled = false;
  }
});

document.getElementById('btn-volver').addEventListener('click', () => {
  if (hayCambiosSinGuardar && !confirm('Tienes cambios sin guardar. ¿Salir igualmente?')) {
    return;
  }
  mostrarVista(vistaAnterior);
});

botonBorrar.addEventListener('click', () => {
  if (!confirm(`¿Borrar el experimento ${actual.codigo}? No se puede deshacer.`)) {
    return;
  }
  // Borrar también sus papers y fotos (los que estaban guardados)
  const guardado = experimentos.find(e => e.id === actual.id);
  for (const adjunto of guardado.adjuntos ?? []) {
    borrarArchivo(adjunto.id).catch(() => {}); // si alguno falla, no pasa nada grave
  }
  experimentos = experimentos.filter(e => e.id !== actual.id);
  guardarExperimentos();
  mostrarVista(vistaAnterior);
});


// -------------------------------------------------------------
// 12. ARRANQUE
// -------------------------------------------------------------
prepararDatos();
mostrarVista('vista-cuaderno');
