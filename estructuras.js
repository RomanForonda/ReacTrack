// =============================================================
//  ReacTrack · estructuras.js
//  Dibuja moléculas a partir de su SMILES y calcula fórmula y PM.
//
//  Usa la librería SmilesDrawer (lib/smiles-drawer.min.js, licencia MIT):
//  https://github.com/reymond-group/smilesDrawer
//  Funciona sin internet: el dibujo se hace en el propio navegador.
// =============================================================

// Tamaño del dibujo: píxeles por cada unidad de la librería
// (un enlace mide 30 unidades → 30 × 0.8 = 24 px).
// Usar la misma escala para todas hace que los enlaces midan
// lo mismo en todo el esquema, como en una publicación.
const ESCALA_DIBUJO = 0.8;  // esquema dentro del experimento
const ESCALA_MINI = 0.55;   // esquema resumido en las tarjetas (se encoge si no cabe)

// Masas atómicas (g/mol) de los elementos más habituales en síntesis.
// Si necesitas otro elemento, añádelo aquí.
const MASAS_ATOMICAS = {
  H: 1.008, Li: 6.94, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998,
  Na: 22.990, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06,
  Cl: 35.45, K: 39.098, Ca: 40.078, Ti: 47.867, Cr: 51.996, Mn: 54.938,
  Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Se: 78.971,
  Br: 79.904, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Sn: 118.71,
  I: 126.90, Cs: 132.91, Ba: 137.33, Os: 190.23, Ir: 192.22, Pt: 195.08,
  Au: 196.97, Hg: 200.59, Pb: 207.2, Bi: 208.98,
};

// Dibuja una molécula. Devuelve { svg, formula } o null si el SMILES no es válido.
// Ejemplo: dibujarMolecula('C1=CC=C(C=C1)C=O') → { svg: <svg…>, formula: 'C7H6O' }
function dibujarMolecula(smiles) {
  let resultado = null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const dibujante = new SmilesDrawer.SvgDrawer({});

  // parse() lee el SMILES y llama a la primera función si es correcto
  // o a la segunda si tiene errores (p. ej. un paréntesis sin cerrar).
  SmilesDrawer.parse(
    smiles,
    (arbol) => {
      dibujante.draw(arbol, svg, 'light');
      resultado = { svg, formula: dibujante.getMolecularFormula() };
    },
    () => {}, // SMILES no válido: resultado se queda en null
  );
  if (!resultado) return null;

  // La librería ajusta el "viewBox" (la zona dibujada) al tamaño de la
  // molécula. Damos al SVG un ancho proporcional a esa zona.
  const anchoZona = parseFloat(svg.getAttribute('viewBox').split(' ')[2]);
  const ancho = Math.round(anchoZona * ESCALA_DIBUJO);
  svg.setAttribute('width', ancho);
  svg.setAttribute('height', ancho);
  return resultado;
}

// La librería dibuja siempre en un cuadrado, que deja huecos blancos en
// moléculas alargadas. Esto recorta el dibujo a lo que ocupa de verdad.
// Solo funciona si el dibujo ya está visible en la página.
function recortarMolecula(svg, escala = ESCALA_DIBUJO) {
  const caja = svg.getBBox(); // rectángulo que ocupan las líneas y letras
  if (caja.width === 0) return; // no visible (p. ej. en otra pestaña): se deja igual

  const margen = 6;
  const ancho = caja.width + 2 * margen;
  const alto = caja.height + 2 * margen;
  svg.setAttribute('viewBox', `${caja.x - margen} ${caja.y - margen} ${ancho} ${alto}`);
  svg.setAttribute('width', Math.round(ancho * escala));
  svg.setAttribute('height', Math.round(alto * escala));
}

// -------------------------------------------------------------
// ESQUEMA DE REACCIÓN
//   reactivos  →  productos
//   sobre la flecha: catalizadores (y reactivos sin estructura)
//   debajo de la flecha: disolventes y condiciones
// Se usa en el editor (grande) y en las tarjetas de la lista (pequeño).
// -------------------------------------------------------------

