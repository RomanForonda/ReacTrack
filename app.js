// =============================================================
//  ReacTrack · app.js
//  COMPORTAMIENTO de la aplicación (versión 0.4).
//
//  Idea general:
//   - Cada experimento es un objeto de JavaScript: { id, codigo, fecha, ... }.
//   - Todos los experimentos están en la lista "experimentos".
//   - Esa lista se guarda en el navegador (localStorage) como texto JSON.
//   - Los papers y fotos van aparte, en IndexedDB (ver archivos.js).
//   - Las estructuras se dibujan a partir del SMILES (ver estructuras.js).
//   - Reactivos y productos son "compuestos": sus campos comunes llevan
//     clases que empiezan por "c-" (c-nombre, c-smiles, c-pm, c-info).
//   - Hay dos "vistas" en index.html: la lista y el editor.
//     Solo se ve una a la vez (la otra lleva el atributo "hidden").
// =============================================================


// -------------------------------------------------------------
// 1. AJUSTES QUE PUEDES CAMBIAR
// -------------------------------------------------------------

// Prefijo para el código de los experimentos nuevos (p. ej. tus iniciales: "RF").
const PREFIJO_CODIGO = 'EXP';

// Campos "sencillos" del formulario. Cada nombre coincide con un name="..."
// de index.html. Si añades un campo nuevo al HTML, añade aquí su nombre
// y se guardará y cargará automáticamente.
const CAMPOS = [
  'codigo', 'fecha', 'titulo', 'estado', 'escala',
  'temperatura', 'tiempo', 'unidadTiempo',
  'procedimiento', 'observaciones',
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

let experimentos = cargarExperimentos(); // todos los experimentos
let actual = null;                       // el que está abierto en el editor
let hayCambiosSinGuardar = false;


// -------------------------------------------------------------
// 3. ELEMENTOS DE LA PÁGINA
// -------------------------------------------------------------
// document.getElementById('x') busca en index.html el elemento con id="x".

const vistaLista = document.getElementById('vista-lista');
const vistaEditor = document.getElementById('vista-editor');
const listaExperimentos = document.getElementById('lista-experimentos');
const mensajeVacio = document.getElementById('mensaje-vacio');
const buscador = document.getElementById('buscador');
const formulario = document.getElementById('formulario');
const cuerpoReactivos = document.getElementById('cuerpo-reactivos');
const cuerpoDisolventes = document.getElementById('cuerpo-disolventes');
const cuerpoProductos = document.getElementById('cuerpo-productos');
const esquema = document.getElementById('esquema');
const listaSugerencias = document.getElementById('sugerencias-pubchem');
const textoConcentracion = document.getElementById('concentracion');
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

// Número con 2 decimales, o "—" si no se puede calcular (falta algún dato).
function formatear(valor) {
  return Number.isFinite(valor) ? valor.toFixed(2) : '—';
}

// Fecha de hoy en formato AAAA-MM-DD (hora local, no UTC).
function hoy() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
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

// Propone el siguiente código: EXP-001, EXP-002, ...
function siguienteCodigo() {
  const numero = String(experimentos.length + 1).padStart(3, '0');
  return `${PREFIJO_CODIGO}-${numero}`;
}


// -------------------------------------------------------------
// 5. VISTA DE LISTA
// -------------------------------------------------------------

function mostrarLista() {
  liberarUrlsTemporales();
  vistaEditor.hidden = true;
  vistaLista.hidden = false;
  pintarLista();
  window.scrollTo(0, 0);
}

// Dibuja una tarjeta por experimento (filtrando por el buscador).
function pintarLista() {
  const filtro = buscador.value.trim().toLowerCase();

  const visibles = experimentos
    .filter(e => `${e.codigo} ${e.titulo}`.toLowerCase().includes(filtro))
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')); // más recientes primero

  listaExperimentos.innerHTML = ''; // vaciar antes de volver a dibujar

  for (const exp of visibles) {
    const etiquetaEstado = crear('span', 'etiqueta-estado', exp.estado);
    etiquetaEstado.dataset.estado = exp.estado; // styles.css lo usa para el color

    const cabecera = crear('div', 'tarjeta-cabecera');
    cabecera.append(crear('strong', '', exp.codigo), etiquetaEstado);

    // Línea inferior: fecha y, si hay, número de papers y fotos
    const adjuntos = exp.adjuntos ?? [];
    const numPapers = adjuntos.filter(a => a.categoria === 'paper').length;
    const numFotos = adjuntos.filter(a => a.categoria === 'foto').length;
    const detalles = [exp.fecha];
    if (numPapers) detalles.push(`${numPapers} ${numPapers === 1 ? 'paper' : 'papers'}`);
    if (numFotos) detalles.push(`${numFotos} ${numFotos === 1 ? 'foto' : 'fotos'}`);

    const tarjeta = crear('li', 'tarjeta');
    tarjeta.append(
      cabecera,
      crear('div', '', exp.titulo || '(sin título)'),
      crear('div', 'texto-suave', detalles.join(' · ')),
    );
    // structuredClone hace una copia: lo que se edite no toca el original hasta "Guardar".
    tarjeta.addEventListener('click', () => abrirEditor(structuredClone(exp)));

    listaExperimentos.append(tarjeta);
  }

  mensajeVacio.hidden = experimentos.length > 0;
}


// -------------------------------------------------------------
// 6. VISTA DE EDITOR
// -------------------------------------------------------------

function abrirEditor(experimento) {
  actual = experimento;

  // Rellenar los campos sencillos
  for (const campo of CAMPOS) {
    const elemento = formulario.elements[campo];
    elemento.value = experimento[campo] ?? '';
    // Un <select> sin valor guardado (experimentos antiguos) → primera opción
    if (elemento.tagName === 'SELECT' && elemento.selectedIndex === -1) {
      elemento.selectedIndex = 0;
    }
  }

  // Rellenar la tabla de reactivos
  cuerpoReactivos.innerHTML = '';
  const reactivos = experimento.reactivos ?? [];
  for (const reactivo of reactivos) {
    anadirFilaReactivo(reactivo);
  }
  if (reactivos.length === 0) {
    anadirFilaReactivo(); // una fila vacía para empezar
  }

  // Rellenar la tabla de disolventes
  cuerpoDisolventes.innerHTML = '';
  const disolventes = experimento.disolventes ?? [];
  for (const disolvente of disolventes) {
    anadirFilaDisolvente(disolvente);
  }
  if (disolventes.length === 0) {
    anadirFilaDisolvente();
  }

  // Rellenar la tabla de productos.
  // Los experimentos de versiones anteriores tenían un solo producto
  // (pmProducto y masaProducto): lo pasamos a la tabla.
  cuerpoProductos.innerHTML = '';
  let productos = experimento.productos ?? [];
  if (!experimento.productos && (experimento.pmProducto || experimento.masaProducto)) {
    productos = [{ pm: experimento.pmProducto, masa: experimento.masaProducto }];
  }
  for (const producto of productos) {
    anadirFilaProducto(producto);
  }
  if (productos.length === 0) {
    anadirFilaProducto();
  }

  // Papers y fotos
  experimento.adjuntos = experimento.adjuntos ?? [];
  archivosPendientes.clear();
  archivosABorrar = [];
  pintarAdjuntos();

  // "Borrar" solo tiene sentido si el experimento ya estaba guardado
  botonBorrar.hidden = !experimentos.some(e => e.id === experimento.id);

  mostrarPestana('panel-datos');
  recalcular();
  hayCambiosSinGuardar = false;
  vistaLista.hidden = true;
  vistaEditor.hidden = false;
  pintarEsquema();
  window.scrollTo(0, 0);
}

// Añade una fila <tr> a la tabla de reactivos.
function anadirFilaReactivo(reactivo = {}) {
  const fila = document.createElement('tr');
  // innerHTML es seguro aquí porque este HTML lo escribimos nosotros;
  // los valores del usuario se ponen después con .value
  fila.innerHTML = `
    <td>${HTML_CELDA_COMPUESTO}</td>
    <td><input class="c-pm" type="number" step="any" min="0" inputmode="decimal"></td>
    <td><input class="r-equiv" type="number" step="any" min="0" inputmode="decimal"></td>
    <td class="r-mmol calculado">—</td>
    <td class="r-masa calculado">—</td>
    <td><button type="button" class="btn-quitar" title="Quitar fila">✕</button></td>
  `;
  rellenarCompuesto(fila, reactivo);
  fila.querySelector('.r-equiv').value = reactivo.equiv ?? '';
  cuerpoReactivos.append(fila);
}

// Añade una fila <tr> a la tabla de productos.
function anadirFilaProducto(producto = {}) {
  const fila = document.createElement('tr');
  fila.innerHTML = `
    <td>${HTML_CELDA_COMPUESTO}</td>
    <td><input class="c-pm" type="number" step="any" min="0" inputmode="decimal"></td>
    <td><input class="p-masa" type="number" step="any" min="0" inputmode="decimal"></td>
    <td class="p-rendimiento calculado">—</td>
    <td><button type="button" class="btn-quitar" title="Quitar fila">✕</button></td>
  `;
  rellenarCompuesto(fila, producto);
  fila.querySelector('.p-masa').value = producto.masa ?? '';
  cuerpoProductos.append(fila);
}

// ---- Lo que comparten reactivos y productos ("compuestos") ----

// Primera celda de cada fila: nombre, SMILES e info de PubChem.
// list="sugerencias-pubchem" conecta el campo con el <datalist> de index.html
const HTML_CELDA_COMPUESTO = `
  <input class="c-nombre" placeholder="Nombre (en inglés)" list="sugerencias-pubchem" autocomplete="off">
  <input class="c-smiles" placeholder="SMILES" autocomplete="off" spellcheck="false">
  <div class="c-info texto-suave"></div>
`;

// Pone en la fila los datos guardados de un compuesto.
function rellenarCompuesto(fila, compuesto) {
  fila.querySelector('.c-nombre').value = compuesto.nombre ?? '';
  fila.querySelector('.c-smiles').value = compuesto.smiles ?? '';
  fila.querySelector('.c-pm').value = compuesto.pm ?? '';
  // El nº de PubChem y la fórmula se guardan "pegados" a la fila (fila.dataset),
  // porque no hay un campo visible donde escribirlos.
  for (const clave of ['cid', 'formula']) {
    if (compuesto[clave]) fila.dataset[clave] = compuesto[clave];
  }
  pintarInfoCompuesto(fila);
}

// Lee de la fila los datos comunes de un compuesto.
function leerCompuesto(fila) {
  return {
    nombre: fila.querySelector('.c-nombre').value,
    smiles: fila.querySelector('.c-smiles').value.trim(),
    pm: fila.querySelector('.c-pm').value,
    cid: fila.dataset.cid ?? '',
    formula: fila.dataset.formula ?? '',
  };
}

// Debajo del nombre muestra la fórmula (con enlace a PubChem si viene de ahí).
// Si se pasa un "mensaje" (p. ej. "Buscando…"), muestra ese texto en su lugar.
function pintarInfoCompuesto(fila, mensaje) {
  const info = fila.querySelector('.c-info');
  info.innerHTML = '';
  if (mensaje) {
    info.textContent = mensaje;
    return;
  }
  const { cid, formula } = fila.dataset;
  if (cid) {
    const enlace = crear('a', '', `${formula} · PubChem ↗`);
    enlace.href = pubchemEnlace(cid);
    enlace.target = '_blank'; // abrir en otra pestaña
    enlace.rel = 'noopener';
    info.append(enlace);
  } else if (formula) {
    info.textContent = `${formula} (calculada del SMILES)`;
  }
}

// Pregunta a PubChem por el compuesto de esa fila y rellena PM, fórmula y SMILES.
async function buscarEnPubchem(fila) {
  const campoNombre = fila.querySelector('.c-nombre');
  const nombre = campoNombre.value.trim();

  // Si el SMILES lo escribiste tú (no viene de PubChem), el nombre es solo
  // una etiqueta: no buscamos, para no sustituir tu estructura por otra.
  // (Para buscar en PubChem, borra antes el SMILES.)
  const smilesEscritoAMano = !fila.dataset.cid && fila.querySelector('.c-smiles').value.trim();
  if (smilesEscritoAMano) return;

  // El nombre ha cambiado: el enlace a PubChem anterior ya no vale
  delete fila.dataset.cid;
  if (!nombre) {
    pintarInfoCompuesto(fila);
    return;
  }

  pintarInfoCompuesto(fila, 'Buscando en PubChem…');
  try {
    const compuesto = await pubchemPropiedades(nombre);
    // Si mientras esperábamos el nombre ha vuelto a cambiar, ignoramos esta respuesta
    if (campoNombre.value.trim() !== nombre) return;

    if (!compuesto) {
      pintarInfoCompuesto(fila, 'No está en PubChem: pega el SMILES o escribe el PM.');
      return;
    }
    fila.dataset.cid = compuesto.cid;
    fila.dataset.formula = compuesto.formula;
    fila.querySelector('.c-smiles').value = compuesto.smiles;
    fila.querySelector('.c-pm').value = compuesto.pm;
    pintarInfoCompuesto(fila);
    recalcular();
    pintarEsquema();
    hayCambiosSinGuardar = true;
  } catch (error) {
    pintarInfoCompuesto(fila, 'Sin conexión con PubChem: escribe el PM a mano.');
  }
}

// Al escribir o pegar un SMILES a mano: calcular fórmula y PM.
function actualizarDesdeSmiles(fila) {
  const smiles = fila.querySelector('.c-smiles').value.trim();
  delete fila.dataset.cid; // ya no es (necesariamente) el compuesto de PubChem
  delete fila.dataset.formula;

  if (smiles) {
    const molecula = dibujarMolecula(smiles);
    if (!molecula) {
      pintarInfoCompuesto(fila, 'SMILES no válido: revísalo.');
      return;
    }
    fila.dataset.formula = molecula.formula;
    const pm = pesoMolecular(molecula.formula);
    if (Number.isFinite(pm)) {
      fila.querySelector('.c-pm').value = pm;
    }
  }
  pintarInfoCompuesto(fila);
  recalcular();
  pintarEsquema();
}

// Lee la tabla y devuelve una lista de reactivos (ignora filas vacías).
function leerReactivos() {
  return [...cuerpoReactivos.rows]
    .map(fila => ({
      ...leerCompuesto(fila), // "..." copia aquí todos los datos comunes
      equiv: fila.querySelector('.r-equiv').value,
    }))
    .filter(r => r.nombre || r.smiles || r.pm || r.equiv);
}

// Lee la tabla y devuelve una lista de productos (ignora filas vacías).
function leerProductos() {
  return [...cuerpoProductos.rows]
    .map(fila => ({
      ...leerCompuesto(fila),
      masa: fila.querySelector('.p-masa').value,
    }))
    .filter(p => p.nombre || p.smiles || p.pm || p.masa);
}

// Añade una fila <tr> a la tabla de disolventes.
function anadirFilaDisolvente(disolvente = {}) {
  const fila = document.createElement('tr');
  fila.innerHTML = `
    <td><input class="d-nombre" placeholder="Disolvente" list="lista-disolventes"></td>
    <td><input class="d-volumen" type="number" step="any" min="0" inputmode="decimal"></td>
    <td><button type="button" class="btn-quitar" title="Quitar fila">✕</button></td>
  `;
  fila.querySelector('.d-nombre').value = disolvente.nombre ?? '';
  fila.querySelector('.d-volumen').value = disolvente.volumen ?? '';
  cuerpoDisolventes.append(fila);
}

// Lee la tabla y devuelve una lista de disolventes (ignora filas vacías).
function leerDisolventes() {
  return [...cuerpoDisolventes.rows]
    .map(fila => ({
      nombre: fila.querySelector('.d-nombre').value,
      volumen: fila.querySelector('.d-volumen').value,
    }))
    .filter(d => d.nombre || d.volumen);
}

// Recalcula mmol, masas y rendimiento. Se llama cada vez que escribes algo.
function recalcular() {
  const escala = parseFloat(formulario.elements.escala.value); // mmol del limitante

  for (const fila of cuerpoReactivos.rows) {
    const pm = parseFloat(fila.querySelector('.c-pm').value);
    const equiv = parseFloat(fila.querySelector('.r-equiv').value);
    const mmol = escala * equiv;
    const masa = mmol * pm; // mmol × g/mol = mg
    fila.querySelector('.r-mmol').textContent = formatear(mmol);
    fila.querySelector('.r-masa').textContent = formatear(masa);
  }

  // Concentración = mmol del limitante / mL totales de disolvente = mol/L (M)
  let volumenTotal = 0;
  for (const disolvente of leerDisolventes()) {
    volumenTotal += parseFloat(disolvente.volumen) || 0; // "|| 0": vacío cuenta como 0
  }
  const concentracion = escala / volumenTotal;
  textoConcentracion.textContent = Number.isFinite(concentracion) && concentracion > 0
    ? concentracion.toFixed(3) + ' M'
    : '—';

  // Rendimiento de cada producto, suponiendo 1 mol de producto por mol de limitante.
  for (const fila of cuerpoProductos.rows) {
    const pm = parseFloat(fila.querySelector('.c-pm').value);
    const masa = parseFloat(fila.querySelector('.p-masa').value);
    const rendimiento = (masa / pm) / escala * 100; // mg / (g/mol) = mmol
    fila.querySelector('.p-rendimiento').textContent = Number.isFinite(rendimiento)
      ? rendimiento.toFixed(1) + ' %'
      : '—';
  }
}

// -------------------------------------------------------------
// ESQUEMA DE REACCIÓN
//   materiales de partida  →  productos
//   (sobre la flecha: reactivos sin estructura; debajo: disolventes y condiciones)
// -------------------------------------------------------------

// Una molécula del esquema: su dibujo y su nombre debajo.
// Si no hay SMILES (o no es válido), solo se muestra el nombre.
function crearMoleculaEsquema(compuesto) {
  const figura = crear('figure', 'molecula');
  const molecula = compuesto.smiles ? dibujarMolecula(compuesto.smiles) : null;
  if (molecula) {
    figura.append(molecula.svg);
  }
  figura.append(crear('figcaption', '', compuesto.nombre || (molecula ? '' : '?')));
  return figura;
}

// Nombre corto de un disolvente: "Tetrahidrofurano (THF)" → "THF".
function abreviatura(nombre) {
  const entreParentesis = nombre.match(/\(([^)]+)\)\s*$/); // lo que hay entre ( ) al final
  return entreParentesis ? entreParentesis[1] : nombre;
}

