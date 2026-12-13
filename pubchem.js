// =============================================================
//  ReacTrack · pubchem.js
//  Conexión con PubChem, la base de datos pública de compuestos
//  químicos del NIH (EE. UU.). Gratuita y sin registro.
//  Documentación: https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest
//
//  - Necesita internet. Sin conexión la app sigue funcionando,
//    solo que sin sugerencias ni datos automáticos.
//  - Los nombres en PubChem están en INGLÉS ("benzaldehyde").
//  - PubChem pide no hacer más de 5 consultas por segundo.
// =============================================================

const PUBCHEM = 'https://pubchem.ncbi.nlm.nih.gov/rest';

// Nombres que PubChem no entiende → nombre que sí entiende.
// Sirve para abreviaturas y para nombres en español de compuestos habituales.
// Se escriben en minúsculas y sin tildes. Añade los que uses tú.
const ALIAS_PUBCHEM = {
  'dcm': 'dichloromethane',
  'diclorometano': 'dichloromethane',
  'agua': 'water',
  'metanol': 'methanol',
  'etanol': 'ethanol',
  'acetona': 'acetone',
  'tolueno': 'toluene',
  'hexano': 'hexane',
  'cloroformo': 'chloroform',
  'acetato de etilo': 'ethyl acetate',
  'acoet': 'ethyl acetate',
  'eter dietilico': 'diethyl ether',
  'eter': 'diethyl ether',
  'acetonitrilo': 'acetonitrile',
  'piridina': 'pyridine',
  'acido acetico': 'acetic acid',
  'dioxano': '1,4-dioxane',
  '1,4-dioxano': '1,4-dioxane',
  'benceno': 'benzene',
  'trietilamina': 'triethylamine',
  'tetrahidrofurano': 'tetrahydrofuran',
};

// Traduce un nombre usando ALIAS_PUBCHEM (si no está, lo deja igual).
function nombreParaPubchem(nombre) {
  const clave = nombre.trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, ''); // sin tildes
  return ALIAS_PUBCHEM[clave] ?? nombre;
}

// Devuelve hasta 10 nombres de compuestos que empiezan por "texto".
// Ejemplo: "benzald" → ["benzaldehyde", "3-(Trifluoromethyl)benzaldehyde", ...]
async function pubchemSugerencias(texto) {
  const url = `${PUBCHEM}/autocomplete/compound/${encodeURIComponent(texto)}/json?limit=10`;
  const respuesta = await fetch(url);
  if (!respuesta.ok) return [];
  const datos = await respuesta.json();
  return datos.dictionary_terms?.compound ?? [];
}

// Busca un compuesto por su nombre y devuelve sus propiedades:
//   { cid: 240, formula: "C7H6O", pm: 106.12, smiles: "C1=CC=C(C=C1)C=O" }
// Devuelve null si PubChem no lo conoce.
// Si no hay conexión, lanza un error (app.js lo captura con try/catch).
async function pubchemPropiedades(nombre) {
  const propiedades = 'MolecularFormula,MolecularWeight,SMILES';
  const nombreBuscado = encodeURIComponent(nombreParaPubchem(nombre));
  const url = `${PUBCHEM}/pug/compound/name/${nombreBuscado}/property/${propiedades}/JSON`;
  const respuesta = await fetch(url);
  if (respuesta.status === 404) return null; // no encontrado
  if (!respuesta.ok) throw new Error('PubChem no responde');

  const datos = await respuesta.json();
  const p = datos.PropertyTable.Properties[0]; // el primer resultado es el más relevante
  return {
    cid: p.CID,                          // número de identificación en PubChem
    formula: p.MolecularFormula,
    pm: parseFloat(p.MolecularWeight),   // PubChem lo envía como texto: "106.12"
    smiles: p.SMILES,
  };
}

// Seguridad (GHS) de un compuesto a partir de su CID:
//   { pictogramas: ['GHS02', 'GHS07'], senal: 'Danger', frases: ['H225: Highly flammable…', …] }
// Si PubChem no tiene clasificación, devuelve listas vacías.
async function pubchemSeguridad(cid) {
  const url = `${PUBCHEM}/pug_view/data/compound/${cid}/JSON?heading=GHS+Classification`;
  const respuesta = await fetch(url);
  if (respuesta.status === 404) return { pictogramas: [], senal: '', frases: [] };
  if (!respuesta.ok) throw new Error('PubChem no responde');
  const datos = await respuesta.json();

  // La respuesta es un árbol de secciones. Recorremos todas y juntamos
  // en orden los bloques de información ("Information").
  const bloques = [];
  const recorrer = (seccion) => {
    bloques.push(...(seccion.Information ?? []));
    (seccion.Section ?? []).forEach(recorrer);
  };
  recorrer(datos.Record);

  // PubChem repite la clasificación de varias fuentes: usamos la primera,
  // que es el resumen oficial de la ECHA (Agencia Europea de Sustancias Químicas).
  const primerBloque = (nombre) =>
    bloques.find(b => b.Name === nombre)?.Value?.StringWithMarkup ?? [];

  const pictogramas = primerBloque('Pictogram(s)')
    .flatMap(s => s.Markup ?? [])
    .map(m => m.URL.match(/GHS\d\d/)?.[0]) // ".../images/ghs/GHS07.svg" → "GHS07"
    .filter(Boolean);

  return {
    pictogramas: [...new Set(pictogramas)], // Set quita los repetidos
    senal: primerBloque('Signal')[0]?.String ?? '',
    frases: primerBloque('GHS Hazard Statements').map(s => s.String),
  };
}

// Dirección de la ficha del compuesto en la web de PubChem.
function pubchemEnlace(cid) {
  return `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`;
}
