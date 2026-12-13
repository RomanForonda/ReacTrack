// =============================================================
//  ReacTrack · componentes.js
//  La tabla "Reactivos y disolventes" del experimento.
//  Cada fila es un COMPONENTE de la reacción con un rol:
//  reactivo, catalizador, disolvente o producto.
//
//  Columnas: compuesto (nombre + SMILES) · PM · masa · mmol · eq · mL · densidad · rol
//
//  Cálculos (escala = mmol del reactivo limitante):
//    mmol = eq × escala     masa (mg) = mmol × PM     mL = masa / 1000 / densidad
//  Puedes escribir en masa, mmol, eq o mL: la app calcula el resto a partir
//  del último que hayas escrito (lo guarda como "origen" de la fila).
//  Productos: escribe la masa obtenida → mmol → rendimiento = mmol / escala.
// =============================================================

const cuerpoComponentes = document.getElementById('cuerpo-componentes');

const ROLES = {
  reactivo: 'Reactivo',
  catalizador: 'Catalizador',
  disolvente: 'Disolvente',
  producto: 'Producto',
};

// Pictogramas de peligro (los dibujos están en lib/ghs/)
const NOMBRES_GHS = {
  GHS01: 'Explosivo',
  GHS02: 'Inflamable',
  GHS03: 'Comburente',
  GHS04: 'Gas a presión',
  GHS05: 'Corrosivo',
  GHS06: 'Toxicidad aguda',
  GHS07: 'Nocivo / irritante',
  GHS08: 'Peligro para la salud',
  GHS09: 'Peligro para el medio ambiente',
};
const SENALES = { Danger: 'Peligro', Warning: 'Atención' };

// Datos que PubChem no da de forma sencilla: densidad (g/mL, 20-25 °C) y
// abreviatura para el esquema. La clave es el CID de PubChem.
// Añade aquí los líquidos que uses a menudo.
const LIQUIDOS_CONOCIDOS = {
  962:   { abreviatura: 'H₂O',    densidad: 1.000 }, // agua
  887:   { abreviatura: 'MeOH',   densidad: 0.792 },
  702:   { abreviatura: 'EtOH',   densidad: 0.789 },
  3776:  { abreviatura: 'iPrOH',  densidad: 0.786 },
  8028:  { abreviatura: 'THF',    densidad: 0.889 },
  6344:  { abreviatura: 'DCM',    densidad: 1.326 },
  6212:  { abreviatura: 'CHCl₃',  densidad: 1.489 },
  180:   { abreviatura: 'acetona', densidad: 0.784 },
  6342:  { abreviatura: 'MeCN',   densidad: 0.786 },
  6228:  { abreviatura: 'DMF',    densidad: 0.944 },
  679:   { abreviatura: 'DMSO',   densidad: 1.100 },
  1140:  { abreviatura: 'tolueno', densidad: 0.867 },
  241:   { abreviatura: 'benceno', densidad: 0.876 },
  8058:  { abreviatura: 'hexano', densidad: 0.655 },
  8857:  { abreviatura: 'AcOEt',  densidad: 0.902 },
  3283:  { abreviatura: 'Et₂O',   densidad: 0.713 },
  31275: { abreviatura: 'dioxano', densidad: 1.033 },
  1049:  { abreviatura: 'piridina', densidad: 0.982 },
  176:   { abreviatura: 'AcOH',   densidad: 1.049 },
  8471:  { abreviatura: 'Et₃N',   densidad: 0.726 },
  81531: { abreviatura: 'DIPEA',  densidad: 0.742 },
};


// -------------------------------------------------------------
// FILAS DE LA TABLA
// -------------------------------------------------------------

// Opciones del selector de rol, generadas a partir de ROLES
const OPCIONES_ROL = Object.entries(ROLES)
  .map(([valor, texto]) => `<option value="${valor}">${texto}</option>`)
  .join('');

