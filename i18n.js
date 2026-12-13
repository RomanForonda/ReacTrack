// =============================================================
//  ReacTrack · i18n.js
//  TRANSLATIONS: every visible text of the app, in English and Spanish.
//  ("i18n" is the usual short name for "internationalization":
//   i + 18 letters + n.)
//
//  How it works:
//   - TEXTS.en and TEXTS.es have the same keys with different texts.
//   - In index.html: <span data-i18n="menu.search"> gets the text of "menu.search".
//   - In JavaScript: t('menu.search') returns that text.
//   - {name} inside a text is replaced by a value: t('history.reopened', { status: 'Done' }).
//   - If a key also exists with "_one" at the end, it is used when count is 1:
//     t('card.photos', { count: 1 }) → "1 photo"; with count 3 → "3 photos".
//
//  To add a language: copy the whole "es: { ... }" block, change "es" to the
//  new code (e.g. "fr"), translate the texts and add an <option> to the
//  #language-select in index.html.
//  To fix a text: just change it here.
// =============================================================

const LANGUAGE_KEY = 'reactrack-language';

// Locale used for dates in each language (day/month order, etc.)
const LOCALES = { en: 'en-GB', es: 'es-ES' };

const TEXTS = {
  // -----------------------------------------------------------
  en: {
    'menu.notebook': 'Current notebook',
    'menu.notebooks': 'All notebooks',
    'menu.search': 'Search',

    'notebook.newReaction': 'New reaction',
    'notebook.newReactionPlus': '+ New reaction',
    'menu.open': 'Menu',
    'menu.close': 'Close menu',
    'sidebar.notebooks': 'Notebooks',
    'sidebar.recent': 'Recent',
    'sidebar.noRecent': 'No reactions yet',
    'sidebar.noAccount': 'Not signed in',
    'notebook.empty': 'This notebook has no reactions yet. Tap “+ New reaction” to create the first one.',
    'notebook.defaultName': 'My notebook',
    'notebook.eyebrow': 'Current notebook',

    'notebooks.title': 'All notebooks',
    'notebooks.new': '+ New notebook',
    'notebooks.current': 'Current',
    'notebooks.reactions_one': '{count} reaction',
    'notebooks.reactions': '{count} reactions',
    'notebooks.codes': 'codes {prefix}-…',
    'notebooks.last': 'last: {date}',
    'notebooks.edit': 'Edit',

    'notebookDialog.newTitle': 'New notebook',
    'notebookDialog.editTitle': 'Edit notebook',
    'notebookDialog.name': 'Project name',
    'notebookDialog.namePlaceholder': 'e.g. Ligand synthesis',
    'notebookDialog.prefix': 'Code prefix',
    'notebookDialog.prefixPlaceholder': 'e.g. LIG → LIG-001',
    'notebookDialog.description': 'Description (optional)',
    'notebookDialog.cancel': 'Cancel',
    'notebookDialog.delete': 'Delete',
    'notebookDialog.confirmDelete': 'Delete the notebook “{name}”?',

    'backup.title': 'Backup',
    'backup.export': 'Export full backup',
    'backup.import': 'Import backup',
    'backup.description': 'A single .json file with all notebooks, reactions, papers and photos. ' +
      'Keep it in the cloud (Drive, OneDrive…) or use it to move your data to another device.',
    'backup.preparing': 'Preparing backup…',
    'backup.exportError': 'The backup could not be prepared: {error}',
    'backup.imported': 'Imported {reactions} reactions and {files} files.',
    'backup.importError': 'Could not import. Is it a backup exported from ReacTrack?\n{error}',

    'search.title': 'Search reactions',
    'search.placeholder': 'Reagent, product, solvent, code, title…',
    'search.allStatuses': 'All statuses',
    'search.allNotebooks': 'All notebooks',
    'search.count_one': '{count} reaction',
    'search.count': '{count} reactions',
    'search.tooMany': ' (showing the {max} most recent: refine your search)',

    'status.planned': 'Planned',
    'status.running': 'Running',
    'status.done': 'Done',
    'status.failed': 'Failed',

    'card.untitled': '(untitled)',
    'card.yield': 'Yield {value}',
    'card.papers_one': '{count} paper',
    'card.papers': '{count} papers',
    'card.photos_one': '{count} photo',
    'card.photos': '{count} photos',
    'card.spectra_one': '{count} spectrum',
    'card.spectra': '{count} spectra',
    'card.closed': 'Closed',

    'editor.back': '← Back',
    'editor.save': 'Save',
    'editor.duplicate': 'Duplicate',
    'editor.delete': 'Delete experiment',
    'editor.confirmLeave': 'You have unsaved changes. Leave anyway?',
    'editor.confirmDelete': 'Delete experiment {code}? This cannot be undone.',
    'editor.confirmDone': 'When saved as “Done”, the reaction will be CLOSED (read only).\n' +
      'You can unlock it later, but it will be recorded. Continue?',
    'editor.saveError': 'The files could not be saved (is the device out of space?).\n{error}',

    'tabs.experiment': 'Experiment',
    'tabs.papers': 'Papers',
    'tabs.photos': 'Photos',
    'tabs.characterization': 'Characterization',

    'closed.unlock': 'Unlock to edit',
    'closed.readOnly': 'Reaction closed on {date}: read only.',
    'closed.unlocked': 'Reaction unlocked. Saving it as “Done” will close it again.',
    'closed.confirmUnlock': 'This reaction is closed. Unlock it to edit it?\nThis will be recorded in its history.',
    'history.closed': 'Closed',
    'history.unlocked': 'Unlocked for editing',
    'history.reopened': 'Reopened (status: {status})',

    'duplicate.confirmUnsaved': 'This reaction has unsaved changes, which will be lost. Duplicate it anyway?',
    'duplicate.askScale': 'Scale of the copy (mmol of limiting reagent).\nKeep {scale} to repeat the reaction as it is:',
    'duplicate.invalidScale': 'Invalid scale.',
    'duplicate.note': 'Duplicated from {code}.',
    'duplicate.noteScaled': 'Duplicated from {code} at scale ×{factor}.',

    'general.title': 'General data',
    'general.code': 'Code',
    'general.date': 'Date',
    'general.reactionTitle': 'Title',
    'general.titlePlaceholder': 'e.g. Fischer esterification',
    'general.status': 'Status',
    'general.notebook': 'Notebook',

    'scheme.title': 'Reaction scheme',
    'scheme.empty': 'Add reactants and products with SMILES to see the scheme here.',

    'components.title': 'Reagents and solvents',
    'components.scale': 'Scale (mmol of limiting reagent)',
    'components.compound': 'Compound',
    'components.limiting': 'limiting',
    'components.mw': 'MW<br><small>g/mol</small>',
    'components.mass': 'Mass<br><small>mg</small>',
    'components.equiv': 'Eq.',
    'components.volume': 'Vol.<br><small>mL</small>',
    'components.density': 'Density<br><small>g/mL</small>',
    'components.role': 'Role',
    'components.add': '+ Add compound',
    'components.namePlaceholder': 'Name (English or abbreviation)',
    'components.removeRow': 'Remove row',
    'components.yield': 'Yield {value} %',
    'components.searching': 'Searching PubChem…',
    'components.notFound': 'Not in PubChem: paste the SMILES or type the MW.',
    'components.offline': 'No connection to PubChem: type the MW by hand.',
    'components.invalidSmiles': 'Invalid SMILES: please check it.',
    'components.fromSmiles': '{formula} (calculated from SMILES)',
    'components.hazards': 'Reaction hazards: ',
    'components.helpTitle': 'How does the table work?',
    'components.help':
      '<li>Type the name (in English, an abbreviation such as “THF”, or a common solvent ' +
      'in Spanish): the app looks up the MW, SMILES and hazards in PubChem. ' +
      'If it is not found, paste the SMILES yourself and the formula and MW are calculated.</li>' +
      '<li>Type <strong>one</strong> of these values: mass, mmol, eq or mL. ' +
      'The app calculates the others from the last one you typed.</li>' +
      '<li>Mark the <strong>limiting</strong> reagent (round button under its eq): it is always ' +
      '1 eq. Type its mass, mmol or mL and that is the scale of the reaction; the other ' +
      'reagents are calculated from their eq.</li>' +
      '<li>mL need the density (common solvents already have it).</li>' +
      '<li>Reagents in solution (e.g. n-BuLi 2.5 M in hexane): type the concentration (M) ' +
      'and the mL are calculated from the mmol, and the other way round.</li>' +
      '<li>Solvents: type the mL, or the <strong>final concentration</strong> of the reaction ' +
      '(e.g. 0.5 M) and the mL are calculated, discounting what the solutions already add.</li>' +
      '<li>No SMILES? Tap ✎ to draw the structure with your finger.</li>' +
      '<li>Products: type the mass obtained to see the yield. If the product is not pure ' +
      '(e.g. 95 % by NMR) type the purity; if 1 mol of limiting reagent gives 2 mol of ' +
      'product (or ½), change “mol / mol lim.”.</li>' +
      '<li>The role decides the scheme: reactants on the left, catalysts above the ' +
      'arrow, solvents below and products on the right.</li>',

    'role.reactant': 'Reactant',
    'role.catalyst': 'Catalyst',
    'role.solvent': 'Solvent',
    'role.product': 'Product',

    'conditions.title': 'Conditions',
    'conditions.temperature': 'Temperature',
    'conditions.temperaturePlaceholder': 'e.g. 0 °C → r.t.',
    'conditions.time': 'Reaction time',
    'conditions.atmosphere': 'Atmosphere',
    'conditions.concentration': 'Concentration (of limiting reagent):',
    'atmosphere.air': 'Air',
    'unit.h': 'h',
    'unit.min': 'min',
    'unit.days': 'days',
    'temperature.rt': 'r.t.',
    'temperature.zeroToRt': '0 °C → r.t.',
    'temperature.reflux': 'Reflux',

    'procedure.title': 'Procedure',
    'procedure.placeholder': 'Step by step: addition, temperature, time, work-up…',

    'purification.title': 'Purification',
    'purification.method': 'Method',
    'purification.none': 'None (crude product)',
    'purification.recrystallization': 'Recrystallization',
    'purification.column': 'Column chromatography',
    'purification.preparative': 'Preparative chromatography (TLC/HPLC)',
    'purification.distillation': 'Distillation',
    'purification.extraction': 'Extraction',
    'purification.filtration': 'Filtration / washing',
    'purification.precipitation': 'Precipitation',
    'purification.sublimation': 'Sublimation',
    'purification.other': 'Other',
    'purification.placeholder': 'Recrystallization solvent, eluent and Rf, fractions, boiling point…',

    'notes.title': 'Notes',
    'notes.placeholder': 'TLC, colour changes, incidents, characterization…',

    'papers.title': 'Papers and documents (PDF)',
    'papers.empty': 'No papers in this experiment yet.',
    'papers.add': '+ Add PDF',
    'photos.title': 'Photos (TLC, setup, product…)',
    'photos.empty': 'No photos in this experiment yet.',
    'photos.add': '+ Add photos',

    'characterization.filesTitle': 'Spectra and analysis files',
    'characterization.empty': 'No spectra in this experiment yet.',
    'characterization.addFiles': '+ Add files',
    'characterization.addFolder': '+ Add folder',
    'characterization.notePlaceholder': 'Note (e.g. CDCl₃, 400 MHz, crude)',
    'characterization.folderError': 'The folder could not be added: {error}',
    'characterization.dataTitle': 'Characterization data',
    'characterization.dataPlaceholder': 'e.g. ¹H NMR (400 MHz, CDCl₃) δ 7.82 (d, J = 8.0 Hz, 2H)…\n' +
      '¹³C NMR (101 MHz, CDCl₃) δ …\nHRMS (ESI) m/z [M+H]⁺ calcd for …, found …\nmp, Rf, IR…',
    'characterization.helpTitle': 'Which files can I add?',
    'characterization.help':
      '<li><strong>Any file</strong>: MestReNova (.mnova), JCAMP (.jdx), ChemDraw (.cdx), ' +
      'PDF or images of spectra, LC-MS or HPLC exports…</li>' +
      '<li><strong>Raw NMR data</strong> (TopSpin, VnmrJ) is a folder: use “+ Add folder” ' +
      '(on a computer). It is stored as a .zip and the nucleus is detected automatically. ' +
      'MestReNova can usually open the .zip directly; for TopSpin, unzip it first.</li>' +
      '<li>The technique is guessed from the file name (e.g. “H1_crude.mnova”); you can change it.</li>' +
      '<li>Tapping a file downloads it with its original name, to open it with its program.</li>',
    'technique.nmr1h': '¹H NMR',
    'technique.nmr13c': '¹³C NMR',
    'technique.nmr19f': '¹⁹F NMR',
    'technique.nmr31p': '³¹P NMR',
    'technique.nmr2d': '2D NMR',
    'technique.nmrOther': 'NMR (other)',
    'technique.ir': 'IR',
    'technique.ms': 'MS (HRMS, LC-MS, GC-MS)',
    'technique.chromatography': 'HPLC / GC',
    'technique.uvvis': 'UV-Vis',
    'technique.xray': 'X-ray',
    'technique.structure': 'Structure (ChemDraw, mol)',
    'technique.other': 'Other',
    'attachments.remove': 'Remove',
    'attachments.confirmRemove': 'Remove “{name}” from this experiment?',
    'attachments.notOnDevice': ' (not on this device)',
    'attachments.missing': 'Not on this device',

    'ghs.GHS01': 'Explosive',
    'ghs.GHS02': 'Flammable',
    'ghs.GHS03': 'Oxidizing',
    'ghs.GHS04': 'Gas under pressure',
    'ghs.GHS05': 'Corrosive',
    'ghs.GHS06': 'Acute toxicity',
    'ghs.GHS07': 'Harmful / irritant',
    'ghs.GHS08': 'Health hazard',
    'ghs.GHS09': 'Environmental hazard',
    'signal.Danger': 'Danger',
    'signal.Warning': 'Warning',

    // --- v0.9 ---
    'components.concentration': 'Conc.<br><small>M</small>',
    'components.draw': 'Draw the structure',
    'components.purity': 'Purity %',
    'components.stoich': 'mol / mol lim.',
    'components.theory': 'theor. {value} mg',

    'general.tags': 'Tags',
    'general.tagsPlaceholder': 'e.g. Suzuki, ligand, thesis ch. 2',
    'notebook.allTags': 'All tags',
    'notebook.noMatches': 'No reaction matches these filters.',
    'sort.newest': 'Newest first',
    'sort.oldest': 'Oldest first',
    'sort.code': 'By code',

    'procedure.insertTime': '🕒 Insert time',
    'editor.print': 'Print / PDF',
    'editor.labels': 'Vial labels',

    'timers.title': 'Timer:',
    'timers.check': 'Check ({minutes} min)',
    'timers.reactionEnd': 'End of reaction',
    'timers.done': 'Time is up!',
    'timers.remove': 'Remove timer',
    'timers.noTime': 'Type the reaction time first (in Conditions).',

    'route.comesFrom': 'Comes from:',
    'route.usedIn': 'Used in:',
    'route.useProduct': '→ Use the product in a new reaction',
    'route.viewRoute': 'View the whole route',
    'route.fromProduct': 'Starting material: product of {code}.',
    'route.step': 'Step {step}',
    'route.dialogTitle': 'Synthetic route',

    'report.history': 'History',
    'si.title': 'Supporting Information',
    'si.pdf': 'SI as PDF',
    'si.word': 'SI for Word',
    'labels.howMany': 'How many labels? (they are 6 × 3 cm; choose “Save as PDF” or print on label paper)',
    'labels.notFound': 'That reaction is not on this device. If it was made on another device, sign in to sync it.',

    'editorDialog.title': 'Draw the structure',
    'editorDialog.ok': 'Use this structure',
    'editorDialog.clear': 'Clear',
    'editorDialog.loading': 'Loading the editor…',
    'editorDialog.loadError': 'The editor could not be loaded. Check the connection and try again.',

    'substructure.title': 'Search by substructure',
    'substructure.placeholder': 'SMILES or SMARTS, e.g. c1ccncc1',
    'substructure.draw': '✎ Draw',
    'substructure.anyRole': 'In any compound',
    'substructure.reactants': 'In reactants',
    'substructure.products': 'In products',
    'substructure.loading': 'Loading the chemistry engine (only the first time)…',
    'substructure.loadError': 'The chemistry engine could not be loaded.',
    'substructure.invalid': 'The structure is not valid: check the SMILES / SMARTS.',

    'settings.title': 'Settings',
    'settings.language': 'Language',
    'settings.theme': 'Appearance',
    'settings.themeAuto': 'Like the device',
    'settings.themeLight': 'Light',
    'settings.themeDark': 'Dark',
    'settings.install': 'Install app on this device',
    'settings.installHint': 'To use it as an app without internet: on iPhone, Share → “Add to Home Screen”; on Android or a computer, the browser menu → “Install”.',
    'settings.close': 'Close',

    'sync.button': 'Synchronisation',
    'sync.title': 'Account and synchronisation',
    'sync.notConfigured': 'Synchronisation is not set up yet. Whoever manages the app must create the Supabase project and fill in config.js (see README).',
    'sync.explanation': 'With an account, your notebooks, reactions and files are copied to the cloud and appear on all your devices. Everything also stays on this device and works offline.',
    'sync.email': 'E-mail',
    'sync.password': 'Password (8 characters or more)',
    'sync.signIn': 'Sign in',
    'sync.createAccount': 'Create account',
    'sync.passwordShort': 'The password must have at least 8 characters.',
    'sync.checkEmail': 'Almost done: open the e-mail sent to {email} to confirm the account, then sign in.',
    'sync.signedInAs': 'Signed in as {email}',
    'sync.lastSync': 'Last synchronisation: {date}',
    'sync.never': 'never',
    'sync.now': 'Sync now',
    'sync.signOut': 'Sign out',
    'sync.confirmSignOut': 'Sign out? The data stays on this device, but it will no longer be synchronised.',
    'sync.state.off': 'Synchronisation off: tap to sign in',
    'sync.state.syncing': 'Synchronising…',
    'sync.state.ok': 'Synchronised',
    'sync.state.error': 'Synchronisation error: {error}',
  },

  // -----------------------------------------------------------
  es: {
    'menu.notebook': 'Cuaderno actual',
    'menu.notebooks': 'Todos los cuadernos',
    'menu.search': 'Buscar',

    'notebook.newReaction': 'Nueva reacción',
    'notebook.newReactionPlus': '+ Nueva reacción',
    'menu.open': 'Menú',
    'menu.close': 'Cerrar menú',
    'sidebar.notebooks': 'Cuadernos',
    'sidebar.recent': 'Recientes',
    'sidebar.noRecent': 'Aún no hay reacciones',
    'sidebar.noAccount': 'Sin sesión iniciada',
    'notebook.empty': 'Este cuaderno aún no tiene reacciones. Pulsa «+ Nueva reacción» para crear la primera.',
    'notebook.defaultName': 'Mi cuaderno',
    'notebook.eyebrow': 'Cuaderno actual',

    'notebooks.title': 'Todos los cuadernos',
    'notebooks.new': '+ Nuevo cuaderno',
    'notebooks.current': 'Actual',
    'notebooks.reactions_one': '{count} reacción',
    'notebooks.reactions': '{count} reacciones',
    'notebooks.codes': 'códigos {prefix}-…',
    'notebooks.last': 'última: {date}',
    'notebooks.edit': 'Editar',

    'notebookDialog.newTitle': 'Nuevo cuaderno',
    'notebookDialog.editTitle': 'Editar cuaderno',
    'notebookDialog.name': 'Nombre del proyecto',
    'notebookDialog.namePlaceholder': 'p. ej. Síntesis de ligandos',
    'notebookDialog.prefix': 'Prefijo de los códigos',
    'notebookDialog.prefixPlaceholder': 'p. ej. LIG → LIG-001',
    'notebookDialog.description': 'Descripción (opcional)',
    'notebookDialog.cancel': 'Cancelar',
    'notebookDialog.delete': 'Borrar',
    'notebookDialog.confirmDelete': '¿Borrar el cuaderno «{name}»?',

    'backup.title': 'Copia de seguridad',
    'backup.export': 'Exportar copia completa',
    'backup.import': 'Importar copia',
    'backup.description': 'Un solo archivo .json con todos los cuadernos, reacciones, papers y fotos. ' +
      'Guárdalo en la nube (Drive, OneDrive…) o úsalo para pasar tus datos a otro dispositivo.',
    'backup.preparing': 'Preparando copia…',
    'backup.exportError': 'No se pudo preparar la copia: {error}',
    'backup.imported': 'Importadas {reactions} reacciones y {files} archivos.',
    'backup.importError': 'No se pudo importar. ¿Es una copia exportada desde ReacTrack?\n{error}',

    'search.title': 'Buscar reacciones',
    'search.placeholder': 'Reactivo, producto, disolvente, código, título…',
    'search.allStatuses': 'Todos los estados',
    'search.allNotebooks': 'Todos los cuadernos',
    'search.count_one': '{count} reacción',
    'search.count': '{count} reacciones',
    'search.tooMany': ' (se muestran las {max} más recientes: afina la búsqueda)',

    'status.planned': 'Planificado',
    'status.running': 'En curso',
    'status.done': 'Terminado',
    'status.failed': 'Fallido',

    'card.untitled': '(sin título)',
    'card.yield': 'Rend. {value}',
    'card.papers_one': '{count} paper',
    'card.papers': '{count} papers',
    'card.photos_one': '{count} foto',
    'card.photos': '{count} fotos',
    'card.spectra_one': '{count} espectro',
    'card.spectra': '{count} espectros',
    'card.closed': 'Cerrada',

    'editor.back': '← Volver',
    'editor.save': 'Guardar',
    'editor.duplicate': 'Duplicar',
    'editor.delete': 'Borrar experimento',
    'editor.confirmLeave': 'Tienes cambios sin guardar. ¿Salir igualmente?',
    'editor.confirmDelete': '¿Borrar el experimento {code}? No se puede deshacer.',
    'editor.confirmDone': 'Al guardarla como «Terminado», la reacción quedará CERRADA (solo lectura).\n' +
      'Podrás desbloquearla, pero quedará anotado. ¿Continuar?',
    'editor.saveError': 'No se pudieron guardar los archivos (¿falta espacio en el dispositivo?).\n{error}',

    'tabs.experiment': 'Experimento',
    'tabs.papers': 'Papers',
    'tabs.photos': 'Fotos',
    'tabs.characterization': 'Caracterización',

    'closed.unlock': 'Desbloquear para editar',
    'closed.readOnly': 'Reacción cerrada el {date}: solo lectura.',
    'closed.unlocked': 'Reacción desbloqueada. Al guardarla como «Terminado» se volverá a cerrar.',
    'closed.confirmUnlock': 'Esta reacción está cerrada. ¿Desbloquearla para editarla?\nQuedará anotado en su historial.',
    'history.closed': 'Cerrada',
    'history.unlocked': 'Desbloqueada para editar',
    'history.reopened': 'Reabierta (estado: {status})',

    'duplicate.confirmUnsaved': 'Esta reacción tiene cambios sin guardar, que se perderán. ¿Duplicarla igualmente?',
    'duplicate.askScale': 'Escala de la copia (mmol del limitante).\nDéjala en {scale} para repetir la reacción tal cual:',
    'duplicate.invalidScale': 'Escala no válida.',
    'duplicate.note': 'Duplicada de {code}.',
    'duplicate.noteScaled': 'Duplicada de {code} a escala ×{factor}.',

    'general.title': 'Datos generales',
    'general.code': 'Código',
    'general.date': 'Fecha',
    'general.reactionTitle': 'Título',
    'general.titlePlaceholder': 'p. ej. Esterificación de Fischer',
    'general.status': 'Estado',
    'general.notebook': 'Cuaderno',

    'scheme.title': 'Esquema de reacción',
    'scheme.empty': 'Añade reactivos y productos con SMILES para ver aquí el esquema.',

    'components.title': 'Reactivos y disolventes',
    'components.scale': 'Escala (mmol del reactivo limitante)',
    'components.compound': 'Compuesto',
    'components.limiting': 'limitante',
    'components.mw': 'PM<br><small>g/mol</small>',
    'components.mass': 'Masa<br><small>mg</small>',
    'components.equiv': 'Eq.',
    'components.volume': 'Vol.<br><small>mL</small>',
    'components.density': 'Densidad<br><small>g/mL</small>',
    'components.role': 'Rol',
    'components.add': '+ Añadir compuesto',
    'components.namePlaceholder': 'Nombre (inglés o abreviatura)',
    'components.removeRow': 'Quitar fila',
    'components.yield': 'Rend. {value} %',
    'components.searching': 'Buscando en PubChem…',
    'components.notFound': 'No está en PubChem: pega el SMILES o escribe el PM.',
    'components.offline': 'Sin conexión con PubChem: escribe el PM a mano.',
    'components.invalidSmiles': 'SMILES no válido: revísalo.',
    'components.fromSmiles': '{formula} (calculada del SMILES)',
    'components.hazards': 'Peligros de la reacción: ',
    'components.helpTitle': '¿Cómo funciona la tabla?',
    'components.help':
      '<li>Escribe el nombre (en inglés, abreviatura como «THF» o un disolvente común ' +
      'en español): la app busca en PubChem el PM, el SMILES y los peligros. ' +
      'Si no lo encuentra, pega tú el SMILES y calcula la fórmula y el PM.</li>' +
      '<li>Escribe <strong>uno</strong> de estos datos: masa, mmol, eq o mL. ' +
      'La app calcula los demás a partir del último que escribas.</li>' +
      '<li>Marca el reactivo <strong>limitante</strong> (botón redondo bajo su eq): siempre es ' +
      '1 eq. Escribe su masa, mmol o mL y esa es la escala de la reacción; los demás ' +
      'reactivos se calculan a partir de sus eq.</li>' +
      '<li>Los mL necesitan la densidad (los disolventes comunes la traen ya puesta).</li>' +
      '<li>Reactivos en disolución (p. ej. n-BuLi 2.5 M en hexano): escribe la concentración (M) ' +
      'y los mL se calculan a partir de los mmol, y al revés.</li>' +
      '<li>Disolventes: escribe los mL, o la <strong>concentración final</strong> de la reacción ' +
      '(p. ej. 0.5 M) y se calculan los mL, descontando lo que ya aportan las disoluciones.</li>' +
      '<li>¿Sin SMILES? Toca ✎ para dibujar la estructura con el dedo.</li>' +
      '<li>Productos: escribe la masa obtenida y verás el rendimiento. Si el producto no es puro ' +
      '(p. ej. 95 % por RMN), escribe la pureza; si 1 mol de limitante da 2 mol de producto ' +
      '(o ½), cambia «mol / mol lim.».</li>' +
      '<li>El rol decide el esquema: reactivos a la izquierda, catalizadores sobre la ' +
      'flecha, disolventes debajo y productos a la derecha.</li>',

    'role.reactant': 'Reactivo',
    'role.catalyst': 'Catalizador',
    'role.solvent': 'Disolvente',
    'role.product': 'Producto',

    'conditions.title': 'Condiciones',
    'conditions.temperature': 'Temperatura',
    'conditions.temperaturePlaceholder': 'p. ej. 0 °C → t.a.',
    'conditions.time': 'Tiempo de reacción',
    'conditions.atmosphere': 'Atmósfera',
    'conditions.concentration': 'Concentración (del limitante):',
    'atmosphere.air': 'Aire',
    'unit.h': 'h',
    'unit.min': 'min',
    'unit.days': 'días',
    'temperature.rt': 't.a.',
    'temperature.zeroToRt': '0 °C → t.a.',
    'temperature.reflux': 'Reflujo',

    'procedure.title': 'Procedimiento',
    'procedure.placeholder': 'Paso a paso: adición, temperatura, tiempo, work-up…',

    'purification.title': 'Purificación',
    'purification.method': 'Método',
    'purification.none': 'Ninguna (producto crudo)',
    'purification.recrystallization': 'Recristalización',
    'purification.column': 'Cromatografía en columna',
    'purification.preparative': 'Cromatografía preparativa (TLC/HPLC)',
    'purification.distillation': 'Destilación',
    'purification.extraction': 'Extracción',
    'purification.filtration': 'Filtración / lavado',
    'purification.precipitation': 'Precipitación',
    'purification.sublimation': 'Sublimación',
    'purification.other': 'Otro',
    'purification.placeholder': 'Disolvente de recristalización, eluyente y Rf, fracciones, punto de ebullición…',

    'notes.title': 'Observaciones',
    'notes.placeholder': 'TLC, cambios de color, incidencias, caracterización…',

    'papers.title': 'Papers y documentos (PDF)',
    'papers.empty': 'Aún no hay papers en este experimento.',
    'papers.add': '+ Añadir PDF',
    'photos.title': 'Fotos (TLC, montaje, producto…)',
    'photos.empty': 'Aún no hay fotos en este experimento.',
    'photos.add': '+ Añadir fotos',

    'characterization.filesTitle': 'Espectros y archivos de análisis',
    'characterization.empty': 'Aún no hay espectros en este experimento.',
    'characterization.addFiles': '+ Añadir archivos',
    'characterization.addFolder': '+ Añadir carpeta',
    'characterization.notePlaceholder': 'Nota (p. ej. CDCl₃, 400 MHz, crudo)',
    'characterization.folderError': 'No se pudo añadir la carpeta: {error}',
    'characterization.dataTitle': 'Datos de caracterización',
    'characterization.dataPlaceholder': 'p. ej. ¹H NMR (400 MHz, CDCl₃) δ 7.82 (d, J = 8.0 Hz, 2H)…\n' +
      '¹³C NMR (101 MHz, CDCl₃) δ …\nHRMS (ESI) m/z [M+H]⁺ calcd for …, found …\np.f., Rf, IR…',
    'characterization.helpTitle': '¿Qué archivos puedo añadir?',
    'characterization.help':
      '<li><strong>Cualquier archivo</strong>: MestReNova (.mnova), JCAMP (.jdx), ChemDraw (.cdx), ' +
      'PDF o imágenes de espectros, exportaciones de LC-MS o HPLC…</li>' +
      '<li><strong>Los datos brutos de RMN</strong> (TopSpin, VnmrJ) son una carpeta: usa «+ Añadir carpeta» ' +
      '(en el ordenador). Se guarda como .zip y el núcleo se detecta solo. ' +
      'MestReNova suele abrir el .zip directamente; para TopSpin, descomprímelo antes.</li>' +
      '<li>La técnica se adivina por el nombre del archivo (p. ej. «H1_crudo.mnova»); puedes cambiarla.</li>' +
      '<li>Al pulsar un archivo se descarga con su nombre original, para abrirlo con su programa.</li>',
    'technique.nmr1h': 'RMN ¹H',
    'technique.nmr13c': 'RMN ¹³C',
    'technique.nmr19f': 'RMN ¹⁹F',
    'technique.nmr31p': 'RMN ³¹P',
    'technique.nmr2d': 'RMN 2D',
    'technique.nmrOther': 'RMN (otra)',
    'technique.ir': 'IR',
    'technique.ms': 'EM (HRMS, LC-MS, GC-MS)',
    'technique.chromatography': 'HPLC / GC',
    'technique.uvvis': 'UV-Vis',
    'technique.xray': 'Rayos X',
    'technique.structure': 'Estructura (ChemDraw, mol)',
    'technique.other': 'Otro',
    'attachments.remove': 'Quitar',
    'attachments.confirmRemove': '¿Quitar «{name}» de este experimento?',
    'attachments.notOnDevice': ' (no está en este dispositivo)',
    'attachments.missing': 'No está en este dispositivo',

    'ghs.GHS01': 'Explosivo',
    'ghs.GHS02': 'Inflamable',
    'ghs.GHS03': 'Comburente',
    'ghs.GHS04': 'Gas a presión',
    'ghs.GHS05': 'Corrosivo',
    'ghs.GHS06': 'Toxicidad aguda',
    'ghs.GHS07': 'Nocivo / irritante',
    'ghs.GHS08': 'Peligro para la salud',
    'ghs.GHS09': 'Peligro para el medio ambiente',
    'signal.Danger': 'Peligro',
    'signal.Warning': 'Atención',

    // --- v0.9 ---
    'components.concentration': 'Conc.<br><small>M</small>',
    'components.draw': 'Dibujar la estructura',
    'components.purity': 'Pureza %',
    'components.stoich': 'mol / mol lim.',
    'components.theory': 'teór. {value} mg',

    'general.tags': 'Etiquetas',
    'general.tagsPlaceholder': 'p. ej. Suzuki, ligando, tesis cap. 2',
    'notebook.allTags': 'Todas las etiquetas',
    'notebook.noMatches': 'Ninguna reacción cumple estos filtros.',
    'sort.newest': 'Más recientes primero',
    'sort.oldest': 'Más antiguas primero',
    'sort.code': 'Por código',

    'procedure.insertTime': '🕒 Insertar hora',
    'editor.print': 'Imprimir / PDF',
    'editor.labels': 'Etiquetas de viales',

    'timers.title': 'Temporizador:',
    'timers.check': 'Comprobar ({minutes} min)',
    'timers.reactionEnd': 'Fin de reacción',
    'timers.done': '¡Tiempo cumplido!',
    'timers.remove': 'Quitar temporizador',
    'timers.noTime': 'Escribe antes el tiempo de reacción (en Condiciones).',

    'route.comesFrom': 'Viene de:',
    'route.usedIn': 'Se usa en:',
    'route.useProduct': '→ Usar el producto en una reacción nueva',
    'route.viewRoute': 'Ver la ruta completa',
    'route.fromProduct': 'Material de partida: producto de {code}.',
    'route.step': 'Paso {step}',
    'route.dialogTitle': 'Ruta sintética',

    'report.history': 'Historial',
    'si.title': 'Supporting Information',
    'si.pdf': 'SI en PDF',
    'si.word': 'SI para Word',
    'labels.howMany': '¿Cuántas etiquetas? (miden 6 × 3 cm; elige «Guardar como PDF» o imprime en papel de etiquetas)',
    'labels.notFound': 'Esa reacción no está en este dispositivo. Si se hizo en otro, inicia sesión para sincronizarla.',

    'editorDialog.title': 'Dibujar la estructura',
    'editorDialog.ok': 'Usar esta estructura',
    'editorDialog.clear': 'Borrar',
    'editorDialog.loading': 'Cargando el editor…',
    'editorDialog.loadError': 'No se pudo cargar el editor. Comprueba la conexión e inténtalo de nuevo.',

    'substructure.title': 'Buscar por subestructura',
    'substructure.placeholder': 'SMILES o SMARTS, p. ej. c1ccncc1',
    'substructure.draw': '✎ Dibujar',
    'substructure.anyRole': 'En cualquier compuesto',
    'substructure.reactants': 'En reactivos',
    'substructure.products': 'En productos',
    'substructure.loading': 'Cargando el motor químico (solo la primera vez)…',
    'substructure.loadError': 'No se pudo cargar el motor químico.',
    'substructure.invalid': 'La estructura no es válida: revisa el SMILES / SMARTS.',

    'settings.title': 'Ajustes',
    'settings.language': 'Idioma',
    'settings.theme': 'Apariencia',
    'settings.themeAuto': 'Como el dispositivo',
    'settings.themeLight': 'Claro',
    'settings.themeDark': 'Oscuro',
    'settings.install': 'Instalar la app en este dispositivo',
    'settings.installHint': 'Para usarla como app y sin internet: en iPhone, Compartir → «Añadir a pantalla de inicio»; en Android u ordenador, menú del navegador → «Instalar».',
    'settings.close': 'Cerrar',

    'sync.button': 'Sincronización',
    'sync.title': 'Cuenta y sincronización',
    'sync.notConfigured': 'La sincronización aún no está configurada. Quien gestione la app debe crear el proyecto de Supabase y rellenar config.js (ver README).',
    'sync.explanation': 'Con una cuenta, tus cuadernos, reacciones y archivos se copian en la nube y aparecen en todos tus dispositivos. Todo sigue también en este dispositivo y funciona sin conexión.',
    'sync.email': 'Correo electrónico',
    'sync.password': 'Contraseña (8 caracteres o más)',
    'sync.signIn': 'Iniciar sesión',
    'sync.createAccount': 'Crear cuenta',
    'sync.passwordShort': 'La contraseña debe tener al menos 8 caracteres.',
    'sync.checkEmail': 'Casi listo: abre el correo enviado a {email} para confirmar la cuenta y luego inicia sesión.',
    'sync.signedInAs': 'Sesión iniciada como {email}',
    'sync.lastSync': 'Última sincronización: {date}',
    'sync.never': 'nunca',
    'sync.now': 'Sincronizar ahora',
    'sync.signOut': 'Cerrar sesión',
    'sync.confirmSignOut': '¿Cerrar sesión? Los datos se quedan en este dispositivo, pero ya no se sincronizarán.',
    'sync.state.off': 'Sincronización desactivada: toca para iniciar sesión',
    'sync.state.syncing': 'Sincronizando…',
    'sync.state.ok': 'Sincronizado',
    'sync.state.error': 'Error de sincronización: {error}',
  },
};

