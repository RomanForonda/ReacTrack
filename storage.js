// =============================================================
//  ReacTrack · storage.js
//  WHERE the data is saved in the browser (localStorage), and the
//  conversion of data saved by earlier versions of the app.
//
//  Up to v0.6 the app was written in Spanish and so was the saved data
//  ("codigo", "fecha", estado "Terminado"…). From v0.7 on it is saved in
//  English, with codes instead of texts (status "done", role "solvent"…),
//  so the same reaction can be shown in any language.
//
//  The first time v0.7 opens, migrateLegacyStorage() converts the old data
//  and saves it under the new keys. The old data is NOT deleted: it stays
//  in the browser, untouched, as a safety copy.
// =============================================================

// Names ("keys") under which each piece of data is saved in localStorage
const EXPERIMENTS_KEY = 'reactrack-experiments';
const NOTEBOOKS_KEY = 'reactrack-notebooks';
const CURRENT_NOTEBOOK_KEY = 'reactrack-current-notebook';

// Reads a saved value. If the text is damaged (it cannot be read as JSON),
// the app still opens: the damaged text is kept apart, under
// "<key>-damaged", so it is not lost, and the default value is used.
function readSaved(key, fallback) {
  const text = localStorage.getItem(key);
  if (!text) return fallback;
  try {
    const value = JSON.parse(text);
    return value ?? fallback; // the text "null" → default value
  } catch (error) {
    console.error('Damaged data in', key, error);
    try { localStorage.setItem(key + '-damaged', text); } catch (ignored) { /* no space */ }
    return fallback;
  }
}

// Saves a value. If the browser is full, the person is told (once) and the
// error goes on, so whoever called knows that it was NOT saved.
let storageFullWarned = false;
function writeSaved(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    if (error.name === 'QuotaExceededError' && !storageFullWarned) {
      storageFullWarned = true;
      alert(t('storage.full'));
    }
    throw error;
  }
}

function loadList(key) {
  const list = readSaved(key, []);
  return Array.isArray(list) ? list : [];
}

function saveList(key, list) {
  writeSaved(key, list);
}


// -------------------------------------------------------------
// DATA FROM EARLIER VERSIONS (in Spanish)
// -------------------------------------------------------------

// Keys used up to v0.6
const LEGACY_KEYS = {
  experiments: 'reactrack-experimentos',
  notebooks: 'reactrack-cuadernos',
  currentNotebook: 'reactrack-cuaderno-actual',
};

// Old Spanish texts → new codes
const LEGACY_STATUSES = { 'Planificado': 'planned', 'En curso': 'running', 'Terminado': 'done', 'Fallido': 'failed' };
const LEGACY_ROLES = { reactivo: 'reactant', catalizador: 'catalyst', disolvente: 'solvent', producto: 'product' };
const LEGACY_SOURCES = { masa: 'mass', mmol: 'mmol', equiv: 'equiv', volumen: 'volume' };
const LEGACY_TIME_UNITS = { h: 'h', min: 'min', 'días': 'days' };
const LEGACY_ATMOSPHERES = { 'Aire': 'air', 'N₂': 'N2', 'Ar': 'Ar' };
const LEGACY_CATEGORIES = { paper: 'paper', foto: 'photo' };
const LEGACY_PURIFICATIONS = {
  'Ninguna (producto crudo)': 'none',
  'Recristalización': 'recrystallization',
  'Cromatografía en columna': 'column',
  'Cromatografía preparativa (TLC/HPLC)': 'preparative',
  'Destilación': 'distillation',
  'Extracción': 'extraction',
  'Filtración / lavado': 'filtration',
  'Precipitación': 'precipitation',
  'Sublimación': 'sublimation',
  'Otro': 'other',
};

// Is it data in the old (Spanish) format?
function isLegacyExperiment(exp) {
  return 'codigo' in exp;
}
function isLegacyNotebook(notebook) {
  return 'nombre' in notebook;
}

// Old notebook → new notebook
function convertLegacyNotebook(old) {
  return {
    id: old.id,
    name: old.nombre ?? '',
    prefix: old.prefijo ?? '',
    description: old.descripcion ?? '',
    created: old.creado,
  };
}

// Old component (v0.6) → new component
function convertLegacyComponent(old) {
  const component = {
    role: LEGACY_ROLES[old.rol] ?? 'reactant',
    name: old.nombre ?? '',
    smiles: old.smiles ?? '',
    cid: old.cid ?? '',
    formula: old.formula ?? '',
    source: LEGACY_SOURCES[old.origen] ?? defaultSource({}),
    mw: old.pm ?? '',
    mass: old.masa ?? '',
    mmol: old.mmol ?? '',
    equiv: old.equiv ?? '',
    volume: old.volumen ?? '',
    density: old.densidad ?? '',
  };
  if (old.ghs) {
    component.ghs = {
      pictograms: old.ghs.pictogramas ?? [],
      signal: old.ghs.senal ?? '',
      statements: old.ghs.frases ?? [],
    };
  }
  return component;
}

