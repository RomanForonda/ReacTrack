// =============================================================
//  ReacTrack · busqueda.js
//  Búsqueda rápida de reacciones en TODOS los cuadernos.
//
//  Busca en: código, título, cuaderno, reactivos, productos (nombre
//  y SMILES), disolventes, condiciones, procedimiento y observaciones.
//  Sin distinguir mayúsculas ni tildes: "benzaldehido" encuentra "benzaldehído".
//  Con varias palabras, la reacción debe contenerlas todas: "Pd THF".
// =============================================================

const campoBusqueda = document.getElementById('texto-busqueda');
const filtroCuaderno = document.getElementById('filtro-cuaderno');
const filtroEstado = document.getElementById('filtro-estado');
const resultadosBusqueda = document.getElementById('resultados-busqueda');
const resumenBusqueda = document.getElementById('resumen-busqueda');

// Máximo de tarjetas a la vez (dibujar muchas estructuras lleva tiempo)
const MAX_RESULTADOS = 50;

// Texto "normalizado": minúsculas y sin tildes ("Ácido" → "acido").
function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')                  // separa cada letra de su tilde: "á" → "a" + "´"
    .replace(/[̀-ͯ]/g, '')   // y quita las tildes
    .toLowerCase();
}

// Todo el texto de un experimento en el que se puede buscar, junto.
function textoBuscable(exp) {
  const compuestos = [...(exp.reactivos ?? []), ...(exp.productos ?? [])];
  return normalizar([
    exp.codigo, exp.titulo, exp.estado, exp.fecha,
    buscarCuaderno(exp.cuadernoId)?.nombre,
    ...compuestos.flatMap(c => [c.nombre, c.smiles, c.formula]),
    ...(exp.disolventes ?? []).map(d => d.nombre),
    exp.temperatura, exp.procedimiento, exp.observaciones,
  ].join(' '));
}

function pintarBusqueda() {
  rellenarSelectCuadernos(filtroCuaderno, 'Todos los cuadernos');

  const palabras = normalizar(campoBusqueda.value).split(/\s+/).filter(Boolean);
  const encontrados = experimentos
    .filter(exp => !filtroCuaderno.value || exp.cuadernoId === filtroCuaderno.value)
    .filter(exp => !filtroEstado.value || exp.estado === filtroEstado.value)
    .filter(exp => {
      const texto = textoBuscable(exp);
      return palabras.every(palabra => texto.includes(palabra));
    })
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '')); // más recientes primero

  // Resumen: "3 reacciones" (y aviso si hay más de las que se muestran)
  let resumen = `${encontrados.length} ${encontrados.length === 1 ? 'reacción' : 'reacciones'}`;
  if (encontrados.length > MAX_RESULTADOS) {
    resumen += ` (se muestran las ${MAX_RESULTADOS} más recientes: afina la búsqueda)`;
  }
  resumenBusqueda.textContent = resumen;

  resultadosBusqueda.innerHTML = '';
  for (const exp of encontrados.slice(0, MAX_RESULTADOS)) {
    // true → la tarjeta muestra también el nombre del cuaderno
    resultadosBusqueda.append(crearTarjetaExperimento(exp, true));
  }
}

// Buscar mientras se escribe, esperando 250 ms sin teclear.
let temporizadorBusqueda;
campoBusqueda.addEventListener('input', () => {
  clearTimeout(temporizadorBusqueda);
  temporizadorBusqueda = setTimeout(pintarBusqueda, 250);
});
filtroCuaderno.addEventListener('change', pintarBusqueda);
filtroEstado.addEventListener('change', pintarBusqueda);