function pintarEsquema() {
  const reactivos = leerReactivos();
  const productos = leerProductos();
  const conEstructura = reactivos.filter(r => r.smiles);    // van a la izquierda
  const sinEstructura = reactivos.filter(r => !r.smiles && r.nombre); // van sobre la flecha

  esquema.innerHTML = '';
  const hayAlgo = conEstructura.length > 0 || productos.some(p => p.smiles);
  document.getElementById('sin-esquema').hidden = hayAlgo;
  if (!hayAlgo) return;

  // Lado izquierdo: materiales de partida separados por "+"
  conEstructura.forEach((reactivo, i) => {
    if (i > 0) esquema.append(crear('span', 'mas', '+'));
    esquema.append(crearMoleculaEsquema(reactivo));
  });

  // Flecha con texto encima y debajo
  const condiciones = [
    ...leerDisolventes().map(d => abreviatura(d.nombre)).filter(Boolean),
    formulario.elements.temperatura.value,
    formulario.elements.tiempo.value
      ? `${formulario.elements.tiempo.value} ${formulario.elements.unidadTiempo.value}`
      : '',
  ].filter(Boolean); // quita los textos vacíos

  const flecha = crear('div', 'flecha');
  flecha.append(
    crear('span', 'flecha-texto', sinEstructura.map(r => r.nombre).join(', ')),
    crear('span', 'flecha-linea'),
    crear('span', 'flecha-texto', condiciones.join(', ')),
  );
  esquema.append(flecha);

  // Lado derecho: productos separados por "+"
  productos
    .filter(p => p.smiles || p.nombre)
    .forEach((producto, i) => {
      if (i > 0) esquema.append(crear('span', 'mas', '+'));
      esquema.append(crearMoleculaEsquema(producto));
    });

  // Ya en la página, ajustar cada dibujo a su tamaño real
  for (const svg of esquema.querySelectorAll('svg')) {
    recortarMolecula(svg);
  }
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
  for (const campo of CAMPOS) {
    actual[campo] = formulario.elements[campo].value;
  }
  actual.reactivos = leerReactivos();
  actual.disolventes = leerDisolventes();
  actual.productos = leerProductos();
  delete actual.pmProducto;   // formato antiguo (un solo producto), ya pasado a "productos"
  delete actual.masaProducto;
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

  ponerEnLista(actual);
  guardarExperimentos();
  hayCambiosSinGuardar = false;
}