// innerHTML es seguro aquí porque este HTML lo escribimos nosotros;
// los valores del usuario se ponen después con .value
const HTML_FILA_COMPONENTE = `
  <td>
    <input class="c-nombre" placeholder="Nombre (inglés o abreviatura)" list="sugerencias-pubchem" autocomplete="off">
    <input class="c-smiles" placeholder="SMILES" autocomplete="off" spellcheck="false">
    <div class="c-info texto-suave"></div>
    <div class="c-extra"><span class="c-ghs"></span><span class="c-rend"></span></div>
  </td>
  <td><input class="c-pm" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-masa" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-mmol" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-equiv" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-volumen" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><input class="c-densidad" type="number" step="any" min="0" inputmode="decimal"></td>
  <td><select class="c-rol">${OPCIONES_ROL}</select></td>
  <td><button type="button" class="btn-quitar" title="Quitar fila">✕</button></td>
`;

// Los campos numéricos de la fila: nombre del dato → clase del <input>
const CAMPOS_NUMERICOS = {
  pm: '.c-pm', masa: '.c-masa', mmol: '.c-mmol', equiv: '.c-equiv',
  volumen: '.c-volumen', densidad: '.c-densidad',
};

// Añade una fila a la tabla con los datos de un componente.
function anadirFilaComponente(componente = {}) {
  const fila = document.createElement('tr');
  fila.innerHTML = HTML_FILA_COMPONENTE;
  fila.querySelector('.c-nombre').value = componente.nombre ?? '';
  fila.querySelector('.c-smiles').value = componente.smiles ?? '';
  for (const [dato, clase] of Object.entries(CAMPOS_NUMERICOS)) {
    fila.querySelector(clase).value = componente[dato] ?? '';
  }
  fila.querySelector('.c-rol').value = componente.rol ?? 'reactivo';
  fila.dataset.rol = fila.querySelector('.c-rol').value; // styles.css colorea según el rol
  fila.dataset.origen = componente.origen ?? origenPorDefecto(componente);

  // Datos sin campo visible: se guardan "pegados" a la fila (fila.dataset)
  if (componente.cid) fila.dataset.cid = componente.cid;
  if (componente.formula) fila.dataset.formula = componente.formula;
  if (componente.ghs) fila.dataset.ghs = JSON.stringify(componente.ghs);

  cuerpoComponentes.append(fila);
  pintarInfoCompuesto(fila);
  pintarSeguridad(fila);
  return fila;
}

// Si un componente no dice de qué dato partir, elegimos uno razonable.
function origenPorDefecto(c) {
  if (c.rol === 'producto') return 'masa';
  if (c.rol === 'disolvente') return 'volumen';
  if (c.equiv) return 'equiv';
  if (c.masa) return 'masa';
  if (c.volumen) return 'volumen';
  return 'equiv';
}

// Lee una fila y devuelve el componente como objeto.
function leerComponente(fila) {
  const componente = {
    rol: fila.querySelector('.c-rol').value,
    nombre: fila.querySelector('.c-nombre').value.trim(),
    smiles: fila.querySelector('.c-smiles').value.trim(),
    cid: fila.dataset.cid ?? '',
    formula: fila.dataset.formula ?? '',
    origen: fila.dataset.origen,
  };
  for (const [dato, clase] of Object.entries(CAMPOS_NUMERICOS)) {
    componente[dato] = fila.querySelector(clase).value;
  }
  if (fila.dataset.ghs) componente.ghs = JSON.parse(fila.dataset.ghs);
  return componente;
}

// Todos los componentes de la tabla (ignora filas vacías).
function leerComponentes() {
  return [...cuerpoComponentes.rows]
    .map(leerComponente)
    .filter(c => c.nombre || c.smiles || c.pm || c.masa || c.mmol || c.equiv || c.volumen);
}


// -------------------------------------------------------------
// CÁLCULOS
// -------------------------------------------------------------

// Número → texto con como mucho "decimales" decimales ("" si no se puede calcular).
// Ejemplo: texto(318.3600001, 2) → "318.36"
function texto(valor, decimales) {
  return Number.isFinite(valor) ? String(Number(valor.toFixed(decimales))) : '';
}