// Current language: the one chosen before, or else the browser's language.
let language = localStorage.getItem(LANGUAGE_KEY)
  ?? (navigator.language.startsWith('es') ? 'es' : 'en');
if (!TEXTS[language]) language = 'en';

// Returns the text for "key" in the current language.
// Example: t('notebooks.reactions', { count: 3 }) → "3 reactions"
function t(key, values = {}) {
  const texts = TEXTS[language];
  let text = (values.count === 1 && texts[key + '_one']) || texts[key] || TEXTS.en[key] || key;
  for (const [name, value] of Object.entries(values)) {
    text = text.replaceAll(`{${name}}`, value);
  }
  return text;
}

// Some data has one version per language: { en: 'toluene', es: 'tolueno' }.
// This picks the right one (plain texts are returned as they are).
function localized(value) {
  return typeof value === 'object' ? value[language] ?? value.en : value;
}

// Date and time in the current language: "13/12/26, 15:02"
function formatDateTime(iso) {
  return new Date(iso).toLocaleString(LOCALES[language], { dateStyle: 'short', timeStyle: 'short' });
}

// Puts the texts of the current language into every element marked with
// data-i18n... inside "root" (the whole page by default).
function translatePage(root = document) {
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = t(element.dataset.i18n);
  }
  // innerHTML only with texts from TEXTS (written by us), never with user data
  for (const element of root.querySelectorAll('[data-i18n-html]')) {
    element.innerHTML = t(element.dataset.i18nHtml);
  }
  for (const element of root.querySelectorAll('[data-i18n-placeholder]')) {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  }
  for (const element of root.querySelectorAll('[data-i18n-title]')) {
    element.title = t(element.dataset.i18nTitle);
  }
  for (const element of root.querySelectorAll('[data-i18n-value]')) {
    element.value = t(element.dataset.i18nValue);
  }
}

// Changes the language, remembers it and redraws the texts.
function setLanguage(code) {
  language = code;
  localStorage.setItem(LANGUAGE_KEY, code);
  languageSelect.value = code;          // the selector always shows the current language
  document.documentElement.lang = code; // tells the browser the page language
  translatePage();
  refreshTexts(); // (app.js) redraws texts written by JavaScript
}

const languageSelect = document.getElementById('language-select');
languageSelect.value = language;
languageSelect.addEventListener('change', () => setLanguage(languageSelect.value));
document.documentElement.lang = language;
translatePage();