// -------------------------------------------------------------
// 7. PESTAÑAS, PAPERS Y FOTOS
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
// 8. EVENTOS: qué pasa al pulsar botones o escribir
// -------------------------------------------------------------

document.getElementById('btn-nuevo').addEventListener('click', () => {
  abrirEditor({
    id: nuevoId(),
    codigo: siguienteCodigo(),
    fecha: hoy(),
    estado: 'Planificado',
    reactivos: [],
    disolventes: [],
    productos: [],
    adjuntos: [],
    creado: new Date().toISOString(),
  });
});

buscador.addEventListener('input', pintarLista);

document.getElementById('btn-anadir-reactivo').addEventListener('click', () => {
  anadirFilaReactivo();
  hayCambiosSinGuardar = true;
});

document.getElementById('btn-anadir-disolvente').addEventListener('click', () => {
  anadirFilaDisolvente();
  hayCambiosSinGuardar = true;
});

document.getElementById('btn-anadir-producto').addEventListener('click', () => {
  anadirFilaProducto();
  hayCambiosSinGuardar = true;
});

// Un solo "escuchador" para los clics dentro del formulario:
// botones ✕ (tablas y adjuntos) y pestañas.
formulario.addEventListener('click', (evento) => {
  const objetivo = evento.target;

  if (objetivo.classList.contains('quitar-adjunto')) {
    quitarAdjunto(objetivo.dataset.id);
  } else if (objetivo.classList.contains('btn-quitar')) {
    objetivo.closest('tr').remove();
    recalcular();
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

// Mientras escribes el nombre de un reactivo o producto → pedir sugerencias a PubChem.
let temporizadorSugerencias;
formulario.addEventListener('input', (evento) => {
  if (!evento.target.classList.contains('c-nombre')) return;
  const texto = evento.target.value.trim();
  clearTimeout(temporizadorSugerencias);
  if (texto.length < 3) return;

  // Esperamos 300 ms sin teclear antes de preguntar, para no saturar PubChem.
  temporizadorSugerencias = setTimeout(async () => {
    try {
      const nombres = await pubchemSugerencias(texto);
      listaSugerencias.innerHTML = '';
      for (const nombre of nombres) {
        const opcion = document.createElement('option');
        opcion.value = nombre;
        listaSugerencias.append(opcion);
      }
    } catch (error) {
      // Sin conexión: simplemente no hay sugerencias.
    }
  }, 300);
});

// Al terminar de escribir (salir del campo o elegir una sugerencia):
//  - en un nombre → buscar sus propiedades en PubChem
//  - en un SMILES → calcular fórmula y PM
formulario.addEventListener('change', (evento) => {
  const fila = evento.target.closest('tr');
  if (evento.target.classList.contains('c-nombre')) {
    buscarEnPubchem(fila);
  } else if (evento.target.classList.contains('c-smiles')) {
    actualizarDesdeSmiles(fila);
  }
});

// Pulsar Enter en un campo no guarda el formulario: solo termina de escribir.
// (Antes, Enter guardaba y te sacaba a la lista sin querer.)
formulario.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter' && evento.target.tagName === 'INPUT') {
    evento.preventDefault();
    evento.target.blur(); // al salir del campo se dispara "change"
  }
});

