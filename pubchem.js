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
  const url = `${PUBCHEM}/pug/compound/name/${encodeURIComponent(nombre)}/property/${propiedades}/JSON`;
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

// Dirección de la ficha del compuesto en la web de PubChem.
function pubchemEnlace(cid) {
  return `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`;
}
