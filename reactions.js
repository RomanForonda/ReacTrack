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
const BORON = '[BX3]([OX2,F])[OX2,F]';      // boronic acid or ester (pinacol…)
const PINACOL = 'B1OC(C)(C)C(C)(C)O1';      // the pinacol boronate that is written
const AZIDE = '[NX2:2]=[N+:3]=[N-:4]';      // an azide, numbered 2-3-4
const FMOC = 'C(=O)OCC1c2ccccc2-c2ccccc21'; // the Fmoc group of peptide chemistry
const CBZ = 'C(=O)OCc1ccccc1';              // the Cbz (Z) group
const DMT = 'C(c1ccccc1)(c1ccc(OC)cc1)c1ccc(OC)cc1'; // the DMT of nucleotides
const TBS = '[Si](C)(C)C(C)(C)C';           // the TBS silyl group
const ISOCYANIDE = '[C-:5]#[N+:6][#6:7]';   // an isocyanide, numbered 5-6-7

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
  {
    id: 'knoevenagel',
    names: { en: ['knoevenagel', 'doebner'], es: ['knoevenagel', 'doebner'] },
    smarts: ['[CX3H1:1]=[OX1].[CX4;H2:2]([$([CX3]=[OX1]),$([CX2]#[NX1]):3])[$([CX3]=[OX1]),$([CX2]#[NX1]):4]' +
             '>>[C:1]=[C:2]([*:3])[*:4]'],
  },

  // ---------- Multicomponent reactions (everything in one pot) ----------
  {
    id: 'ugi',
    names: { en: ['ugi', 'ugi 4cr', 'ugi reaction'], es: ['ugi', 'ugi 4cr', 'reaccion de ugi'] },
    smarts: [`[CX3H1:1]=[OX1].[${AMINE}:2].[CX3:3](=[OX1:4])[OX2H1].${ISOCYANIDE}` +
             `>>[N;H0:2]([C:3]=[O:4])[C:1][C+0:5](=O)[N+0;H1:6][#6:7]`],
  },
  {
    id: 'passerini',
    names: { en: ['passerini', 'passerini 3cr'], es: ['passerini', 'passerini 3cr'] },
    smarts: [`[CX3H1:1]=[OX1:2].[CX3:3](=[OX1:4])[OX2H1:8].${ISOCYANIDE}` +
             `>>[C:1]([O:8][C:3]=[O:4])[C+0:5](=[O:2])[N+0;H1:6][#6:7]`],
  },
  {
    id: 'biginelli',
    names: { en: ['biginelli'], es: ['biginelli'] },
    smarts: ['[CX3H1:1]=[OX1].[CX3:3](=[OX1])[CX4;H2:2][CX3:9](=[OX1:10])[OX2:11][#6:12]' +
             '.[NX3H2:5][CX3:6](=[OX1:7])[NX3H2:8]' +
             '>>[C;H1:1]1[C:2]([C:9](=[O:10])[O:11][#6:12])=[C:3][N;H1:5][C:6](=[O:7])[N;H1:8]1'],
  },
  {
    id: 'mannich',
    names: { en: ['mannich'], es: ['mannich'] },
    smarts: [`[CX3;H1,H2:1]=[OX1].[${AMINE}:2].[CX4;H2,H3:3][CX3:4]=[OX1:5]` +
             `>>[N:2][C:1][C:3][C:4]=[O:5]`],
  },
  {
    id: 'strecker',
    names: { en: ['strecker', 'aminonitrile'], es: ['strecker', 'aminonitrilo'] },
    smarts: [`[CX3H1:1]=[OX1].[${AMINE}:2].[Si:5][CX2:3]#[NX1:4]>>[N:2][C:1][C+0:3]#[N:4]`,
             `[CX3H1:1]=[OX1].[${AMINE}:2].[CX2H1:3]#[NX1:4]>>[N:2][C:1][C+0:3]#[N:4]`],
  },
  {
    id: 'a3coupling',
    names: { en: ['a3 coupling', 'a3', 'propargylamine'],
             es: ['acoplamiento a3', 'a3', 'propargilamina'] },
    smarts: [`[CX3H1:1]=[OX1].[${AMINE}:2].[CX2H1:3]#[CX2:4]>>[N:2][C:1][C:3]#[C:4]`],
  },
  {
    id: 'petasis',
    names: { en: ['petasis', 'boronic mannich'], es: ['petasis', 'mannich borónica', 'mannich boronica'] },
    smarts: [`[CX3H1:1]=[OX1].[${AMINE}:2].[#6:3]${BORON}>>[N:2][C:1][#6:3]`],
  },
  {
    id: 'kabachnik',
    names: { en: ['kabachnik-fields', 'kabachnik', 'aminophosphonate'],
             es: ['kabachnik-fields', 'kabachnik', 'aminofosfonato'] },
    smarts: [`[CX3H1:1]=[OX1].[${AMINE}:2].[PX4;H1:3](=[OX1:4])([OX2:5][#6:6])[OX2:7][#6:8]` +
             `>>[N:2][C:1][P:3](=[O:4])([O:5][#6:6])[O:7][#6:8]`],
  },
  {
    id: 'gbb',
    names: { en: ['groebke', 'groebke-blackburn-bienayme', 'gbb', 'imidazopyridine'],
             es: ['groebke', 'groebke-blackburn-bienayme', 'gbb', 'imidazopiridina'] },
    smarts: [`[n;X2:1]:[c:2]-[NX3H2:3].[CX3H1:4]=[OX1].${ISOCYANIDE}` +
             `>>[n:1]1[c:2][n:3][c:4][c+0:5]1[N+0;H1:6][#6:7]`],
  },
  {
    id: 'povarov',
    names: { en: ['povarov', 'tetrahydroquinoline'], es: ['povarov', 'tetrahidroquinolina'] },
    smarts: ['[cH:1][c:2]-[NX3H2:3].[CX3H1:4]=[OX1].[CX3:5]=[CX3:6]' +
             '>>[c:2]1[c:1][C:6][C:5][C:4][N:3]1'],
  },
  {
    id: 'hantzschThiazole',
    names: { en: ['hantzsch thiazole', 'thiazole synthesis', 'hantzsch'],
             es: ['tiazol de hantzsch', 'sintesis de tiazol', 'hantzsch'] },
    smarts: ['[CX3:1](=[OX1])[CX4;H1,H2:2][Br,Cl,I].[NX3H2:3][CX3:4]=[SX1:5]' +
             '>>[c:4]1[n:3][c:1][c:2][s:5]1'],
  },

  // ---------- Radical chemistry (photoredox, HAT) ----------
  {
    id: 'minisci',
    names: { en: ['minisci', 'heteroarene alkylation'],
             es: ['minisci', 'alquilacion de heteroareno'] },
    smarts: ['[c;H1;$(c[n]):1].[#6;!$(C=O);!$(c):2][CX3](=[OX1])[OX2H1]>>[c:1][#6:2]'],
  },
  {
    id: 'bartonMcCombie',
    names: { en: ['barton-mccombie', 'deoxygenation', 'barton mccombie'],
             es: ['barton-mccombie', 'desoxigenacion', 'barton mccombie'] },
    smarts: ['[CX4;!$(C[O,N,S]-[!#1]):1][OX2H1]>>[C;!H0:1]'],
  },
  {
    id: 'bartonDecarboxylation',
    names: { en: ['barton decarboxylation', 'decarboxylation', 'protodecarboxylation'],
             es: ['descarboxilacion de barton', 'descarboxilacion', 'protodescarboxilacion'] },
    smarts: ['[#6;!$(C=O):1][CX3](=[OX1])[OX2H1]>>[#6;!H0:1]'],
  },
  {
    id: 'atra',
    names: { en: ['atra', 'kharasch', 'radical halogen transfer'],
             es: ['atra', 'kharasch', 'transferencia de halogeno'] },
    smarts: ['[CX3H2:1]=[CX3:2].[CX4:3]-[Br,I:4]>>[C:3][C:1][C:2][*:4]'],
  },
  {
    id: 'benzylicBromination',
    names: { en: ['wohl-ziegler', 'benzylic bromination', 'nbs bromination', 'allylic bromination'],
             es: ['wohl-ziegler', 'bromacion bencilica', 'bromacion con nbs', 'bromacion alilica'] },
    smarts: ['[CX4;H1,H2,H3;$(C[c]),$(C[CX3]=[CX3]):1]>>[C:1]Br'],
  },

  // ---------- Carbohydrates ----------
  {
    id: 'glycosylation',
    names: { en: ['glycosylation', 'koenigs-knorr', 'schmidt', 'glycoside', 'trichloroacetimidate'],
             es: ['glicosilacion', 'glucosilacion', 'koenigs-knorr', 'schmidt', 'glicosido', 'tricloroacetimidato'] },
    smarts: [
      // trichloroacetimidate donor (Schmidt)
      '[C;R;H1:1]([OX2;R:2])[OX2]C(=[NX2])C(Cl)(Cl)Cl.[OX2H1:3][#6:4]>>[C:1]([O:2])[O:3][#6:4]',
      // thioglycoside donor (NIS/TfOH)
      '[C;R;H1:1]([OX2;R:2])[SX2][#6].[OX2H1:3][#6:4]>>[C:1]([O:2])[O:3][#6:4]',
      // glycosyl halide (Koenigs-Knorr)
      '[C;R;H1:1]([OX2;R:2])[Br,Cl,I].[OX2H1:3][#6:4]>>[C:1]([O:2])[O:3][#6:4]',
      // anomeric acetate, with a Lewis acid
      '[C;R;H1:1]([OX2;R:2])[OX2]C(C)=[OX1].[OX2H1:3][#6:4]>>[C:1]([O:2])[O:3][#6:4]',
      // hemiacetal (Fischer glycosidation)
      '[C;R;H1:1]([OX2;R:2])[OX2H1].[OX2H1:3][#6:4]>>[C:1]([O:2])[O:3][#6:4]',
    ],
  },
  {
    id: 'acetylation',
    names: { en: ['acetylation', 'peracetylation', 'ac2o'],
             es: ['acetilacion', 'peracetilacion', 'ac2o'] },
    smarts: ['[OX2H1:1][#6:2]>>[#6:2][O:1]C(C)=O'],
    repeat: true, // every free OH, as acetic anhydride does
  },
  {
    id: 'zemplen',
    names: { en: ['zemplen', 'deacetylation', 'naome'],
             es: ['zemplen', 'desacetilacion', 'naome'] },
    smarts: ['[OX2:1]C(C)=[OX1]>>[O:1][H]'],
    repeat: true,
  },
  {
    id: 'benzylidene',
    names: { en: ['benzylidene', 'benzylidene acetal'],
             es: ['bencilideno', 'acetal de bencilideno'] },
    smarts: ['[OX2H1:1][CX4:2][CX4:3][CX4:4][OX2H1:5].[CX3H1:6](=[OX1])[c:7]' +
             '>>[O:1]1[C:2][C:3][C:4][O:5][C;H1:6]1[c:7]'],
  },
  {
    id: 'acetonide',
    names: { en: ['acetonide', 'isopropylidene', 'acetal protection'],
             es: ['acetonido', 'isopropilideno', 'proteccion acetal'] },
    // The two methyls of the acetone are NOT written in the rule: that way
    // they stay in the product (what a rule writes down, it also takes away)
    smarts: ['[OX2H1:1][CX4:2][CX4:3][OX2H1:4].[CX3;$(C([CH3])[CH3]):5]=[OX1]>>[O:1]1[C:2][C:3][O:4][C:5]1'],
  },
  {
    id: 'benzylProtection',
    names: { en: ['benzylation', 'benzyl protection', 'bnbr'],
             es: ['bencilacion', 'proteccion bencilo', 'bnbr'] },
    smarts: ['[OX2H1:1][#6:2]>>[#6:2][O:1]Cc1ccccc1'],
    repeat: true,
  },
  {
    id: 'debenzylation',
    names: { en: ['debenzylation', 'hydrogenolysis', 'benzyl deprotection'],
             es: ['desbencilacion', 'hidrogenolisis', 'desproteccion bencilo'] },
    smarts: ['[OX2:1][CH2]c1ccccc1>>[O:1][H]', '[NX3:1][CH2]c1ccccc1>>[N:1][H]'],
    repeat: true,
  },
  {
    id: 'silylProtection',
    names: { en: ['silylation', 'tbs protection', 'tbscl', 'silyl protection'],
             es: ['sililacion', 'proteccion tbs', 'tbscl', 'proteccion silil'] },
    smarts: [`[OX2H1:1][#6:2]>>[#6:2][O:1]${TBS}`],
  },
  {
    id: 'silylDeprotection',
    names: { en: ['desilylation', 'tbaf', 'silyl deprotection'],
             es: ['desililacion', 'tbaf', 'desproteccion silil'] },
    smarts: ['[OX2:1][Si]>>[O:1][H]'],
    repeat: true,
  },

  // ---------- Ethers, epoxides and leaving groups ----------
  {
    id: 'williamson',
    names: { en: ['williamson', 'ether synthesis', 'o-alkylation', 'etherification'],
             es: ['williamson', 'sintesis de eter', 'o-alquilacion', 'eterificacion'] },
    smarts: [`[OX2H1:1][#6:2].[CX4;!$(C=O):3]-${HALIDE}>>[#6:2][O:1][C:3]`],
  },
  {
    id: 'epoxidation',
    names: { en: ['epoxidation', 'mcpba', 'prilezhaev'], es: ['epoxidacion', 'mcpba', 'prilezhaev'] },
    smarts: ['[CX3:1]=[CX3:2]>>[C:1]1[O][C:2]1'],
  },
  {
    id: 'epoxideOpening',
    names: { en: ['epoxide opening', 'epoxide ring opening'],
             es: ['apertura de epoxido', 'apertura del epoxido'] },
    // The nucleophile goes to the LESS hindered carbon (CH2) and the OH
    // stays on the other one; a symmetrical epoxide is the second rule
    smarts: ['[CX4;H2:1]1[OX2:2][CX4:3]1.[N,O,S;H1,H2;!$([N,O,S]=*);!$(N-[#6]=[O,S,N]):4]' +
             '>>[C:3]([O:2][H])[C:1][*:4]',
             '[CX4:1]1[OX2:2][CX4:3]1.[N,O,S;H1,H2;!$([N,O,S]=*);!$(N-[#6]=[O,S,N]):4]' +
             '>>[C:3]([O:2][H])[C:1][*:4]'],
  },
  {
    id: 'appel',
    names: { en: ['appel', 'alcohol to bromide', 'cbr4'], es: ['appel', 'alcohol a bromuro', 'cbr4'] },
    smarts: ['[CX4:1][OX2H1]>>[C:1]Br'],
  },
  {
    id: 'tosylation',
    names: { en: ['tosylation', 'tscl', 'mesylation', 'mscl'],
             es: ['tosilacion', 'tscl', 'mesilacion', 'mscl'] },
    smarts: ['[OX2H1:1][CX4:2]>>[C:2][O:1]S(=O)(=O)c1ccc(C)cc1'],
  },

  // ---------- Thiols, thioethers and sulfur ----------
  {
    id: 'thioether',
    names: { en: ['thioether', 's-alkylation', 'thioether synthesis'],
             es: ['tioeter', 's-alquilacion', 'sintesis de tioeter'] },
    smarts: [`[SX2H1:1][#6:2].[CX4;!$(C=O):3]-${HALIDE}>>[#6:2][S:1][C:3]`,
             `[SX2H1:1][#6:2].[c:3]-${HALIDE}>>[#6:2][S:1][c:3]`],
  },
  {
    id: 'thiolFromHalide',
    names: { en: ['thiol synthesis', 'thiourea', 'halide to thiol'],
             es: ['sintesis de tiol', 'tiourea', 'haluro a tiol'] },
    smarts: [`[CX4;!$(C=O):1]-${HALIDE}>>[C:1][SX2H1]`],
  },
  {
    id: 'thiolEne',
    names: { en: ['thiol-ene', 'thiol ene', 'hydrothiolation'],
             es: ['tiol-eno', 'tiol eno', 'hidrotiolacion'] },
    smarts: ['[SX2H1:1][#6:2].[CX3H2:3]=[CX3;!$(C=CC=O):4]>>[#6:2][S:1][C:3][C:4]'],
  },
  {
    id: 'thiolMichael',
    names: { en: ['thiol-michael', 'thia-michael', 'thiol michael'],
             es: ['tiol-michael', 'tia-michael', 'tiol michael'] },
    smarts: ['[SX2H1:1][#6:2].[CX3;H1,H2:3]=[CX3:4][CX3:5]=[OX1:6]>>[#6:2][S:1][C:3][C:4][C:5]=[O:6]'],
  },
  {
    id: 'maleimide',
    names: { en: ['maleimide', 'thiol-maleimide', 'cysteine bioconjugation'],
             es: ['maleimida', 'tiol-maleimida', 'bioconjugacion de cisteina'] },
    smarts: ['[SX2H1:1][#6:2].[CX3H1:3]1=[CX3H1:4][CX3:5](=[OX1:6])[NX3:7][CX3:8]1=[OX1:9]' +
             '>>[#6:2][S:1][C;H1:3]1[C;H2:4][C:5](=[O:6])[N:7][C:8]1=[O:9]'],
  },
  {
    id: 'disulfide',
    names: { en: ['disulfide', 'disulfide bond', 'oxidation to disulfide'],
             es: ['disulfuro', 'puente disulfuro', 'oxidacion a disulfuro'] },
    smarts: ['[SX2H1:1][#6:2].[SX2H1:3][#6:4]>>[#6:2][S:1][S:3][#6:4]'],
  },
  {
    id: 'thioacetateHydrolysis',
    names: { en: ['thioacetate hydrolysis', 'thioester to thiol'],
             es: ['hidrolisis de tioacetato', 'tioester a tiol'] },
    smarts: ['[SX2:1]C(C)=[OX1]>>[S:1][H]'],
  },
  {
    id: 'sulfideOxidation',
    names: { en: ['sulfoxide', 'sulfide oxidation', 'sulfone'],
             es: ['sulfoxido', 'oxidacion de sulfuro', 'sulfona'] },
    smarts: ['[#6:1][SX2:2][#6:3]>>[#6:1][S:2](=O)[#6:3]'],
  },

  // ---------- Organoboron chemistry ----------
  {
    id: 'miyauraBorylation',
    names: { en: ['miyaura', 'borylation', 'miyaura borylation', 'b2pin2'],
             es: ['miyaura', 'borilacion', 'borilacion de miyaura', 'b2pin2'] },
    smarts: [`[c:1]-${HALIDE}>>[c:1]${PINACOL}`],
  },
  {
    id: 'chBorylation',
    names: { en: ['c-h borylation', 'iridium borylation', 'ch borylation'],
             es: ['borilacion c-h', 'borilacion con iridio', 'borilacion ch'] },
    smarts: [`[cH:1]>>[c:1]${PINACOL}`],
  },
  {
    id: 'hydroboration',
    names: { en: ['hydroboration', '9-bbn', 'pinbh'], es: ['hidroboracion', '9-bbn', 'pinbh'] },
    smarts: [`[CX3H2:1]=[CX3:2]>>[C:2][C:1]${PINACOL}`],
  },
  {
    id: 'chanLam',
    names: { en: ['chan-lam', 'chan lam', 'copper amination'],
             es: ['chan-lam', 'chan lam', 'aminacion con cobre'] },
    smarts: [`[#6:1]${BORON}.[${AMINE}:2]>>[#6:1][N:2]`,
             `[#6:1]${BORON}.[OX2H1:2][c:3]>>[#6:1][O:2][c:3]`],
  },
  {
    id: 'matteson',
    names: { en: ['matteson', 'homologation'], es: ['matteson', 'homologacion'] },
    smarts: ['[#6:1][BX3:2]([OX2:3])[OX2:4]>>[#6:1][CH2][B:2]([O:3])[O:4]'],
  },
  {
    id: 'boronOxidation',
    names: { en: ['boronic acid oxidation', 'boron to phenol', 'oxidative deboronation'],
             es: ['oxidacion de acido boronico', 'boro a fenol', 'desboronacion oxidativa'] },
    smarts: [`[c:1]${BORON}>>[c:1][OX2H1]`,
             `[CX4:1]${BORON}>>[C:1][OX2H1]`],
  },
  {
    id: 'trifluoroborate',
    names: { en: ['trifluoroborate', 'khf2', 'bf3k'], es: ['trifluoroborato', 'khf2', 'bf3k'] },
    smarts: [`[#6:1]${BORON}>>[#6:1][B-](F)(F)F`],
  },
  {
    id: 'pinacolEster',
    names: { en: ['pinacol ester', 'boronic ester', 'pinacol'],
             es: ['ester de pinacol', 'ester boronico', 'pinacol'] },
    smarts: [`[#6:1][BX3]([OX2H1])[OX2H1]>>[#6:1]${PINACOL}`],
  },

  // ---------- Peptides ----------
  {
    id: 'fmocProtection',
    names: { en: ['fmoc protection', 'fmoc-osu', 'fmoc'], es: ['proteccion fmoc', 'fmoc-osu', 'fmoc'] },
    smarts: [`[${AMINE}:1]>>[N:1]${FMOC}`],
  },
  {
    id: 'fmocDeprotection',
    names: { en: ['fmoc deprotection', 'piperidine'], es: ['desproteccion fmoc', 'piperidina'] },
    smarts: [`[NX3:1]${FMOC}>>[N:1][H]`],
  },
  {
    id: 'cbzProtection',
    names: { en: ['cbz protection', 'cbz-cl', 'carbamate protection'],
             es: ['proteccion cbz', 'cbz-cl', 'proteccion carbamato'] },
    smarts: [`[${AMINE}:1]>>[N:1]${CBZ}`],
  },
  {
    id: 'cbzDeprotection',
    names: { en: ['cbz deprotection'], es: ['desproteccion cbz'] },
    smarts: [`[NX3:1]${CBZ}>>[N:1][H]`],
  },
  {
    id: 'nativeLigation',
    names: { en: ['native chemical ligation', 'ncl', 'chemical ligation'],
             es: ['ligacion quimica nativa', 'ncl', 'ligacion quimica'] },
    // The cysteine is asked for with "$(…)" so that its CH2-SH is not part
    // of the rule and stays in the product
    smarts: ['[CX3:1](=[OX1:2])[SX2][#6].[NX3H2:3][CX4;$(C[CH2][SX2H1]):4]>>[C:1](=[O:2])[N;H1:3][C:4]'],
  },

  // ---------- Nucleosides and nucleotides ----------
  {
    id: 'vorbruggen',
    names: { en: ['vorbruggen', 'n-glycosylation', 'nucleoside synthesis'],
             es: ['vorbruggen', 'n-glicosilacion', 'sintesis de nucleosido'] },
    smarts: ['[C;R;H1:1]([OX2;R:2])[OX2]C(C)=[OX1].[nX3;H1:3]>>[C:1]([O:2])[n:3]',
             '[C;R;H1:1]([OX2;R:2])[OX2]C(C)=[OX1].[NX3;H1;$(N-C=O):3]>>[C:1]([O:2])[N:3]'],
  },
  {
    id: 'dmtProtection',
    names: { en: ['dmt protection', 'dmtcl', 'tritylation'],
             es: ['proteccion dmt', 'dmtcl', 'tritilacion'] },
    smarts: [`[OX2H1:1][CX4;H2:2]>>[C:2][O:1]${DMT}`],
  },
  {
    id: 'dmtDeprotection',
    names: { en: ['dmt deprotection', 'detritylation', 'dca'],
             es: ['desproteccion dmt', 'destritilacion', 'dca'] },
    smarts: [`[OX2:1]${DMT}>>[O:1][H]`],
  },
  {
    id: 'amiditeCoupling',
    names: { en: ['phosphoramidite coupling', 'amidite coupling', 'phosphoramidite'],
             es: ['acoplamiento de fosforamidito', 'acoplamiento amidito', 'fosforamidito'] },
    smarts: ['[OX2:1][PX3:2]([OX2:3][#6:4])[NX3:5].[OX2H1:6][#6:7]>>[O:1][P:2]([O:3][#6:4])[O:6][#6:7]'],
  },
  {
    id: 'phosphiteOxidation',
    names: { en: ['phosphite oxidation', 'i2 oxidation', 'phosphate formation'],
             es: ['oxidacion de fosfito', 'oxidacion con i2', 'formacion de fosfato'] },
    smarts: ['[OX2:1][PX3:2]([OX2:3])[OX2:4]>>[O:1][P:2](=O)([O:3])[O:4]'],
  },
  {
    id: 'cyanoethylRemoval',
    names: { en: ['cyanoethyl deprotection', 'ammonia deprotection'],
             es: ['desproteccion cianoetilo', 'desproteccion con amoniaco'] },
    smarts: ['[P:1][OX2:2][CH2][CH2]C#N>>[P:1][O:2][H]'],
    repeat: true,
  },
  {
    id: 'phosphorylation',
    names: { en: ['phosphorylation', 'pocl3'], es: ['fosforilacion', 'pocl3'] },
    smarts: ['[OX2H1:1][CX4;H2:2]>>[C:2][O:1]P(=O)(O)O'],
  },

  // ---------- Organophosphorus ----------
  {
    id: 'arbuzov',
    names: { en: ['arbuzov', 'michaelis-arbuzov'], es: ['arbuzov', 'michaelis-arbuzov'] },
    smarts: [`[CX4:1]-${HALIDE}.[PX3:2]([OX2:3][#6:4])([OX2:5][#6:6])[OX2:7][#6:8]` +
             `>>[C:1][P:2](=[O:7])([O:3][#6:4])[O:5][#6:6]`],
  },
  {
    id: 'michaelisBecker',
    names: { en: ['michaelis-becker', 'phosphonate synthesis'],
             es: ['michaelis-becker', 'sintesis de fosfonato'] },
    smarts: [`[PX4;H1:1](=[OX1:2])([OX2:3][#6:4])[OX2:5][#6:6].[CX4:7]-${HALIDE}` +
             `>>[C:7][P:1](=[O:2])([O:3][#6:4])[O:5][#6:6]`],
  },
  {
    id: 'pudovik',
    names: { en: ['pudovik', 'hydroxyphosphonate', 'abramov'],
             es: ['pudovik', 'hidroxifosfonato', 'abramov'] },
    smarts: ['[PX4;H1:1](=[OX1:2])([OX2:3][#6:4])[OX2:5][#6:6].[CX3H1:7]=[OX1:8]' +
             '>>[C:7]([O:8][H])[P:1](=[O:2])([O:3][#6:4])[O:5][#6:6]'],
  },
  {
    id: 'phosphoniumSalt',
    names: { en: ['phosphonium salt', 'wittig salt', 'ylide precursor'],
             es: ['sal de fosfonio', 'sal de wittig', 'precursor de iluro'] },
    smarts: [`[CX4:1]-${HALIDE}.[PX3:2]([c:3])([c:4])[c:5]>>[C:1][P+:2]([c:3])([c:4])[c:5]`],
  },
  {
    id: 'phosphineOxideReduction',
    names: { en: ['phosphine oxide reduction', 'phosphine reduction'],
             es: ['reduccion de oxido de fosfina', 'reduccion de fosfina'] },
    smarts: ['[PX4:1](=[OX1])([#6:2])([#6:3])[#6:4]>>[P:1]([#6:2])([#6:3])[#6:4]'],
  },

  // ---------- SuFEx and sulfonamides ----------
  {
    id: 'sufex',
    names: { en: ['sufex', 'sulfur fluoride exchange'],
             es: ['sufex', 'intercambio de fluoruro de azufre'] },
    smarts: [
      '[SX4:1](=[OX1:2])(=[OX1:3])[F].[OX2H1:4][c:5]>>[S:1](=[O:2])(=[O:3])[O:4][c:5]',
      `[SX4:1](=[OX1:2])(=[OX1:3])[F].[${AMINE}:4]>>[S:1](=[O:2])(=[O:3])[N:4]`,
      '[SX4:1](=[OX1:2])(=[OX1:3])[F].[Si:6][OX2:4][#6:5]>>[S:1](=[O:2])(=[O:3])[O:4][#6:5]',
    ],
  },
  {
    id: 'fluorosulfate',
    names: { en: ['fluorosulfate', 'so2f2', 'sulfuryl fluoride'],
             es: ['fluorosulfato', 'so2f2', 'fluoruro de sulfurilo'] },
    smarts: ['[OX2H1:1][c:2]>>[c:2][O:1]S(=O)(=O)F'],
  },
  {
    id: 'sulfonamide',
    names: { en: ['sulfonamide', 'sulfonylation', 'sulfonyl chloride'],
             es: ['sulfonamida', 'sulfonilacion', 'cloruro de sulfonilo'] },
    smarts: [`[SX4:1](=[OX1:2])(=[OX1:3])[Cl].[${AMINE}:4]>>[S:1](=[O:2])(=[O:3])[N:4]`],
  },
  {
    id: 'sulfonylFluoride',
    names: { en: ['sulfonyl fluoride', 'chloride to fluoride'],
             es: ['fluoruro de sulfonilo', 'cloruro a fluoruro'] },
    smarts: ['[SX4:1](=[OX1:2])(=[OX1:3])[Cl]>>[S:1](=[O:2])(=[O:3])F'],
  },

  // ---------- Orthogonal and bioorthogonal ligations ----------
  {
    id: 'spaac',
    names: { en: ['spaac', 'strain-promoted', 'dbco', 'copper-free click'],
             es: ['spaac', 'promovida por tension', 'dbco', 'click sin cobre'] },
    smarts: [`[#6:1]${AZIDE}.[C;R:5]#[C;R:6]>>[#6:1][n:2]1[n+0:3][n+0:4][c:5][c:6]1`],
  },
  {
    id: 'iedda',
    names: { en: ['iedda', 'tetrazine', 'tetrazine ligation', 'tco'],
             es: ['iedda', 'tetrazina', 'ligacion con tetrazina', 'tco'] },
    smarts: ['[c:1]1[n:2][n:3][c:4][n:5][n:6]1.[CX3;!$(C=O):7]=[CX3;!$(C=O):8]' +
             '>>[C:1]1=[N:2][N:3]=[C:4][C:8][C:7]1'],
  },
  {
    id: 'staudingerLigation',
    names: { en: ['staudinger ligation'], es: ['ligacion de staudinger'] },
    // Azide + thioester (the phosphine does the work and leaves): amide
    smarts: ['[#6:1][NX2]=[N+]=[N-].[CX3:2](=[OX1:3])[SX2][#6]>>[#6:1][N;H1][C:2]=[O:3]'],
  },
  {
    id: 'oximeLigation',
    names: { en: ['oxime ligation', 'oxime', 'aminooxy'],
             es: ['ligacion de oxima', 'oxima', 'aminooxi'] },
    smarts: ['[CX3;H1,$([CX3]([#6])[#6]):1]=[OX1].[NX3H2:2][OX2:3][#6:4]>>[C:1]=[N:2][O:3][#6:4]',
             '[CX3;H1,$([CX3]([#6])[#6]):1]=[OX1].[NX3H2:2][OX2H1:3]>>[C:1]=[N:2][O:3][H]'],
  },
  {
    id: 'hydrazoneLigation',
    names: { en: ['hydrazone', 'hydrazone ligation', 'hydrazide'],
             es: ['hidrazona', 'ligacion de hidrazona', 'hidrazida'] },
    smarts: ['[CX3;H1,$([CX3]([#6])[#6]):1]=[OX1].[NX3H2:2][NX3;H1,H2:3]>>[C:1]=[N:2][N:3]'],
  },

  // ---------- Skeletal editing (changing one atom of the skeleton) ----------
  {
    id: 'nitrogenDeletion',
    names: { en: ['nitrogen deletion', 'anomeric amide', 'levin deletion', 'n deletion'],
             es: ['delecion de nitrogeno', 'amida anomerica', 'delecion de levin', 'borrado de nitrogeno'] },
    smarts: ['[#6;!$(C=O):1][NX3;H1;!$(N[#6]=[O,S,N]):2][#6;!$(C=O):3]>>[#6:1][#6:3]'],
  },
  {
    id: 'nitrogenInsertion',
    names: { en: ['nitrogen insertion', 'n insertion', 'ketone to amide'],
             es: ['insercion de nitrogeno', 'insercion de n', 'cetona a amida'] },
    smarts: ['[#6:1][CX3:2](=[OX1:3])[#6:4]>>[#6:1][C:2](=[O:3])[N;H1][#6:4]'],
  },
  {
    id: 'carbonInsertion',
    names: { en: ['carbon insertion', 'ring expansion', 'pyrrole to pyridine'],
             es: ['insercion de carbono', 'expansion de anillo', 'pirrol a piridina'] },
    // The new ring is written without aromatic letters (RDKit works out
    // afterwards that the pyridine is aromatic)
    // The nitrogen loses its H (in the pyridine it has none): "H0"
    smarts: ['[nX3;H1:1]1[c:2][c:3][c:4][c:5]1>>[n;H0:1]1[c:2][c:3][c:4][c:5][cH1]1'],
  },
  {
    id: 'carbonDeletion',
    names: { en: ['carbon deletion', 'ring contraction', 'pyridine to pyrrole'],
             es: ['delecion de carbono', 'contraccion de anillo', 'piridina a pirrol'] },
    smarts: ['[n:1]1[cH:6][c:2][c:3][c:4][c:5]1>>[nH:1]1[c:2][c:3][c:4][c:5]1'],
  },
  {
    id: 'oxygenToNitrogen',
    names: { en: ['o to n swap', 'furan to pyrrole', 'atom swap'],
             es: ['cambio o por n', 'furano a pirrol', 'intercambio de atomo'] },
    smarts: [`[o:1]1[c:2][c:3][c:4][c:5]1.[${AMINE}:6]>>[n:6]1[c:2][c:3][c:4][c:5]1`],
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
        // "repeat": the rule is applied again to its own product until
        // nothing changes. That is how a reagent that touches EVERY group
        // works (acetylating all the OH of a sugar, taking off all the
        // acetyls, all the silyls…).
        if (template.repeat && group.length === 1) {
          return [applyUntilDone(RDKit, smarts, unique[0])];
        }
        return unique;
      }
    }
  }
  return [];
}

// Applies one rule to its own product again and again (at most 20 times),
// for the reagents that touch every group of the molecule. It stops as
// soon as the rule no longer changes anything.
function applyUntilDone(RDKit, smarts, smiles) {
  let current = smiles;
  for (let round = 0; round < 20; round++) {
    const next = runOneRule(RDKit, smarts, [current])[0];
    if (!next || next === current) break;
    current = next;
  }
  return current;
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