// Construye el esquema dentro de "contenedor" a partir de los datos de un
// experimento: { componentes, temperatura, tiempo, unidadTiempo, atmosfera }.
// Devuelve false si no hay nada que dibujar.
// Importante: el contenedor debe estar visible para poder recortar los dibujos.
function construirEsquema(contenedor, datos, escala = ESCALA_DIBUJO) {
  contenedor.innerHTML = '';
  const componentes = datos.componentes ?? [];
  const conRol = (rol) => componentes.filter(c => c.rol === rol && (c.nombre || c.smiles));
  const reactivos = conRol('reactivo');
  const productos = conRol('producto');

  const izquierda = reactivos.filter(r => r.smiles);
  const sobreFlecha = [...conRol('catalizador'), ...reactivos.filter(r => !r.smiles)];

  const hayAlgo = izquierda.length > 0 || productos.some(p => p.smiles);
  if (!hayAlgo) return false;

  // Lado izquierdo: reactivos separados por "+"
  anadirMoleculas(contenedor, izquierda);

  // Flecha con texto encima y debajo
  const debajoFlecha = [
    ...conRol('disolvente').map(nombreCorto),
    datos.temperatura,
    datos.tiempo ? `${datos.tiempo} ${datos.unidadTiempo || 'h'}` : '',
    datos.atmosfera && datos.atmosfera !== 'Aire' ? datos.atmosfera : '',
  ].filter(Boolean); // quita los textos vacíos

  const flecha = crear('div', 'flecha');
  flecha.append(
    crear('span', 'flecha-texto', sobreFlecha.map(nombreCorto).join(', ')),
    crear('span', 'flecha-linea'),
    crear('span', 'flecha-texto', debajoFlecha.join(', ')),
  );
  contenedor.append(flecha);

  // Lado derecho: productos separados por "+"
  anadirMoleculas(contenedor, productos);

  // Ya en la página, ajustar cada dibujo a su tamaño real
  for (const svg of contenedor.querySelectorAll('svg')) {
    recortarMolecula(svg, escala);
  }
  return true;
}

// Si el esquema es más ancho que su recuadro (p. ej. en el móvil),
// encoge los dibujos lo justo para que quepa (como mucho, a la mitad).
function encajarEsquema(contenedor) {
  const sobra = contenedor.scrollWidth - contenedor.clientWidth; // píxeles que no caben
  if (sobra <= 0) return;

  const dibujos = [...contenedor.querySelectorAll('svg')];
  const anchoDibujos = dibujos.reduce((suma, svg) => suma + Number(svg.getAttribute('width')), 0);
  const factor = Math.max(0.5, (anchoDibujos - sobra) / anchoDibujos);
  for (const svg of dibujos) {
    svg.setAttribute('width', Math.floor(svg.getAttribute('width') * factor));
    svg.setAttribute('height', Math.floor(svg.getAttribute('height') * factor));
  }
}

// Añade varias moléculas al contenedor, con un "+" entre ellas.
function anadirMoleculas(contenedor, compuestos) {
  compuestos.forEach((compuesto, i) => {
    if (i > 0) contenedor.append(crear('span', 'mas', '+'));
    contenedor.append(crearMoleculaEsquema(compuesto));
  });
}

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

// Nombre corto de un compuesto para la flecha:
//  - si es un líquido conocido (por su CID de PubChem): su abreviatura, "THF"
//  - si es un disolvente cuyo nombre acaba en paréntesis: lo de dentro,
//    "Tetrahidrofurano (THF)" → "THF"  (en reactivos no: "NaOH (aq)" se queda igual)
//  - si no, el nombre tal cual
function nombreCorto(componente) {
  const conocido = LIQUIDOS_CONOCIDOS[componente.cid];
  if (conocido) return conocido.abreviatura;
  const nombre = componente.nombre || '';
  const entreParentesis = nombre.match(/\(([^)]+)\)\s*$/); // lo que hay entre ( ) al final
  return componente.rol === 'disolvente' && entreParentesis ? entreParentesis[1] : nombre;
}

// Calcula el peso molecular a partir de la fórmula.
// Ejemplo: 'C7H6O' → 106.12. Devuelve NaN si hay un elemento desconocido.
function pesoMolecular(formula) {
  let total = 0;
  // Cada trozo es un símbolo (Mayúscula + minúscula opcional) y un número opcional: C7, H6, O, Cl3…
  for (const [, elemento, cantidad] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    total += (MASAS_ATOMICAS[elemento] ?? NaN) * (cantidad ? Number(cantidad) : 1);
  }
  return Math.round(total * 100) / 100; // 2 decimales
}
