// =============================================================
//  ReacTrack · app.js
//  COMPORTAMIENTO de la aplicación (versión 0.1).
//
//  Idea general:
//   - Cada experimento es un objeto de JavaScript: { id, codigo, fecha, ... }.
//   - Todos los experimentos están en la lista "experimentos".
//   - Esa lista se guarda en el navegador (localStorage) como texto JSON.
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
  'procedimiento', 'observaciones', 'pmProducto', 'masaProducto',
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
const listaSugerencias = document.getElementById('sugerencias-pubchem');
const textoRendimiento = document.getElementById('rendimiento');
const textoConcentracion = document.getElementById('concentracion');
const botonBorrar = document.getElementById('btn-borrar');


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

// Propone el siguiente código: EXP-001, EXP-002, ...
function siguienteCodigo() {
  const numero = String(experimentos.length + 1).padStart(3, '0');
  return `${PREFIJO_CODIGO}-${numero}`;
}


// -------------------------------------------------------------
// 5. VISTA DE LISTA
// -------------------------------------------------------------

function mostrarLista() {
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

    const tarjeta = crear('li', 'tarjeta');
    tarjeta.append(
      cabecera,
      crear('div', '', exp.titulo || '(sin título)'),
      crear('div', 'texto-suave', exp.fecha),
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

  // "Borrar" solo tiene sentido si el experimento ya estaba guardado
  botonBorrar.hidden = !experimentos.some(e => e.id === experimento.id);

  recalcular();
  hayCambiosSinGuardar = false;
  vistaLista.hidden = true;
  vistaEditor.hidden = false;
  window.scrollTo(0, 0);
}

// Añade una fila <tr> a la tabla de reactivos.
function anadirFilaReactivo(reactivo = {}) {
  const fila = document.createElement('tr');
  // innerHTML es seguro aquí porque este HTML lo escribimos nosotros;
  // los valores del usuario se ponen después con .value
  // list="sugerencias-pubchem" conecta el campo con el <datalist> de index.html
  fila.innerHTML = `
    <td>
      <input class="r-nombre" placeholder="Nombre (en inglés)" list="sugerencias-pubchem" autocomplete="off">
      <div class="r-info texto-suave"></div>
    </td>
    <td><input class="r-pm" type="number" step="any" min="0" inputmode="decimal"></td>
    <td><input class="r-equiv" type="number" step="any" min="0" inputmode="decimal"></td>
    <td class="r-mmol calculado">—</td>
    <td class="r-masa calculado">—</td>
    <td><button type="button" class="btn-quitar" title="Quitar fila">✕</button></td>
  `;
  fila.querySelector('.r-nombre').value = reactivo.nombre ?? '';
  fila.querySelector('.r-pm').value = reactivo.pm ?? '';
  fila.querySelector('.r-equiv').value = reactivo.equiv ?? '';

  // Los datos de PubChem se guardan "pegados" a la fila (fila.dataset),
  // porque no hay un campo visible donde escribirlos.
  for (const clave of ['cid', 'formula', 'smiles']) {
    if (reactivo[clave]) fila.dataset[clave] = reactivo[clave];
  }
  pintarInfoReactivo(fila);

  cuerpoReactivos.append(fila);
}

// Debajo del nombre muestra la fórmula, un enlace a PubChem y el SMILES.
// Si se pasa un "mensaje" (p. ej. "Buscando…"), muestra ese texto en su lugar.
function pintarInfoReactivo(fila, mensaje) {
  const info = fila.querySelector('.r-info');
  info.innerHTML = '';
  if (mensaje) {
    info.textContent = mensaje;
    return;
  }
  const { cid, formula, smiles } = fila.dataset;
  if (!cid) return;

  const enlace = crear('a', '', `${formula} · PubChem ↗`);
  enlace.href = pubchemEnlace(cid);
  enlace.target = '_blank'; // abrir en otra pestaña
  enlace.rel = 'noopener';
  info.append(enlace, crear('div', 'smiles', smiles));
}

// Pregunta a PubChem por el reactivo de esa fila y rellena PM, fórmula y SMILES.
async function buscarEnPubchem(fila) {
  const campoNombre = fila.querySelector('.r-nombre');
  const nombre = campoNombre.value.trim();

  // El nombre ha cambiado: los datos antiguos ya no valen
  delete fila.dataset.cid;
  delete fila.dataset.formula;
  delete fila.dataset.smiles;
  if (!nombre) {
    pintarInfoReactivo(fila);
    return;
  }

  pintarInfoReactivo(fila, 'Buscando en PubChem…');
  try {
    const compuesto = await pubchemPropiedades(nombre);
    // Si mientras esperábamos el nombre ha vuelto a cambiar, ignoramos esta respuesta
    if (campoNombre.value.trim() !== nombre) return;

    if (!compuesto) {
      pintarInfoReactivo(fila, 'No encontrado en PubChem: escribe el PM a mano.');
      return;
    }
    fila.dataset.cid = compuesto.cid;
    fila.dataset.formula = compuesto.formula;
    fila.dataset.smiles = compuesto.smiles;
    fila.querySelector('.r-pm').value = compuesto.pm;
    pintarInfoReactivo(fila);
    recalcular();
    hayCambiosSinGuardar = true;
  } catch (error) {
    pintarInfoReactivo(fila, 'Sin conexión con PubChem: escribe el PM a mano.');
  }
}

// Lee la tabla y devuelve una lista de reactivos (ignora filas vacías).
function leerReactivos() {
  return [...cuerpoReactivos.rows]
    .map(fila => ({
      nombre: fila.querySelector('.r-nombre').value,
      pm: fila.querySelector('.r-pm').value,
      equiv: fila.querySelector('.r-equiv').value,
      cid: fila.dataset.cid ?? '',
      formula: fila.dataset.formula ?? '',
      smiles: fila.dataset.smiles ?? '',
    }))
    .filter(r => r.nombre || r.pm || r.equiv);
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
    const pm = parseFloat(fila.querySelector('.r-pm').value);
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

  // Rendimiento suponiendo estequiometría 1:1 entre limitante y producto.
  const pmProducto = parseFloat(formulario.elements.pmProducto.value);
  const masaProducto = parseFloat(formulario.elements.masaProducto.value);
  const rendimiento = (masaProducto / pmProducto) / escala * 100;
  textoRendimiento.textContent = Number.isFinite(rendimiento)
    ? rendimiento.toFixed(1) + ' %'
    : '—';
}

// Copia lo que hay en el formulario al experimento actual y lo guarda.
function guardarActual() {
  for (const campo of CAMPOS) {
    actual[campo] = formulario.elements[campo].value;
  }
  actual.reactivos = leerReactivos();
  actual.disolventes = leerDisolventes();
  actual.modificado = new Date().toISOString(); // fecha y hora de la última edición

  ponerEnLista(actual);
  guardarExperimentos();
  hayCambiosSinGuardar = false;
}


// -------------------------------------------------------------
// 7. EVENTOS: qué pasa al pulsar botones o escribir
// -------------------------------------------------------------

document.getElementById('btn-nuevo').addEventListener('click', () => {
  abrirEditor({
    id: nuevoId(),
    codigo: siguienteCodigo(),
    fecha: hoy(),
    estado: 'Planificado',
    reactivos: [],
    disolventes: [],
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

// Un solo "escuchador" para todos los botones ✕ de ambas tablas.
formulario.addEventListener('click', (evento) => {
  if (evento.target.classList.contains('btn-quitar')) {
    evento.target.closest('tr').remove();
    recalcular();
    hayCambiosSinGuardar = true;
  }
});

// Mientras escribes el nombre de un reactivo → pedir sugerencias a PubChem.
let temporizadorSugerencias;
cuerpoReactivos.addEventListener('input', (evento) => {
  if (!evento.target.classList.contains('r-nombre')) return;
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

// Al terminar de escribir el nombre (salir del campo o elegir una sugerencia)
// → buscar sus propiedades en PubChem.
cuerpoReactivos.addEventListener('change', (evento) => {
  if (evento.target.classList.contains('r-nombre')) {
    buscarEnPubchem(evento.target.closest('tr'));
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

// Cualquier cosa que se escriba en el formulario → recalcular.
formulario.addEventListener('input', () => {
  recalcular();
  hayCambiosSinGuardar = true;
});

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault(); // evita que el navegador recargue la página
  guardarActual();
  mostrarLista();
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
// 8. ARRANQUE
// -------------------------------------------------------------
mostrarLista();
