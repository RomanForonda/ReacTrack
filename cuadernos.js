// =============================================================
//  ReacTrack · cuadernos.js
//  Los CUADERNOS de laboratorio: uno por proyecto.
//
//  Cada cuaderno es un objeto: { id, nombre, prefijo, descripcion, creado }.
//  Cada experimento sabe a qué cuaderno pertenece por su "cuadernoId".
//  El "cuaderno actual" es el que se ve en la pestaña Cuaderno.
// =============================================================

const CLAVE_CUADERNOS = 'reactrack-cuadernos';
const CLAVE_CUADERNO_ACTUAL = 'reactrack-cuaderno-actual';

let cuadernos = JSON.parse(localStorage.getItem(CLAVE_CUADERNOS) ?? '[]');
let idCuadernoActual = localStorage.getItem(CLAVE_CUADERNO_ACTUAL);
let cuadernoEditando = null; // el que está abierto en la ventana de editar

function guardarCuadernos() {
  localStorage.setItem(CLAVE_CUADERNOS, JSON.stringify(cuadernos));
}

function cuadernoActual() {
  return cuadernos.find(c => c.id === idCuadernoActual);
}

function buscarCuaderno(id) {
  return cuadernos.find(c => c.id === id);
}

function elegirCuadernoActual(id) {
  idCuadernoActual = id;
  localStorage.setItem(CLAVE_CUADERNO_ACTUAL, id);
}

function experimentosDelCuaderno(id) {
  return experimentos.filter(e => e.cuadernoId === id);
}

// Deja los datos en orden. Se llama al arrancar y después de importar:
//  - si no hay ningún cuaderno, crea "Mi cuaderno";
//  - los experimentos sin cuaderno (de versiones anteriores) van al actual;
//  - si el cuaderno actual ya no existe, elige el primero.
function prepararCuadernos() {
  if (cuadernos.length === 0) {
    cuadernos.push({
      id: nuevoId(),
      nombre: 'Mi cuaderno',
      prefijo: PREFIJO_CODIGO,
      descripcion: '',
      creado: new Date().toISOString(),
    });
    guardarCuadernos();
  }
  if (!cuadernoActual()) {
    elegirCuadernoActual(cuadernos[0].id);
  }
  let cambiados = 0;
  for (const exp of experimentos) {
    if (!buscarCuaderno(exp.cuadernoId)) {
      exp.cuadernoId = idCuadernoActual;
      cambiados++;
    }
  }
  if (cambiados > 0) guardarExperimentos();
}

// Siguiente código libre del cuaderno: si existen LIG-001 y LIG-004 → LIG-005.
function siguienteCodigo(cuaderno) {
  const prefijo = cuaderno.prefijo || PREFIJO_CODIGO;
  let mayor = 0;
  for (const exp of experimentosDelCuaderno(cuaderno.id)) {
    // ¿El código es "PREFIJO-número"? Entonces nos quedamos con el número.
    const partes = (exp.codigo ?? '').match(/^(.*)-(\d+)$/);
    if (partes && partes[1] === prefijo) {
      mayor = Math.max(mayor, Number(partes[2]));
    }
  }
  return `${prefijo}-${String(mayor + 1).padStart(3, '0')}`;
}

// Rellena un <select> con los cuadernos (para elegir uno).
// Si se da "textoTodos", añade al principio una opción con valor "" para "todos".
function rellenarSelectCuadernos(select, textoTodos) {
  const valorAnterior = select.value;
  select.innerHTML = '';
  if (textoTodos) {
    select.append(new Option(textoTodos, ''));
  }
  for (const cuaderno of cuadernos) {
    select.append(new Option(cuaderno.nombre, cuaderno.id));
  }
  select.value = valorAnterior; // si ya no existe, se queda sin elegir
  if (select.selectedIndex === -1) select.selectedIndex = 0;
}


// -------------------------------------------------------------
// VISTA "CUADERNOS": una tarjeta por cuaderno
// -------------------------------------------------------------