// Calcula masa, mmol, eq y mL de un componente a partir de su "origen".
// No cambia el objeto original: devuelve uno nuevo.
function calcularComponente(c, escala) {
  const pm = parseFloat(c.pm);
  const densidad = parseFloat(c.densidad);
  let masa = parseFloat(c.masa);
  let mmol = parseFloat(c.mmol);
  let equiv = parseFloat(c.equiv);
  let volumen = parseFloat(c.volumen);

  switch (c.origen) {
    case 'equiv':
      mmol = equiv * escala;
      masa = mmol * pm;               // mmol × g/mol = mg
      volumen = masa / 1000 / densidad; // mg → g, y g / (g/mL) = mL
      break;
    case 'mmol':
      masa = mmol * pm;
      equiv = mmol / escala;
      volumen = masa / 1000 / densidad;
      break;
    case 'masa':
      mmol = masa / pm;
      equiv = mmol / escala;
      volumen = masa / 1000 / densidad;
      break;
    case 'volumen':
      masa = volumen * densidad * 1000;
      mmol = masa / pm;
      equiv = mmol / escala;
      break;
  }
  const resultado = {
    ...c,
    masa: texto(masa, 2),
    mmol: texto(mmol, 3),
    equiv: texto(equiv, 3),
    volumen: texto(volumen, 3),
  };
  resultado[c.origen] = c[c.origen]; // lo que escribiste tú no se toca
  return resultado;
}

// Multiplica las cantidades por "factor" (para duplicar a otra escala).
// Los equivalentes no cambian; los productos se quedan sin resultados.
function escalarComponentes(componentes, factor) {
  return componentes.map(c => {
    if (c.rol === 'producto') {
      return { ...c, masa: '', mmol: '', equiv: '', volumen: '', origen: 'masa' };
    }
    return {
      ...c,
      masa: texto(parseFloat(c.masa) * factor, 2),
      mmol: texto(parseFloat(c.mmol) * factor, 3),
      volumen: texto(parseFloat(c.volumen) * factor, 3),
    };
  });
}

// Rendimiento (%) de un producto: mmol obtenidos / mmol del limitante.
// Supone 1 mol de producto por mol de limitante.
function rendimiento(componente) {
  return parseFloat(componente.equiv) * 100;
}

// Recalcula toda la tabla y los totales. Se llama con cada cambio.
function recalcularComponentes() {
  const escala = parseFloat(formulario.elements.escala.value);

  for (const fila of cuerpoComponentes.rows) {
    const calculado = calcularComponente(leerComponente(fila), escala);
    for (const [dato, clase] of Object.entries(CAMPOS_NUMERICOS)) {
      if (dato !== calculado.origen) fila.querySelector(clase).value = calculado[dato];
    }
    // Rendimiento debajo del nombre de cada producto
    const rend = rendimiento(calculado);
    fila.querySelector('.c-rend').textContent =
      calculado.rol === 'producto' && Number.isFinite(rend) ? `Rend. ${rend.toFixed(1)} %` : '';
  }

  // Concentración = mmol del limitante / mL totales de disolvente = mol/L (M)
  const volumenDisolventes = leerComponentes()
    .filter(c => c.rol === 'disolvente')
    .reduce((suma, c) => suma + (parseFloat(c.volumen) || 0), 0); // vacío cuenta como 0
  const concentracion = escala / volumenDisolventes;
  document.getElementById('concentracion').textContent =
    Number.isFinite(concentracion) && concentracion > 0 ? concentracion.toFixed(3) + ' M' : '—';

  pintarResumenPeligros();
}


// -------------------------------------------------------------
// PUBCHEM: datos y seguridad
// -------------------------------------------------------------

// Debajo del nombre: fórmula (con enlace a PubChem si viene de ahí) o un mensaje.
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

// Pictogramas de peligro de la fila. Al pulsarlos se abre la ficha de
// seguridad en PubChem; al pasar el ratón se ven las frases H.
function pintarSeguridad(fila) {
  const caja = fila.querySelector('.c-ghs');
  caja.innerHTML = '';
  const seguridad = fila.dataset.ghs ? JSON.parse(fila.dataset.ghs) : null;
  if (!seguridad || seguridad.pictogramas.length === 0) return;

  const enlace = crear('a', 'pictogramas');
  enlace.href = pubchemEnlace(fila.dataset.cid) + '#section=Safety-and-Hazards';
  enlace.target = '_blank';
  enlace.rel = 'noopener';
  enlace.title = seguridad.frases.join('\n');
  for (const codigo of seguridad.pictogramas) {
    enlace.append(crearPictograma(codigo));
  }
  if (seguridad.senal) {
    enlace.append(crear('span', 'senal', SENALES[seguridad.senal] ?? seguridad.senal));
  }
  caja.append(enlace);
}

