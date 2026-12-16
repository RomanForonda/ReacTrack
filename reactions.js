// =============================================================
//  ReacTrack · reactions.js
//  AUTOMATIC PRODUCT: write the name of the reaction (Suzuki, amide
//  coupling, reductive amination…) and the app draws the product for you.
//
//  How it works, in three steps:
//   1. The name you typed is looked up in REACTION_TEMPLATES (below).
//   2. Each template is a "reaction SMARTS": a rule that says which bonds
//      are broken and made. Example (amide coupling):
//         acid + amine  >>  amide
//      It is read by RDKit (the same engine as the substructure search).
//   3. RDKit applies the rule to the reactants of the table and gives the
//      SMILES of the product, which is written in a "product" row.
//      Then PubChem is asked whether that structure has a known name.
//
//  IT IS A SUGGESTION, never a certainty: the chemist checks it. Side
//  products, regiochemistry and stereochemistry are NOT predicted.
//
//  TO ADD A REACTION OF YOUR OWN: copy one block of REACTION_TEMPLATES,
//  write its names (as people type them, in English and Spanish) and its
//  rule. Nothing else has to be changed.
//
//  How to read a rule:  reactant1.reactant2 >> product
//   [C:1]      a carbon, "numbered 1" so it can be found again in the product
//   [c:1]      lower case c = aromatic carbon
//   [N;H1,H2]  a nitrogen with one or two hydrogens
//   [Br,I,Cl]  bromine, iodine or chlorine
//   X3, X2     how many connections the atom has
//   $(...)     "an atom of this environment"
// =============================================================

// Pieces used in several rules (so they are written only once).
// HALIDE is a whole atom (with its [ ]); AMINE is only the INSIDE of the
// brackets, so each rule can add its own number: `[${AMINE}:3]`.
const HALIDE = '[Br,I,Cl,$([OX2]S(=O)(=O)C(F)(F)F)]';  // Br, I, Cl or a triflate
const AMINE = 'NX3;H1,H2;!$(N-[#6]=[O,S,N]);!$(N-S(=O)=O);!$(N-[N+]);!$(n)'; // a free amine