function pintarCuadernos() {
  const lista = document.getElementById('lista-cuadernos');
  lista.innerHTML = '';

  for (const cuaderno of cuadernos) {
    const suyos = experimentosDelCuaderno(cuaderno.id);
    // Fecha más reciente entre sus experimentos
    const ultima = suyos.map(e => e.fecha).filter(Boolean).sort().at(-1);

    const cabecera = crear('div', 'tarjeta-cabecera');
    cabecera.append(crear('strong', '', cuaderno.nombre));
    if (cuaderno.id === idCuadernoActual) {
      cabecera.append(crear('span', 'etiqueta-estado etiqueta-actual', 'Actual'));
    }

    const detalles = [
      `${suyos.length} ${suyos.length === 1 ? 'reacción' : 'reacciones'}`,
      `códigos ${cuaderno.prefijo}-…`,
    ];
    if (ultima) detalles.push(`última: ${ultima}`);

    const botonEditar = crear('button', 'boton-editar', 'Editar');
    botonEditar.type = 'button';
    botonEditar.addEventListener('click', (evento) => {
      evento.stopPropagation(); // que no abra también el cuaderno
      abrirDialogoCuaderno(cuaderno);
    });

    const pie = crear('div', 'tarjeta-pie');
    pie.append(crear('span', 'texto-suave', detalles.join(' · ')), botonEditar);

    const tarjeta = crear('li', 'tarjeta');
    tarjeta.append(cabecera);
    if (cuaderno.descripcion) tarjeta.append(crear('div', '', cuaderno.descripcion));
    tarjeta.append(pie);

    // Al pulsar un cuaderno, pasa a ser el actual y se abre
    tarjeta.addEventListener('click', () => {
      elegirCuadernoActual(cuaderno.id);
      mostrarVista('vista-cuaderno');
    });
    lista.append(tarjeta);
  }
}


// -------------------------------------------------------------
// VENTANA PARA CREAR / EDITAR UN CUADERNO
// (un <dialog> de index.html: una ventanita encima de la página)
// -------------------------------------------------------------

const dialogoCuaderno = document.getElementById('dialogo-cuaderno');
const formularioCuaderno = document.getElementById('formulario-cuaderno');

// cuaderno = null → crear uno nuevo
function abrirDialogoCuaderno(cuaderno = null) {
  cuadernoEditando = cuaderno;
  document.getElementById('titulo-dialogo-cuaderno').textContent =
    cuaderno ? 'Editar cuaderno' : 'Nuevo cuaderno';
  formularioCuaderno.elements.nombre.value = cuaderno?.nombre ?? '';
  formularioCuaderno.elements.prefijo.value = cuaderno?.prefijo ?? '';
  formularioCuaderno.elements.descripcion.value = cuaderno?.descripcion ?? '';
  // Solo se puede borrar un cuaderno vacío (así nunca se pierden reacciones)
  document.getElementById('btn-borrar-cuaderno').hidden =
    !cuaderno || experimentosDelCuaderno(cuaderno.id).length > 0;
  dialogoCuaderno.showModal();
}

document.getElementById('btn-nuevo-cuaderno').addEventListener('click', () => {
  abrirDialogoCuaderno();
});

// "Guardar": el <form method="dialog"> cierra la ventana él solo
formularioCuaderno.addEventListener('submit', () => {
  const datos = {
    nombre: formularioCuaderno.elements.nombre.value.trim(),
    // Prefijo en mayúsculas y sin espacios: "lig " → "LIG"
    prefijo: formularioCuaderno.elements.prefijo.value.trim().toUpperCase().replace(/\s+/g, ''),
    descripcion: formularioCuaderno.elements.descripcion.value.trim(),
  };
  if (cuadernoEditando) {
    Object.assign(cuadernoEditando, datos); // copia los datos nuevos encima
  } else {
    const nuevo = { id: nuevoId(), ...datos, creado: new Date().toISOString() };
    cuadernos.push(nuevo);
    elegirCuadernoActual(nuevo.id); // el recién creado pasa a ser el actual
  }
  guardarCuadernos();
  pintarCuadernos();
});

document.getElementById('btn-cancelar-cuaderno').addEventListener('click', () => {
  dialogoCuaderno.close();
});

document.getElementById('btn-borrar-cuaderno').addEventListener('click', () => {
  if (!confirm(`¿Borrar el cuaderno «${cuadernoEditando.nombre}»?`)) return;
  cuadernos = cuadernos.filter(c => c !== cuadernoEditando);
  guardarCuadernos();
  prepararCuadernos(); // por si era el actual o el último
  dialogoCuaderno.close();
  pintarCuadernos();
});