function crearPictograma(codigo) {
  const imagen = crear('img', 'ghs');
  imagen.src = `lib/ghs/${codigo}.svg`;
  imagen.alt = NOMBRES_GHS[codigo] ?? codigo;
  imagen.title = NOMBRES_GHS[codigo] ?? codigo;
  return imagen;
}

// Debajo de la tabla: todos los peligros de la reacción juntos.
function pintarResumenPeligros() {
  const resumen = document.getElementById('resumen-peligros');
  const codigos = new Set(leerComponentes().flatMap(c => c.ghs?.pictogramas ?? []));
  resumen.innerHTML = '';
  resumen.hidden = codigos.size === 0;
  if (codigos.size === 0) return;

  resumen.append(crear('strong', '', 'Peligros de la reacción: '));
  for (const codigo of [...codigos].sort()) {
    const item = crear('span', 'peligro');
    item.append(crearPictograma(codigo), NOMBRES_GHS[codigo] ?? codigo);
    resumen.append(item);
  }
}

// Pide a PubChem la seguridad del compuesto de la fila (si tiene CID).
async function cargarSeguridad(fila) {
  const cid = fila.dataset.cid;
  if (!cid) return;
  try {
    const seguridad = await pubchemSeguridad(cid);
    if (fila.dataset.cid !== cid) return; // la fila cambió mientras esperábamos
    fila.dataset.ghs = JSON.stringify(seguridad);
    pintarSeguridad(fila);
    pintarResumenPeligros();
  } catch (error) {
    // Sin conexión: se intentará la próxima vez que se abra la reacción
  }
}

// Al abrir una reacción: buscar la seguridad de los compuestos que aún
// no la tienen (p. ej. añadidos con versiones anteriores de la app).
async function completarSeguridadPendiente() {
  for (const fila of [...cuerpoComponentes.rows]) {
    if (fila.dataset.cid && !fila.dataset.ghs) {
      await cargarSeguridad(fila); // de una en una, para no saturar PubChem
    }
  }
}

// Pregunta a PubChem por el compuesto de la fila y rellena PM, fórmula,
// SMILES, densidad (si es un líquido conocido) y seguridad.
async function buscarEnPubchem(fila) {
  const campoNombre = fila.querySelector('.c-nombre');
  const nombre = campoNombre.value.trim();

  // Si el SMILES lo escribiste tú (no viene de PubChem), el nombre es solo
  // una etiqueta: no buscamos, para no sustituir tu estructura por otra.
  // (Para buscar en PubChem, borra antes el SMILES.)
  const smilesEscritoAMano = !fila.dataset.cid && fila.querySelector('.c-smiles').value.trim();
  if (smilesEscritoAMano) return;

  // El nombre ha cambiado: los datos de PubChem anteriores ya no valen
  delete fila.dataset.cid;
  delete fila.dataset.ghs;
  pintarSeguridad(fila);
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
    const liquido = LIQUIDOS_CONOCIDOS[compuesto.cid];
    if (liquido) fila.querySelector('.c-densidad').value = liquido.densidad;

    pintarInfoCompuesto(fila);
    recalcularComponentes();
    pintarEsquema();
    hayCambiosSinGuardar = true;
    cargarSeguridad(fila);
  } catch (error) {
    pintarInfoCompuesto(fila, 'Sin conexión con PubChem: escribe el PM a mano.');
  }
}

// Al escribir o pegar un SMILES a mano: calcular fórmula y PM.
function actualizarDesdeSmiles(fila) {
  const smiles = fila.querySelector('.c-smiles').value.trim();
  delete fila.dataset.cid; // ya no es (necesariamente) el compuesto de PubChem
  delete fila.dataset.formula;
  delete fila.dataset.ghs;
  pintarSeguridad(fila);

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
  recalcularComponentes();
  pintarEsquema();
}


// -------------------------------------------------------------
// DATOS DE VERSIONES ANTERIORES
// -------------------------------------------------------------