// THE LIBRARY OF REACTIONS.
//   id      : internal name (also the key of its text in i18n.js: reaction.<id>)
//   names   : what people type. Lower case, without accents. The first one is
//             the one offered in the suggestion list.
//   smarts  : one rule, or several that are tried in order.
const REACTION_TEMPLATES = [
  // ---------- Palladium cross-couplings ----------
  {
    id: 'suzuki',
    names: { en: ['suzuki', 'suzuki-miyaura', 'suzuki coupling'],
             es: ['suzuki', 'suzuki-miyaura', 'acoplamiento de suzuki'] },
    smarts: [`[#6;c,$(C=C):1][BX3]([OX2,F])[OX2,F].[c:2]-${HALIDE}>>[#6:1]-[c:2]`],
  },
  {
    id: 'sonogashira',
    names: { en: ['sonogashira'], es: ['sonogashira'] },
    smarts: [`[C:1]#[CX2H1:2].[c:3]-${HALIDE}>>[C:1]#[C:2]-[c:3]`],
  },
  {
    id: 'buchwald',
    names: { en: ['buchwald', 'buchwald-hartwig', 'c-n coupling', 'amination'],
             es: ['buchwald', 'buchwald-hartwig', 'acoplamiento c-n', 'aminacion'] },
    smarts: [`[c:1]-${HALIDE}.[${AMINE}:2]>>[c:1]-[N:2]`],
  },
  {
    id: 'heck',
    names: { en: ['heck', 'mizoroki-heck'], es: ['heck', 'mizoroki-heck'] },
    smarts: [`[c:1]-${HALIDE}.[CX3H2:2]=[CX3:3]>>[c:1][CH1:2]=[CX3:3]`],
  },
  {
    id: 'negishi',
    names: { en: ['negishi'], es: ['negishi'] },
    smarts: [`[#6:1][Zn][Br,Cl,I].[c:2]-${HALIDE}>>[#6:1]-[c:2]`],
  },
  {
    id: 'stille',
    names: { en: ['stille'], es: ['stille'] },
    smarts: [`[#6:1][Sn]([#6])([#6])[#6].[c:2]-${HALIDE}>>[#6:1]-[c:2]`],
  },

  // ---------- Amides and esters ----------
  {
    id: 'amide',
    names: { en: ['amide', 'amide coupling', 'amidation', 'peptide coupling', 'hatu', 'edc'],
             es: ['amida', 'acoplamiento amida', 'acoplamiento de amida', 'amidacion', 'hatu', 'edc'] },
    smarts: [
      `[CX3:1](=[OX1:2])[OX2H1].[${AMINE}:3]>>[C:1](=[O:2])[N:3]`,
      `[CX3:1](=[OX1:2])[Cl,Br,$([OX2]C(=O))].[${AMINE}:3]>>[C:1](=[O:2])[N:3]`,
    ],
  },
  {
    id: 'esterification',
    names: { en: ['esterification', 'ester', 'fischer'], es: ['esterificacion', 'ester', 'fischer'] },
    smarts: [`[CX3:1](=[OX1:2])[OX2H1].[OX2H1:3][#6;!$(C=O):4]>>[C:1](=[O:2])[O:3][#6:4]`],
  },
  {
    id: 'hydrolysis',
    names: { en: ['saponification', 'ester hydrolysis', 'hydrolysis', 'deprotection ester'],
             es: ['saponificacion', 'hidrolisis de ester', 'hidrolisis'] },
    smarts: [`[CX3:1](=[OX1:2])[OX2H0:3][#6]>>[C:1](=[O:2])[O:3][H]`],
  },

  // ---------- Reductions and oxidations ----------
  {
    id: 'nitroReduction',
    names: { en: ['nitro reduction', 'nitro to amine', 'nitroreduction'],
             es: ['reduccion de nitro', 'nitro a amina', 'reduccion del nitro'] },
    smarts: ['[c,C:1][NX3+](=[OX1])[OX1-]>>[*:1][NH2]'],
  },
  {
    id: 'carbonylReduction',
    names: { en: ['reduction', 'nabh4', 'borohydride', 'ketone reduction', 'aldehyde reduction', 'luche'],
             es: ['reduccion', 'nabh4', 'borohidruro', 'reduccion de cetona', 'reduccion de aldehido'] },
    smarts: [`[CX3;H1,$([CX3]([#6])[#6]);!$(C-[O,N,S]):1]=[OX1:2]>>[C:1][O:2][H]`],
  },
  {
    id: 'esterReduction',
    names: { en: ['lialh4', 'ester reduction', 'dibal'], es: ['lialh4', 'reduccion de ester', 'dibal'] },
    smarts: [`[CX3:1](=[OX1:2])[OX2H0][#6]>>[C:1][O:2][H]`,
             `[CX3:1](=[OX1:2])[OX2H1]>>[C:1][O:2][H]`],
  },
  {
    id: 'nitrileReduction',
    names: { en: ['nitrile reduction', 'nitrile to amine'], es: ['reduccion de nitrilo', 'nitrilo a amina'] },
    smarts: ['[#6:1][CX2:2]#[NX1:3]>>[#6:1][C:2][N:3]'],
  },
  {
    id: 'hydrogenation',
    names: { en: ['hydrogenation', 'h2', 'pd/c'], es: ['hidrogenacion', 'h2', 'pd/c'] },
    smarts: ['[CX3:1]=[CX3:2]>>[C:1][C:2]', '[CX2:1]#[CX2:2]>>[C:1]=[C:2]'],
  },
  {
    id: 'azideReduction',
    names: { en: ['staudinger', 'azide reduction'], es: ['staudinger', 'reduccion de azida'] },
    smarts: ['[#6:1][NX2:2]=[N+]=[N-]>>[#6:1][N:2]([H])[H]'],
  },
  {
    id: 'alcoholOxidation',
    names: { en: ['oxidation', 'swern', 'dess-martin', 'pcc', 'alcohol oxidation'],
             es: ['oxidacion', 'swern', 'dess-martin', 'pcc', 'oxidacion de alcohol'] },
    smarts: ['[CX4;H1,H2;!$(C-[O,N,S]-[!H]):1][OX2H1:2]>>[C:1]=[O:2]'],
  },
  {
    id: 'aldehydeOxidation',
    names: { en: ['aldehyde oxidation', 'pinnick', 'jones'], es: ['oxidacion de aldehido', 'pinnick', 'jones'] },
    smarts: ['[CX3H1:1]=[OX1:2]>>[C:1](=[O:2])[OX2H1]'],
  },

  // ---------- Other classics ----------
  {
    id: 'snar',
    names: { en: ['snar', 'nucleophilic aromatic substitution'],
             es: ['snar', 'sustitucion nucleofila aromatica'] },
    smarts: [`[c;$(c[F,Cl,Br,I]):1]-[F,Cl,Br,I].[N,O,S;H1,H2;!$([N,O,S]=*);!$(N-[#6]=[O,S,N]):2]>>[c:1]-[*:2]`],
  },
  {
    id: 'reductiveAmination',
    names: { en: ['reductive amination', 'nabh(oac)3', 'nabh3cn'],
             es: ['aminacion reductiva', 'aminacion reductora', 'nabh(oac)3', 'nabh3cn'] },
    smarts: [`[CX3;H1,$([CX3]([#6])[#6]):1]=[OX1].[${AMINE}:2]>>[C:1][N:2]`],
  },
  {
    id: 'wittig',
    names: { en: ['wittig', 'hwe', 'horner-wadsworth-emmons'],
             es: ['wittig', 'hwe', 'horner-wadsworth-emmons'] },
    smarts: ['[CX3;H1,$([CX3]([#6])[#6]):1]=[OX1].[CX3:2]=[P]>>[C:1]=[C:2]',
             '[CX3;H1,$([CX3]([#6])[#6]):1]=[OX1].[CX4;H1,H2:2][P](=[OX1])([OX2][#6])[OX2][#6]>>[C:1]=[C:2]'],
  },
  {
    id: 'grignard',
    names: { en: ['grignard', 'organolithium', 'nucleophilic addition'],
             es: ['grignard', 'organolitico', 'adicion nucleofila'] },
    smarts: ['[#6:1][Mg][Br,Cl,I].[CX3:2]=[OX1:3]>>[#6:1][C:2][O:3][H]',
             '[#6:1][Li].[CX3:2]=[OX1:3]>>[#6:1][C:2][O:3][H]'],
  },
  {
    id: 'bocProtection',
    names: { en: ['boc protection', 'boc2o', 'protection'], es: ['proteccion boc', 'boc2o', 'proteccion'] },
    smarts: [`[${AMINE}:1]>>[N:1]C(=O)OC(C)(C)C`],
  },
  {
    id: 'bocDeprotection',
    names: { en: ['boc deprotection', 'tfa', 'deprotection'], es: ['desproteccion boc', 'tfa', 'desproteccion'] },
    smarts: ['[NX3:1]C(=O)OC(C)(C)C>>[N:1][H]'],
  },
  {
    id: 'mitsunobu',
    names: { en: ['mitsunobu'], es: ['mitsunobu'] },
    smarts: ['[CX4;H1,H2:1][OX2H1].[OX2H1:2][#6:3]>>[C:1][O:2][#6:3]',
             '[CX4;H1,H2:1][OX2H1].[NX3;H1:2]([#6])[#6]>>[C:1][N:2]'],
  },

  // ---------- Rearrangements ----------
  {
    id: 'beckmann',
    names: { en: ['beckmann'], es: ['beckmann'] },
    smarts: ['[#6:1][CX3:2](=[NX2][OX2H1])[#6:3]>>[#6:1][C:2](=O)[NH][#6:3]'],
  },
  {
    id: 'curtius',
    names: { en: ['curtius'], es: ['curtius'] },
    smarts: ['[#6:1][CX3](=[OX1])[OX2H1]>>[#6:1][NH2]',
             '[#6:1][CX3](=[OX1])[NX2]=[N+]=[N-]>>[#6:1][NH2]'],
  },
  {
    id: 'hofmann',
    names: { en: ['hofmann rearrangement'], es: ['transposicion de hofmann'] },
    smarts: ['[#6:1][CX3](=[OX1])[NX3H2]>>[#6:1][NH2]'],
  },

  // ---------- Cycloadditions ----------
  {
    id: 'dielsAlder',
    names: { en: ['diels-alder', 'diels alder', 'cycloaddition'],
             es: ['diels-alder', 'diels alder', 'cicloadicion'] },
    smarts: ['[CX3:1]=[CX3:2][CX3:3]=[CX3:4].[CX3:5]=[CX3:6]>>[C:1]1[C:2]=[C:3][C:4][C:5][C:6]1'],
  },
  {
    id: 'click',
    names: { en: ['click', 'cuaac', 'huisgen', 'azide-alkyne'],
             es: ['click', 'cuaac', 'huisgen', 'azida-alquino'] },
    smarts: ['[#6:1][NX2:2]=[N+:3]=[N-:4].[C:5]#[CX2H1:6]>>[#6:1][n:2]1[n+0:3][n+0:4][c:5][cH:6]1'],
  },

  // ---------- Photoredox and organocatalysis ----------
  {
    id: 'giese',
    names: { en: ['giese', 'radical addition', 'photoredox'],
             es: ['giese', 'adicion radicalaria', 'fotoredox', 'fotorredox'] },
    smarts: ['[#6;!$(C=O):1][CX3](=[OX1])[OX2H1].[CX3H2:2]=[CX3:3][CX3:4]=[OX1:5]' +
             '>>[#6:1][C:2][C:3][C:4]=[O:5]'],
  },
  {
    id: 'decarboxylative',
    names: { en: ['decarboxylative coupling', 'decarboxylative'],
             es: ['acoplamiento descarboxilativo', 'descarboxilativo'] },
    smarts: [`[#6;!$(C=O);!$(c):1][CX3](=[OX1])[OX2H1].[c:2]-${HALIDE}>>[#6:1]-[c:2]`],
  },
  {
    id: 'michael',
    names: { en: ['michael', 'michael addition', 'conjugate addition', 'organocatalysis'],
             es: ['michael', 'adicion de michael', 'adicion conjugada', 'organocatalisis'] },
    smarts: ['[CX3H2,CX3H1:1]=[CX3:2][CX3:3]=[OX1:4].[N,O,S;H1,H2;!$([N,O,S]=*):5]' +
             '>>[*:5][C:1][C:2][C:3]=[O:4]'],
  },
  {
    id: 'aldol',
    names: { en: ['aldol', 'aldol addition', 'proline'], es: ['aldol', 'adicion aldolica', 'prolina'] },
    smarts: ['[CX3H1:1]=[OX1:2].[CX4;H2,H3:3][CX3:4]=[OX1:5]>>[H][O:2][C:1][C:3][C:4]=[O:5]'],
  },
];


