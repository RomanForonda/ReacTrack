// =============================================================
//  ReacTrack · archivos.js
//  Guarda los papers (PDF) y las fotos dentro del navegador,
//  usando IndexedDB.
//
//  ¿Por qué no en localStorage, como los experimentos?
//  localStorage solo admite ~5 MB y únicamente texto. IndexedDB
//  admite archivos grandes (cientos de MB, según el espacio libre).
//
//  Cada archivo se guarda con un "id". El experimento solo guarda
//  una lista con los datos del archivo: { id, nombre, tipo, tamano, categoria }.
// =============================================================

const NOMBRE_BD = 'reactrack';
const ALMACEN_ARCHIVOS = 'archivos';

// Pide al navegador que no borre estos datos aunque falte espacio.
// (Algunos navegadores lo conceden sin preguntar, otros lo ignoran.)
navigator.storage?.persist?.();

// Abre la base de datos (la crea la primera vez). Se abre una sola vez
// y se reutiliza: por eso guardamos la "promesa" en una variable.
let promesaBaseDatos = null;
function abrirBaseDatos() {
  if (!promesaBaseDatos) {
    promesaBaseDatos = new Promise((resolver, rechazar) => {
      const peticion = indexedDB.open(NOMBRE_BD, 1);
      peticion.onupgradeneeded = () => peticion.result.createObjectStore(ALMACEN_ARCHIVOS);
      peticion.onsuccess = () => resolver(peticion.result);
      peticion.onerror = () => rechazar(peticion.error);
    });
  }
  return promesaBaseDatos;
}

// Hace una operación en el almacén de archivos y espera a que termine.
// IndexedDB funciona con "eventos"; aquí lo convertimos en algo que se
// puede usar con await, que es más fácil de leer.
async function operacionArchivos(modo, accion) {
  const baseDatos = await abrirBaseDatos();
  return new Promise((resolver, rechazar) => {
    const transaccion = baseDatos.transaction(ALMACEN_ARCHIVOS, modo);
    const peticion = accion(transaccion.objectStore(ALMACEN_ARCHIVOS));
    transaccion.oncomplete = () => resolver(peticion.result);
    transaccion.onerror = () => rechazar(transaccion.error);
    transaccion.onabort = () => rechazar(transaccion.error); // p. ej. sin espacio
  });
}

// --- Las tres funciones que usa app.js ---

function guardarArchivo(id, archivo) {
  return operacionArchivos('readwrite', almacen => almacen.put(archivo, id));
}

function leerArchivo(id) {
  return operacionArchivos('readonly', almacen => almacen.get(id));
}

function borrarArchivo(id) {
  return operacionArchivos('readwrite', almacen => almacen.delete(id));
}