// Hasta la v0.5 había tres listas separadas (reactivos, disolventes y
// productos). Esto las junta en "componentes". Devuelve true si cambió algo.
function migrarExperimento(exp) {
  if (exp.componentes) return false;

  let productos = exp.productos ?? [];
  if (!exp.productos && (exp.pmProducto || exp.masaProducto)) {
    productos = [{ pm: exp.pmProducto, masa: exp.masaProducto }]; // formato de la v0.3
  }
  const componentes = [
    ...(exp.reactivos ?? []).map(r => ({ ...r, rol: 'reactivo', origen: 'equiv' })),
    ...(exp.disolventes ?? []).map(d => ({ nombre: d.nombre, volumen: d.volumen, rol: 'disolvente', origen: 'volumen' })),
    ...productos.map(p => ({ ...p, rol: 'producto', origen: 'masa' })),
  ];
  // Calcular ya masas, mmol y rendimientos (antes no se guardaban)
  const escala = parseFloat(exp.escala);
  exp.componentes = componentes.map(c => calcularComponente(c, escala));

  for (const clave of ['reactivos', 'disolventes', 'productos', 'pmProducto', 'masaProducto']) {
    delete exp[clave];
  }
  return true;
}


// -------------------------------------------------------------
// EVENTOS DE LA TABLA
// -------------------------------------------------------------

document.getElementById('btn-anadir-componente').addEventListener('click', () => {
  anadirFilaComponente();
  hayCambiosSinGuardar = true;
});

// Al escribir en masa, mmol, eq o mL, ese dato pasa a ser el "origen" de la fila.
cuerpoComponentes.addEventListener('input', (evento) => {
  const fila = evento.target.closest('tr');
  const origen = { 'c-masa': 'masa', 'c-mmol': 'mmol', 'c-equiv': 'equiv', 'c-volumen': 'volumen' };
  const dato = origen[evento.target.classList[0]];
  if (!dato) return;
  fila.dataset.origen = dato;

  // Atajo: si pesas el reactivo de 1 eq (el limitante), su cantidad pasa a ser
  // la escala de la reacción y todo lo demás se recalcula.
  const componente = leerComponente(fila);
  if (componente.rol === 'reactivo' && parseFloat(componente.equiv) === 1 && dato !== 'equiv') {
    const calculado = calcularComponente({ ...componente, origen: dato }, NaN);
    if (Number.isFinite(parseFloat(calculado.mmol))) {
      formulario.elements.escala.value = calculado.mmol;
    }
  }
  // (recalcularComponentes() lo llama después el "escuchador" general de app.js)
});

cuerpoComponentes.addEventListener('change', (evento) => {
  const fila = evento.target.closest('tr');
  const clase = evento.target.classList[0];
  if (clase === 'c-nombre') buscarEnPubchem(fila);
  if (clase === 'c-smiles') actualizarDesdeSmiles(fila);
  if (clase === 'c-rol') {
    fila.dataset.rol = evento.target.value;
    // Un disolvente se mide en mL; un producto, por su masa
    if (evento.target.value === 'disolvente') fila.dataset.origen = 'volumen';
    if (evento.target.value === 'producto') fila.dataset.origen = 'masa';
    recalcularComponentes();
    pintarEsquema();
  }
});

// Mientras escribes un nombre → pedir sugerencias a PubChem.
let temporizadorSugerencias;
cuerpoComponentes.addEventListener('input', (evento) => {
  if (!evento.target.classList.contains('c-nombre')) return;
  const textoEscrito = evento.target.value.trim();
  clearTimeout(temporizadorSugerencias);
  if (textoEscrito.length < 3) return;

  // Esperamos 300 ms sin teclear antes de preguntar, para no saturar PubChem.
  temporizadorSugerencias = setTimeout(async () => {
    try {
      const nombres = await pubchemSugerencias(textoEscrito);
      const lista = document.getElementById('sugerencias-pubchem');
      lista.innerHTML = '';
      for (const nombre of nombres) {
        lista.append(new Option('', nombre)); // <option value="nombre">
      }
    } catch (error) {
      // Sin conexión: simplemente no hay sugerencias.
    }
  }, 300);
});