// Cualquier cosa que se escriba en el formulario → recalcular y redibujar el esquema.
formulario.addEventListener('input', () => {
  recalcular();
  programarEsquema();
  hayCambiosSinGuardar = true;
});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // evita que el navegador recargue la página
  botonGuardar.disabled = true; // evita guardar dos veces con un doble clic
  try {
    await guardarActual();
    mostrarLista();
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
  mostrarLista();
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
  mostrarLista();
});

// --- Copia de seguridad: descargar todos los experimentos en un archivo ---
document.getElementById('btn-exportar').addEventListener('click', () => {
  const texto = JSON.stringify(experimentos, null, 2);
  const archivo = new Blob([texto], { type: 'application/json' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `reactrack-copia-${hoy()}.json`;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000); // liberar memoria
});

// --- Restaurar una copia (se combina con lo que ya hay) ---
document.getElementById('input-importar').addEventListener('change', async (evento) => {
  const archivo = evento.target.files[0];
  if (!archivo) return;
  try {
    const importados = JSON.parse(await archivo.text());
    if (!Array.isArray(importados)) throw new Error('Formato no válido');
    for (const exp of importados) {
      ponerEnLista(exp);
    }
    guardarExperimentos();
    pintarLista();
    alert(`Importados ${importados.length} experimentos.`);
  } catch (error) {
    alert('No se pudo leer el archivo. ¿Es una copia exportada desde ReacTrack?');
  }
  evento.target.value = ''; // permite volver a importar el mismo archivo
});


// -------------------------------------------------------------
// 9. ARRANQUE
// -------------------------------------------------------------
mostrarLista();
