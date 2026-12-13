// =============================================================
//  ReacTrack · copias.js
//  Copia de seguridad COMPLETA en un solo archivo .json:
//  cuadernos + reacciones + papers + fotos.
//
//  Los archivos (PDF, fotos) se guardan dentro del .json convertidos
//  a texto ("base64"). Por eso la copia ocupa algo más (~⅓) que los
//  archivos originales.
// =============================================================

// Archivo → texto "data:application/pdf;base64,JVBERi0xLj…"
function archivoATexto(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(lector.result);
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(archivo);
  });
}

// Texto "data:…;base64,…" → archivo (Blob) otra vez
function textoAArchivo(textoDatos) {
  const [cabecera, base64] = textoDatos.split(',');
  const tipo = cabecera.match(/data:([^;]*)/)[1];  // p. ej. "image/jpeg"
  const binario = atob(base64);                     // base64 → bytes (como texto)
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) {
    bytes[i] = binario.charCodeAt(i);
  }
  return new Blob([bytes], { type: tipo });
}

async function exportarCopia() {
  const boton = document.getElementById('btn-exportar');
  boton.disabled = true;
  boton.textContent = 'Preparando copia…';
  try {
    // Reunir todos los papers y fotos de todas las reacciones
    const archivos = {};
    for (const exp of experimentos) {
      for (const adjunto of exp.adjuntos ?? []) {
        const archivo = await leerArchivo(adjunto.id);
        if (archivo) archivos[adjunto.id] = await archivoATexto(archivo);
      }
    }
    const copia = {
      formato: 'reactrack',
      version: 3,
      creada: new Date().toISOString(),
      cuadernos,
      experimentos,
      archivos,
    };
    const blob = new Blob([JSON.stringify(copia)], { type: 'application/json' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = `reactrack-copia-${hoy()}.json`;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 10000); // liberar memoria
  } catch (error) {
    alert('No se pudo preparar la copia: ' + error.message);
  } finally {
    boton.disabled = false;
    boton.textContent = 'Exportar copia completa';
  }
}

// Importar una copia: se COMBINA con lo que ya hay (las reacciones con el
// mismo identificador se sustituyen por las de la copia).
async function importarCopia(archivo) {
  const datos = JSON.parse(await archivo.text());
  // Copias antiguas: solo una lista de experimentos.
  // Copias nuevas: { cuadernos, experimentos, archivos }
  const importados = Array.isArray(datos) ? datos : datos.experimentos;
  if (!Array.isArray(importados)) throw new Error('Formato no válido');

  // 1) Archivos primero: si fallan (p. ej. sin espacio), no se importa nada más
  const archivos = Object.entries(datos.archivos ?? {});
  for (const [id, textoDatos] of archivos) {
    await guardarArchivo(id, textoAArchivo(textoDatos));
  }
  // 2) Cuadernos y reacciones
  for (const cuaderno of datos.cuadernos ?? []) {
    if (!buscarCuaderno(cuaderno.id)) cuadernos.push(cuaderno);
  }
  guardarCuadernos();
  for (const exp of importados) {
    ponerEnLista(exp);
  }
  prepararDatos(); // adapta formatos antiguos y asigna cuaderno a los que no tienen
  guardarExperimentos();
  return { reacciones: importados.length, archivos: archivos.length };
}

document.getElementById('btn-exportar').addEventListener('click', exportarCopia);

document.getElementById('input-importar').addEventListener('change', async (evento) => {
  const archivo = evento.target.files[0];
  if (!archivo) return;
  try {
    const resultado = await importarCopia(archivo);
    pintarCuadernos();
    alert(`Importadas ${resultado.reacciones} reacciones y ${resultado.archivos} archivos.`);
  } catch (error) {
    alert('No se pudo importar. ¿Es una copia exportada desde ReacTrack?\n' + error.message);
  }
  evento.target.value = ''; // permite volver a importar el mismo archivo
});