// Up to v0.5 there were three separate lists (reactivos, disolventes and
// productos). This joins them into one list of components.
function componentsFromOldLists(old, scale) {
  let products = old.productos ?? [];
  if (!old.productos && (old.pmProducto || old.masaProducto)) {
    products = [{ pm: old.pmProducto, masa: old.masaProducto }]; // v0.3 format
  }
  const components = [
    ...(old.reactivos ?? []).map(r => ({ ...r, rol: 'reactivo', origen: 'equiv' })),
    ...(old.disolventes ?? []).map(d => ({ nombre: d.nombre, volumen: d.volumen, rol: 'disolvente', origen: 'volumen' })),
    ...products.map(p => ({ ...p, rol: 'producto', origen: 'masa' })),
  ].map(convertLegacyComponent);
  // Calculate masses, mmol and yields now (they were not saved before)
  return components.map(c => calculateComponent(c, parseFloat(scale)));
}

// Old history entry ("Cerrada", "Reabierta (estado: En curso)"…) → { date, action, status }
function convertLegacyHistory(old) {
  const reopened = old.accion.match(/^Reabierta \(estado: (.*)\)$/);
  if (reopened) return { date: old.fecha, action: 'reopened', status: LEGACY_STATUSES[reopened[1]] ?? '' };
  if (old.accion.startsWith('Desbloqueada')) return { date: old.fecha, action: 'unlocked' };
  return { date: old.fecha, action: 'closed' };
}

// Old experiment (any version up to v0.6) → new experiment
function convertLegacyExperiment(old) {
  const exp = {
    id: old.id,
    code: old.codigo ?? '',
    date: old.fecha ?? '',
    title: old.titulo ?? '',
    status: LEGACY_STATUSES[old.estado] ?? 'planned',
    notebookId: old.cuadernoId,
    scale: old.escala ?? '',
    temperature: old.temperatura ?? '',
    time: old.tiempo ?? '',
    timeUnit: LEGACY_TIME_UNITS[old.unidadTiempo] ?? 'h',
    atmosphere: LEGACY_ATMOSPHERES[old.atmosfera] ?? 'air',
    procedure: old.procedimiento ?? '',
    purification: LEGACY_PURIFICATIONS[old.purificacion] ?? '',
    purificationDetails: old.purificacionDetalles ?? '',
    notes: old.observaciones ?? '',
    components: old.componentes
      ? old.componentes.map(convertLegacyComponent)
      : componentsFromOldLists(old, old.escala),
    attachments: (old.adjuntos ?? []).map(a => ({
      id: a.id,
      name: a.nombre,
      type: a.tipo,
      size: a.tamano,
      category: LEGACY_CATEGORIES[a.categoria] ?? 'paper',
      date: a.fecha,
    })),
    created: old.creado,
    modified: old.modificado,
  };
  if (old.cerrado) exp.closed = old.cerrado;
  if (old.historial) exp.history = old.historial.map(convertLegacyHistory);
  return exp;
}

// Leaves any experiment or notebook in the current format
// (also used when importing old backups).
function upgradeExperiment(exp) {
  return isLegacyExperiment(exp) ? convertLegacyExperiment(exp) : exp;
}
function upgradeNotebook(notebook) {
  return isLegacyNotebook(notebook) ? convertLegacyNotebook(notebook) : notebook;
}

// Runs once, the first time v0.7 opens on a device with older data.
function migrateLegacyStorage() {
  const alreadyMigrated = localStorage.getItem(EXPERIMENTS_KEY) || localStorage.getItem(NOTEBOOKS_KEY);
  if (alreadyMigrated) return;

  const oldExperiments = loadList(LEGACY_KEYS.experiments);
  const oldNotebooks = loadList(LEGACY_KEYS.notebooks);
  if (oldExperiments.length === 0 && oldNotebooks.length === 0) return; // nothing to convert

  saveList(EXPERIMENTS_KEY, oldExperiments.map(upgradeExperiment));
  saveList(NOTEBOOKS_KEY, oldNotebooks.map(upgradeNotebook));
  const oldCurrent = localStorage.getItem(LEGACY_KEYS.currentNotebook);
  if (oldCurrent) localStorage.setItem(CURRENT_NOTEBOOK_KEY, oldCurrent);
}

migrateLegacyStorage();