// -------------------------------------------------------------
// FINDING THE REACTION FROM WHAT IS TYPED
// -------------------------------------------------------------

// "Acoplamiento de Suzuki " → "acoplamiento de suzuki" (lower case, no accents)
function normalizeReactionName(text) {
  return (text ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

// The template whose name appears in the text, or null.
// The longest name wins, so "nitro reduction" is not taken as "reduction".
function findReactionTemplate(text) {
  const clean = normalizeReactionName(text);
  if (!clean) return null;
  let best = null;
  let bestLength = 0;
  for (const template of REACTION_TEMPLATES) {
    for (const name of [...template.names.en, ...template.names.es]) {
      if (clean.includes(name) && name.length > bestLength) {
        best = template;
        bestLength = name.length;
      }
    }
  }
  return best;
}

// The name of a template in the current language ("Acoplamiento amida").
// It comes from i18n.js (reaction.<id>); if it is not translated, the first
// name of its list is used.
function reactionTemplateLabel(template) {
  const key = 'reaction.' + template.id;
  const text = t(key);
  return text === key ? template.names.en[0] : text;
}

// Fills the suggestion list of the "Reaction type" field.
function paintReactionSuggestions() {
  const list = document.getElementById('reaction-suggestions');
  if (!list) return;
  list.innerHTML = '';
  for (const template of REACTION_TEMPLATES) {
    list.append(new Option('', reactionTemplateLabel(template)));
  }
}


// -------------------------------------------------------------
// APPLYING THE RULE (RDKit)
// -------------------------------------------------------------

// Tries every order of the reactants: the rule expects them in its own
// order (acid first, then amine), but the table may have them the other
// way round. With 1, 2 or 3 reactants this is 1, 2 or 6 tries: nothing.
function orderings(list) {
  if (list.length <= 1) return [list];
  const result = [];
  for (let i = 0; i < list.length; i++) {
    const rest = list.filter((_, index) => index !== i);
    for (const tail of orderings(rest)) result.push([list[i], ...tail]);
  }
  return result.slice(0, 24); // safety limit
}

// Runs one rule over one order of reactants. Returns the SMILES of the
// products found (usually one), or [].
function runOneRule(RDKit, smarts, smilesList) {
  let rxn = null;
  let molList = null;
  const results = [];
  try {
    rxn = RDKit.get_rxn(smarts);
    if (!rxn) return [];
    molList = new RDKit.MolList();
    for (const smiles of smilesList) {
      const molecule = RDKit.get_mol(smiles);
      if (!molecule || !molecule.is_valid()) return [];
      molList.append(molecule);
    }
    const sets = rxn.run_reactants(molList, 20);
    for (let i = 0; i < sets.size(); i++) {
      const set = sets.get(i);
      for (let j = 0; j < set.size(); j++) {
        // The product is read again as a molecule: that way an impossible
        // structure (wrong valence) is thrown away instead of being shown.
        const smiles = set.at(j).get_smiles();
        const checked = RDKit.get_mol(smiles);
        if (checked && checked.is_valid()) results.push(checked.get_smiles());
      }
    }
  } catch (error) {
    return [];
  } finally {
    rxn?.delete?.();
    molList?.delete?.();
  }
  return results;
}

// MAIN FUNCTION: the products of a reaction.
//   template    : one of REACTION_TEMPLATES
//   smilesList  : SMILES of the reactants of the table
// Returns a list of SMILES (empty if the rule does not fit those reactants).
// The rules are tried in order, and the first one that gives something wins.
async function predictProducts(template, smilesList) {
  const RDKit = await loadRDKit(); // (substructure.js)
  const reactants = smilesList.filter(Boolean);
  if (reactants.length === 0) return [];

  for (const smarts of template.smarts) {
    // How many reactants does the rule need? (one "." between them)
    const needed = smarts.split('>>')[0].split(/\.(?![^[]*\])/).length;
    const groups = reactants.length === needed
      ? orderings(reactants)
      : combinations(reactants, needed).flatMap(orderings);
    for (const group of groups) {
      const products = runOneRule(RDKit, smarts, group);
      if (products.length) {
        // The biggest product is the interesting one (not the by-product)
        const unique = [...new Set(products)];
        unique.sort((a, b) => b.length - a.length);
        return unique;
      }
    }
  }
  return [];
}

// All the groups of "size" elements taken from the list (order does not
// matter here: orderings() takes care of that afterwards).
function combinations(list, size) {
  if (size > list.length) return [];
  if (size === list.length) return [list];
  if (size === 1) return list.map(item => [item]);
  const result = [];
  for (let i = 0; i <= list.length - size; i++) {
    for (const rest of combinations(list.slice(i + 1), size - 1)) {
      result.push([list[i], ...rest]);
    }
  }
  return result;
}


// =============================================================
//  USING IT IN THE EDITOR
//  The "Reaction type" field and the "Suggest product" button, in the
//  "Reaction scheme" section of the editor.
// =============================================================

const reactionStatus = document.getElementById('reaction-status');
const predictButton = document.getElementById('btn-predict-product');

// A short message under the button ('' = nothing)
function setReactionStatus(key, values) {
  reactionStatus.textContent = key ? t(key, values) : '';
}

// The rows of the table that are products
function productRows() {
  return [...componentsBody.rows].filter(row => row.dataset.role === 'product');
}

// Writes a predicted structure in a product row: an empty one if there is
// one, otherwise a new row. Returns the row.
function putProductInTable(smiles) {
  let row = productRows().find(r => !r.querySelector('.c-smiles').value.trim());
  if (!row) row = addComponentRow({ role: 'product', source: 'mass' }); // (components.js)
  row.querySelector('.c-smiles').value = smiles;
  row.classList.add('row-open'); // on the phone: open, so it can be seen
  updateFromSmiles(row);         // formula, MW and scheme (components.js)
  return row;
}

// MAIN BUTTON: looks at the reaction type and the reactants and writes
// the product. "automatic" = called by itself after typing the reaction
// type (then it keeps quiet if there is nothing to do).
async function suggestProduct(automatic = false) {
  // The reaction can be named in its own field or, if it is empty, in the
  // title or the tags ("Suzuki with the new ligand")
  const typed = form.elements.reactionType.value.trim();
  const template = findReactionTemplate(typed)
    ?? (typed ? null : findReactionTemplate(`${form.elements.title.value} ${form.elements.tags.value}`));
  if (!template) {
    if (!automatic) setReactionStatus('reaction.unknown');
    return;
  }
  const reactants = readComponents()
    .filter(c => c.role === 'reactant' && c.smiles)
    .map(c => c.smiles);
  if (!reactants.length) {
    if (!automatic) setReactionStatus('reaction.noReactants');
    return;
  }

  predictButton.disabled = true;
  setReactionStatus('reaction.working', { name: reactionTemplateLabel(template) });
  try {
    const products = await predictProducts(template, reactants);
    if (!products.length) {
      setReactionStatus('reaction.noProduct', { name: reactionTemplateLabel(template) });
      return;
    }
    const row = putProductInTable(products[0]);
    hasUnsavedChanges = true;
    setReactionStatus('reaction.suggested', { name: reactionTemplateLabel(template) });
    nameTheProduct(row, products[0]); // ask PubChem for its name (if it has one)
  } catch (error) {
    setReactionStatus('reaction.engineError');
  } finally {
    predictButton.disabled = false;
  }
}

// Does the predicted structure have a known name? If PubChem knows it, the
// name is written in the row (never on top of a name typed by hand).
async function nameTheProduct(row, smiles) {
  const nameField = row.querySelector('.c-name');
  if (nameField.value.trim()) return;
  try {
    const compound = await pubchemFromSmiles(smiles); // (pubchem.js)
    // The row may have changed while PubChem was answering
    if (!compound?.name || !row.isConnected || nameField.value.trim()) return;
    if (row.querySelector('.c-smiles').value.trim() !== smiles) return;
    nameField.value = compound.name;
    row.dataset.cid = compound.cid;
    paintCompoundInfo(row);  // the link to PubChem (components.js)
    paintRowSummary(row);
    loadSafety(row);         // its hazard pictograms
  } catch (error) {
    // Offline: the structure is there, only without a name
  }
}

predictButton?.addEventListener('click', () => suggestProduct(false));

// Typing the reaction type: if there is no product yet, it is suggested
// without being asked (that is the point: saving the typing).
document.getElementById('reaction-type')?.addEventListener('change', () => {
  const hasProduct = productRows().some(row => row.querySelector('.c-smiles').value.trim());
  if (!hasProduct) suggestProduct(true);
});
