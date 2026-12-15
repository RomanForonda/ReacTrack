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
    'nav.notebook': 'Notebook',   // short names of the bottom bar (phone)
    'nav.notebooks': 'Notebooks',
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
    'backup.skipped': '{skipped} were not replaced: this device already had a newer version.',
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
      '<li>No SMILES? Tap the pencil to draw the structure with your finger.</li>' +
      '<li>Products: type the mass obtained to see the yield and the theoretical mass.</li>' +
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
    'photos.captionPlaceholder': 'Caption: TLC, setup…',
    'photos.sugTlc': 'TLC',
    'photos.sugSetup': 'Setup',
    'photos.sugMonitoring': 'Reaction after 1 h',
    'photos.sugCrude': 'Crude product',
    'photos.sugPure': 'Pure product',
    'photos.sugColumn': 'Column',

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
    'components.theory': 'theor. {value} mg',

    'general.tags': 'Tags',
    'general.tagsPlaceholder': 'e.g. Suzuki, ligand, thesis ch. 2',
    'notebook.allTags': 'All tags',
    'notebook.noMatches': 'No reaction matches these filters.',
    'sort.newest': 'Newest first',
    'sort.oldest': 'Oldest first',
    'sort.code': 'By code',

    'procedure.insertTime': 'Insert time',
    'editor.print': 'Print / PDF',
    'editor.labels': 'Vial labels',
    'editor.more': 'More options',
    'editor.state.unsaved': '● Unsaved changes',
    'editor.state.saved': 'Saved',
    'editor.state.new': 'New, not saved yet',
    'sections.collapseAll': 'Fold all',
    'sections.expandAll': 'Unfold all',
    'sections.empty': 'Empty',
    'components.openRow': 'Show all the data of this compound',
    'components.closeRow': 'Fold',
    'components.newCompound': 'New compound',
    'settings.groupAppearance': 'Appearance',
    'settings.groupReactions': 'Reactions',
    'settings.showGhs': 'Show hazard pictograms (GHS)',
    'settings.showGhsHint': 'In the compounds table, in the reaction hazards and in the printed report.',

    'timers.title': 'Timer:',
    'timers.check': 'Check ({time})',
    'timers.custom': 'Other time…',
    'timers.askTime': 'How long? E.g. 45 min, 2 h, 1 h 30 min, 1:30 or 2 d',
    'timers.badTime': 'That time was not understood. Write e.g. 45 min, 2 h or 1:30.',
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
    'substructure.draw': 'Draw',
    'substructure.anyRole': 'In any compound',
    'substructure.reactants': 'In reactants',
    'substructure.products': 'In products',
    'substructure.loading': 'Loading the chemistry engine (only the first time)…',
    'substructure.loadError': 'The chemistry engine could not be loaded.',
    'substructure.invalid': 'The structure is not valid: check the SMILES / SMARTS.',

    'settings.title': 'Settings',
    'settings.language': 'Language',
    'settings.theme': 'Theme',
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
    'sync.state.offline': 'No connection: it will try again by itself',

    // Shared notebooks (sharing.js)
    'share.button': 'Share',
    'share.people': 'People',
    'share.title': 'Share “{name}”',
    'share.roles': '<b>Owner</b>: sees and edits everything and decides who is in. <b>Member</b>: sees everything, creates reactions and edits only their own. <b>Reader</b>: only sees. Everybody can comment.',
    'share.members': 'People in this notebook',
    'share.notShared': 'Not shared yet: only you can see this notebook.',
    'share.invite': 'Invite someone',
    'share.send': 'Invite',
    'share.inviteHelp': 'The person needs a ReacTrack account with this e-mail. The invitation will appear in their side bar.',
    'share.pending': 'invited, not accepted yet',
    'share.cancelInvite': 'Cancel the invitation',
    'share.remove': 'Remove from the notebook',
    'share.confirmRemove': 'Remove {email} from this notebook?\n{what}',
    'share.leave': 'Leave notebook',
    'share.confirmLeave': 'Leave “{name}”?\nIt will disappear from your devices. {what}',
    'share.needAccount': 'To share notebooks you need to sign in (Settings → Account and synchronisation).',
    'share.notInstalled': 'Sharing is not set up in the cloud yet: whoever manages the app must run supabase-sharing.sql in Supabase (see README).',
    'share.offline': 'No connection: try again when you are online.',
    'share.badEmail': 'Write a valid e-mail.',
    'share.notYourself': 'That is your own e-mail.',
    'share.alreadyIn': '{email} is already in this notebook.',
    'share.alreadyInvited': '{email} is already invited.',
    'share.invited': 'Invitation sent to {email}. They will see it in ReacTrack when they sign in.',
    'share.you': 'you',
    'share.sharedLine_one': 'Shared · {count} person · your role: {role}',
    'share.sharedLine': 'Shared · {count} people · your role: {role}',
    'share.readerCannotCreate': 'You are a reader in this notebook: you cannot create reactions in it.',
    'share.readOnly': 'Reaction of {author}: you can read it and comment on it, but only its author (or the owner of the notebook) can change it.',
    'share.readOnlyReader': 'Reaction of {author}. You are a reader in this notebook: you can read it and comment on it.',
    'share.refused_one': '{count} change was not uploaded: you do not have permission (your role in a shared notebook changed?).',
    'share.refused': '{count} changes were not uploaded: you do not have permission (your role in a shared notebook changed?).',
    'share.invitations': 'Invitations',
    'share.invitedBy': '{email} invites you as {role}',
    'share.accept': 'Accept',
    'share.decline': 'Reject',
    'share.confirmDecline': 'Reject the invitation to “{name}”?',
    'role.owner': 'Owner',
    'role.member': 'Member',
    'role.reader': 'Reader',
    'card.comments_one': '{count} open comment',
    'card.comments': '{count} open comments',
    'comments.title': 'Comments',
    'comments.explanation': 'For the group: notes, questions or possible mistakes. The author of the reaction marks them as resolved once fixed.',
    'comments.placeholder': 'Write a comment…',
    'comments.add': 'Comment',
    'comments.none': 'No comments yet.',
    'comments.offline': 'No connection: comments need internet.',
    'comments.resolve': 'Mark as resolved',
    'comments.reopen': 'Reopen',
    'comments.resolved': 'Resolved',
    'comments.delete': 'Delete',
    'comments.confirmDelete': 'Delete this comment?',
    'share.leavePolicy': 'If someone leaves the notebook',
    'share.leaveGroup': 'their reactions stay in the group',
    'share.leaveCopy': 'their reactions stay, and they keep a copy',
    'share.theyStay': 'The reactions created in it stay in the notebook (they belong to the group).',
    'share.theyKeepCopy': 'The reactions stay in the notebook, and a copy of their own reactions goes to a new private notebook.',
    'share.copySuffix': 'copy',
    'share.readOnlyExternal': 'Reaction shared with you by {author}: read only. To repeat it, use “Duplicate” and it is copied to one of your notebooks.',
    'reactionShare.button': 'Share reaction',
    'reactionShare.title': 'Share {code} (read only)',
    'reactionShare.explanation': 'For someone outside this notebook (e.g. a collaborator, or someone who wants to repeat it). They need a ReacTrack account with this e-mail: the reaction will appear in their side bar, in “Shared with me”. They can read it and send a reproducibility report, but not change it.',
    'reactionShare.nobody': 'Not shared with anyone yet.',
    'reactionShare.stop': 'Stop sharing',
    'reactionShare.send': 'Share',
    'reactionShare.done': 'Shared with {email}.',
    'reactionShare.already': 'It is already shared with {email}.',
    'reactionShare.withMe': 'Shared with me',
    'reports.title': 'Reproducibility',
    'reports.explanation': 'Did someone repeat this reaction? Each report says whether it worked, with the yield and notes. Reports are signed (never anonymous) and nobody can report on their own reaction; the author can answer.',
    'reports.add': 'I repeated this reaction',
    'reports.reproduced': 'It worked',
    'reports.partial': 'Partly',
    'reports.failed': 'It did not work',
    'reports.yield': 'My yield (%) – optional',
    'reports.notesPlaceholder': 'What did you do the same or differently? Scale, batch of reagents, problems…',
    'reports.send': 'Send report',
    'reports.summary': 'Reproduced: {reproduced} · partly: {partial} · not reproduced: {failed}',
    'reports.none': 'No reports yet. If you repeat it, tell the author how it went.',
    'reports.noneMine': 'No reports yet. When others repeat it (colleagues of the notebook, or people you share it with), they can say here if it worked.',
    'reports.badge.reproduced': 'Reproduced',
    'reports.badge.partial': 'Partly',
    'reports.badge.failed': 'Not reproduced',
    'reports.yieldValue': 'Yield: {value} %',
    'reports.replyFrom': 'Answer of the author:',
    'reports.reply': 'Answer',
    'reports.editReply': 'Change answer',
    'reports.askReply': 'Your answer to this report (leave it empty to delete it):',
    'reports.confirmDelete': 'Delete your report?',
    'reports.chooseOutcome': 'Choose whether it worked, partly or not.',
    'reports.badYield': 'The yield must be between 0 and 100 %.',
    'attachments.tooBig': 'Too big to add (more than {max} MB): {names}. Make it smaller (e.g. a lower-resolution photo, or only the needed spectra).',
    'limits.daily': 'You have reached the daily limit of the cloud for this (it protects ReacTrack from abuse). Try again tomorrow.',
    'limits.items': 'This account has reached the limit of 50 000 notebooks and reactions of the cloud.',
    'limits.reactionSize': 'This reaction is too big to be synchronised (more than 2 MB of text). Shorten very long texts.',
    'profile.domain': 'Verified domain: {domain}. It is shown next to your name (your e-mail is not).',
    'profile.noDomain': 'No verified domain: your e-mail is from a free service (gmail…) or not confirmed. With an institutional e-mail, others would see e.g. “dtu.dk” with a tick next to your name.',
    'profile.domainTitle': 'Confirmed e-mail of {domain} (checked by ReacTrack, not written by the person)',
    'storage.full': 'The browser has no space left for ReacTrack: the last change could NOT be saved. Make a backup (Settings) and delete big photos or files you do not need.',
    'sync.conflicts_one': 'One reaction was changed on this device and elsewhere at the same time. To lose nothing, your version was kept as a new reaction marked “(conflict)”: compare them and delete the one you do not need.',
    'sync.conflicts': '{count} reactions were changed on this device and elsewhere at the same time. To lose nothing, your versions were kept as new reactions marked “(conflict)”: compare them and delete the ones you do not need.',
    'sync.conflictTag': 'conflict',
    'sync.conflictNote': '⚠ Copy made by ReacTrack: {code} was changed here and on another device (or by a colleague) at the same time. This is the version of this device; {code} has the other one.',
    'editor.changedMeanwhile': 'This reaction was changed elsewhere (another device or a colleague) while you were editing it. Your version was saved as a NEW reaction marked “(conflict)”, so nothing is lost: compare them and delete the one you do not need.',
    'editor.codeTaken': 'The code {code} is already used by another reaction of this notebook.\nUse {next} instead?',
    'draft.recover': 'There are unsaved changes in “{what}” from {date} (the app was closed before saving).\nRecover them?',
    'reports.alreadySent': 'You already sent a report on this reaction (one per person). To send another, delete yours first.',
    'characterization.technique': 'Technique',
    'menu.discover': 'Discover',
    'discover.title': 'Discover',
    'discover.explanation': 'Reactions that other researchers made public so they can be repeated. Open one, “Duplicate” it to a notebook of yours to repeat it, and then say how it went in “Reproducibility”. Tap the name of a researcher to see their rating.',
    'discover.placeholder': 'Search: name, SMILES, tag, researcher, institution…',
    'discover.search': 'Search',
    'discover.needAccount': 'Discover is for researchers with an account: sign in (Settings → Account and synchronisation).',
    'discover.count_one': '{count} public reaction',
    'discover.count': '{count} public reactions',
    'discover.none': 'No public reactions found.',
    'discover.notRepeated': 'not repeated yet',
    'discover.noName': 'Researcher without a public name',
    'discover.allResearchers': '← All researchers',
    'discover.reactions_one': '{count} public reaction',
    'discover.reactions': '{count} public reactions',
    'discover.tested_one': '{count} repeated by others',
    'discover.tested': '{count} repeated by others',
    'discover.success': '{percent} % success',
    'discover.readOnly': 'Public reaction of {author}: read only. To repeat it, use “Duplicate”, and then tell how it went in “Reproducibility”.',
    'discover.publicNote': 'Public notebook: when this reaction is saved as “Done”, it appears in Discover (with spectra and photos, without papers or e-mails).',
    'discover.notebookLine': 'Public: its “Done” reactions appear in Discover.',
    'profile.title': 'Public profile',
    'profile.explanation': 'The name other researchers see in Discover and in the reproducibility reports. Your e-mail is never shown to them.',
    'profile.name': 'Public name (e.g. R. Foronda)',
    'profile.institution': 'Institution (optional, e.g. DTU Chemistry)',
    'profile.save': 'Save profile',
    'profile.saved': 'Profile saved.',
    'profile.missing': 'You have no public name yet: your public reactions would appear without a name.',
    'profile.nameShort': 'The name must have at least 2 characters.',
    'profile.askNow': 'This notebook is now public. You have no public name yet, so your reactions would appear without a name.\nFill in your public profile now?',
    'notebookDialog.visibility': 'Visibility',
    'notebookDialog.private': 'Private',
    'notebookDialog.publicOption': 'Public (in Discover)',
    'notebookDialog.public': 'Public',
    'notebookDialog.visibilityHelp': 'Private: only you (and the people you share it with). Public: its reactions marked “Done” appear in Discover for researchers with an account, with spectra and photos, but never the papers nor e-mails. In a shared notebook, only YOUR reactions are published (never those of the other members). You can change it at any time.',
  },

  // -----------------------------------------------------------
  es: {
    'menu.notebook': 'Cuaderno actual',
    'menu.notebooks': 'Todos los cuadernos',
    'nav.notebook': 'Cuaderno',
    'nav.notebooks': 'Cuadernos',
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
    'backup.skipped': '{skipped} no se han sustituido: este dispositivo ya tenía una versión más reciente.',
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
      '<li>¿Sin SMILES? Toca el lápiz para dibujar la estructura con el dedo.</li>' +
      '<li>Productos: escribe la masa obtenida y verás el rendimiento y la masa teórica.</li>' +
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
    'photos.captionPlaceholder': 'Título: TLC, montaje…',
    'photos.sugTlc': 'TLC',
    'photos.sugSetup': 'Montaje',
    'photos.sugMonitoring': 'Seguimiento de la reacción (1 h)',
    'photos.sugCrude': 'Producto bruto',
    'photos.sugPure': 'Producto puro',
    'photos.sugColumn': 'Columna',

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
    'components.theory': 'teór. {value} mg',

    'general.tags': 'Etiquetas',
    'general.tagsPlaceholder': 'p. ej. Suzuki, ligando, tesis cap. 2',
    'notebook.allTags': 'Todas las etiquetas',
    'notebook.noMatches': 'Ninguna reacción cumple estos filtros.',
    'sort.newest': 'Más recientes primero',
    'sort.oldest': 'Más antiguas primero',
    'sort.code': 'Por código',

    'procedure.insertTime': 'Insertar hora',
    'editor.print': 'Imprimir / PDF',
    'editor.labels': 'Etiquetas de viales',
    'editor.more': 'Más opciones',
    'editor.state.unsaved': '● Cambios sin guardar',
    'editor.state.saved': 'Guardado',
    'editor.state.new': 'Nueva, sin guardar',
    'sections.collapseAll': 'Plegar todo',
    'sections.expandAll': 'Desplegar todo',
    'sections.empty': 'Vacío',
    'components.openRow': 'Ver todos los datos de este compuesto',
    'components.closeRow': 'Plegar',
    'components.newCompound': 'Compuesto nuevo',
    'settings.groupAppearance': 'Apariencia',
    'settings.groupReactions': 'Reacciones',
    'settings.showGhs': 'Mostrar pictogramas de peligro (GHS)',
    'settings.showGhsHint': 'En la tabla de compuestos, en los peligros de la reacción y en el informe impreso.',

    'timers.title': 'Temporizador:',
    'timers.check': 'Comprobar ({time})',
    'timers.custom': 'Otro tiempo…',
    'timers.askTime': '¿Cuánto tiempo? P. ej. 45 min, 2 h, 1 h 30 min, 1:30 o 2 d',
    'timers.badTime': 'No se entendió ese tiempo. Escribe p. ej. 45 min, 2 h o 1:30.',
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
    'substructure.draw': 'Dibujar',
    'substructure.anyRole': 'En cualquier compuesto',
    'substructure.reactants': 'En reactivos',
    'substructure.products': 'En productos',
    'substructure.loading': 'Cargando el motor químico (solo la primera vez)…',
    'substructure.loadError': 'No se pudo cargar el motor químico.',
    'substructure.invalid': 'La estructura no es válida: revisa el SMILES / SMARTS.',

    'settings.title': 'Ajustes',
    'settings.language': 'Idioma',
    'settings.theme': 'Tema',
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
    'sync.state.offline': 'Sin conexión: lo volverá a intentar solo',

    // Cuadernos compartidos (sharing.js)
    'share.button': 'Compartir',
    'share.people': 'Personas',
    'share.title': 'Compartir «{name}»',
    'share.roles': '<b>Propietario</b>: ve y edita todo y decide quién entra. <b>Miembro</b>: ve todo, crea reacciones y solo edita las suyas. <b>Lector</b>: solo ve. Todos pueden comentar.',
    'share.members': 'Personas en este cuaderno',
    'share.notShared': 'Aún no está compartido: solo tú ves este cuaderno.',
    'share.invite': 'Invitar a alguien',
    'share.send': 'Invitar',
    'share.inviteHelp': 'La persona necesita una cuenta de ReacTrack con este correo. La invitación le aparecerá en su barra lateral.',
    'share.pending': 'invitado, aún sin aceptar',
    'share.cancelInvite': 'Cancelar la invitación',
    'share.remove': 'Quitar del cuaderno',
    'share.confirmRemove': '¿Quitar a {email} de este cuaderno?\n{what}',
    'share.leave': 'Salir del cuaderno',
    'share.confirmLeave': '¿Salir de «{name}»?\nDesaparecerá de tus dispositivos. {what}',
    'share.needAccount': 'Para compartir cuadernos tienes que iniciar sesión (Ajustes → Cuenta y sincronización).',
    'share.notInstalled': 'Compartir aún no está activado en la nube: quien gestione la app debe ejecutar supabase-sharing.sql en Supabase (ver README).',
    'share.offline': 'Sin conexión: inténtalo de nuevo cuando tengas internet.',
    'share.badEmail': 'Escribe un correo válido.',
    'share.notYourself': 'Ese es tu propio correo.',
    'share.alreadyIn': '{email} ya está en este cuaderno.',
    'share.alreadyInvited': '{email} ya está invitado.',
    'share.invited': 'Invitación enviada a {email}. La verá en ReacTrack al iniciar sesión.',
    'share.you': 'tú',
    'share.sharedLine_one': 'Compartido · {count} persona · tu papel: {role}',
    'share.sharedLine': 'Compartido · {count} personas · tu papel: {role}',
    'share.readerCannotCreate': 'Eres lector en este cuaderno: no puedes crear reacciones en él.',
    'share.readOnly': 'Reacción de {author}: puedes leerla y comentarla, pero solo su autor (o el propietario del cuaderno) puede cambiarla.',
    'share.readOnlyReader': 'Reacción de {author}. Eres lector en este cuaderno: puedes leerla y comentarla.',
    'share.refused_one': '{count} cambio no se subió: no tienes permiso (¿ha cambiado tu papel en un cuaderno compartido?).',
    'share.refused': '{count} cambios no se subieron: no tienes permiso (¿ha cambiado tu papel en un cuaderno compartido?).',
    'share.invitations': 'Invitaciones',
    'share.invitedBy': '{email} te invita como {role}',
    'share.accept': 'Aceptar',
    'share.decline': 'Rechazar',
    'share.confirmDecline': '¿Rechazar la invitación a «{name}»?',
    'role.owner': 'Propietario',
    'role.member': 'Miembro',
    'role.reader': 'Lector',
    'card.comments_one': '{count} comentario abierto',
    'card.comments': '{count} comentarios abiertos',
    'comments.title': 'Comentarios',
    'comments.explanation': 'Para el grupo: notas, dudas o posibles errores. El autor de la reacción los marca como resueltos cuando lo corrige.',
    'comments.placeholder': 'Escribe un comentario…',
    'comments.add': 'Comentar',
    'comments.none': 'Aún no hay comentarios.',
    'comments.offline': 'Sin conexión: los comentarios necesitan internet.',
    'comments.resolve': 'Marcar como resuelto',
    'comments.reopen': 'Reabrir',
    'comments.resolved': 'Resuelto',
    'comments.delete': 'Borrar',
    'comments.confirmDelete': '¿Borrar este comentario?',
    'share.leavePolicy': 'Si alguien sale del cuaderno',
    'share.leaveGroup': 'sus reacciones se quedan en el grupo',
    'share.leaveCopy': 'sus reacciones se quedan, y se lleva una copia',
    'share.theyStay': 'Las reacciones creadas en él se quedan en el cuaderno (son del grupo).',
    'share.theyKeepCopy': 'Las reacciones se quedan en el cuaderno, y una copia de sus propias reacciones pasa a un cuaderno privado nuevo.',
    'share.copySuffix': 'copia',
    'share.readOnlyExternal': 'Reacción compartida contigo por {author}: solo lectura. Para repetirla, usa «Duplicar» y se copia en uno de tus cuadernos.',
    'reactionShare.button': 'Compartir reacción',
    'reactionShare.title': 'Compartir {code} (solo lectura)',
    'reactionShare.explanation': 'Para alguien de fuera de este cuaderno (p. ej. un colaborador, o alguien que quiera repetirla). Necesita una cuenta de ReacTrack con este correo: la reacción le aparecerá en su barra lateral, en «Compartidas conmigo». Podrá leerla y enviar un informe de reproducibilidad, pero no cambiarla.',
    'reactionShare.nobody': 'Aún no está compartida con nadie.',
    'reactionShare.stop': 'Dejar de compartir',
    'reactionShare.send': 'Compartir',
    'reactionShare.done': 'Compartida con {email}.',
    'reactionShare.already': 'Ya está compartida con {email}.',
    'reactionShare.withMe': 'Compartidas conmigo',
    'reports.title': 'Reproducibilidad',
    'reports.explanation': '¿Alguien ha repetido esta reacción? Cada informe dice si salió, con el rendimiento y notas. Los informes van firmados (nunca anónimos) y nadie puede valorar su propia reacción; el autor puede responder.',
    'reports.add': 'He repetido esta reacción',
    'reports.reproduced': 'Me salió',
    'reports.partial': 'Solo en parte',
    'reports.failed': 'No me salió',
    'reports.yield': 'Mi rendimiento (%) – opcional',
    'reports.notesPlaceholder': '¿Qué hiciste igual o distinto? Escala, lote de reactivos, problemas…',
    'reports.send': 'Enviar informe',
    'reports.summary': 'Reproducida: {reproduced} · en parte: {partial} · no reproducida: {failed}',
    'reports.none': 'Aún no hay informes. Si la repites, cuéntale al autor cómo te fue.',
    'reports.noneMine': 'Aún no hay informes. Cuando otros la repitan (compañeros del cuaderno o personas con las que la compartas), podrán decir aquí si les salió.',
    'reports.badge.reproduced': 'Reproducida',
    'reports.badge.partial': 'En parte',
    'reports.badge.failed': 'No reproducida',
    'reports.yieldValue': 'Rendimiento: {value} %',
    'reports.replyFrom': 'Respuesta del autor:',
    'reports.reply': 'Responder',
    'reports.editReply': 'Cambiar respuesta',
    'reports.askReply': 'Tu respuesta a este informe (déjala vacía para borrarla):',
    'reports.confirmDelete': '¿Borrar tu informe?',
    'reports.chooseOutcome': 'Elige si te salió, solo en parte o no.',
    'reports.badYield': 'El rendimiento debe estar entre 0 y 100 %.',
    'attachments.tooBig': 'Demasiado grande para añadirlo (más de {max} MB): {names}. Hazlo más pequeño (p. ej. una foto con menos resolución, o solo los espectros necesarios).',
    'limits.daily': 'Has llegado al límite diario de la nube para esto (protege ReacTrack de abusos). Vuelve a intentarlo mañana.',
    'limits.items': 'Esta cuenta ha llegado al límite de 50 000 cuadernos y reacciones de la nube.',
    'limits.reactionSize': 'Esta reacción es demasiado grande para sincronizarse (más de 2 MB de texto). Acorta los textos muy largos.',
    'profile.domain': 'Dominio verificado: {domain}. Se muestra junto a tu nombre (tu correo no).',
    'profile.noDomain': 'Sin dominio verificado: tu correo es de un servicio gratuito (gmail…) o no está confirmado. Con un correo institucional, los demás verían p. ej. «dtu.dk» con una marca de verificación junto a tu nombre.',
    'profile.domainTitle': 'Correo confirmado de {domain} (comprobado por ReacTrack, no escrito por la persona)',
    'storage.full': 'El navegador no tiene espacio para ReacTrack: el último cambio NO se ha podido guardar. Haz una copia de seguridad (Ajustes) y borra fotos o archivos grandes que no necesites.',
    'sync.conflicts_one': 'Una reacción se cambió a la vez en este dispositivo y en otro sitio. Para no perder nada, tu versión se ha guardado como una reacción nueva marcada «(conflicto)»: compáralas y borra la que no necesites.',
    'sync.conflicts': '{count} reacciones se cambiaron a la vez en este dispositivo y en otro sitio. Para no perder nada, tus versiones se han guardado como reacciones nuevas marcadas «(conflicto)»: compáralas y borra las que no necesites.',
    'sync.conflictTag': 'conflicto',
    'sync.conflictNote': '⚠ Copia hecha por ReacTrack: {code} se cambió a la vez aquí y en otro dispositivo (o por un compañero). Esta es la versión de este dispositivo; {code} tiene la otra.',
    'editor.changedMeanwhile': 'Esta reacción se cambió en otro sitio (otro dispositivo o un compañero) mientras la editabas. Tu versión se ha guardado como una reacción NUEVA marcada «(conflicto)», así no se pierde nada: compáralas y borra la que no necesites.',
    'editor.codeTaken': 'El código {code} ya lo usa otra reacción de este cuaderno.\n¿Usar {next} en su lugar?',
    'draft.recover': 'Hay cambios sin guardar en «{what}» del {date} (la app se cerró antes de guardar).\n¿Recuperarlos?',
    'reports.alreadySent': 'Ya enviaste un informe sobre esta reacción (uno por persona). Para enviar otro, borra antes el tuyo.',
    'characterization.technique': 'Técnica',
    'menu.discover': 'Descubrir',
    'discover.title': 'Descubrir',
    'discover.explanation': 'Reacciones que otros investigadores han hecho públicas para que se puedan repetir. Abre una, «Duplícala» en un cuaderno tuyo para repetirla y luego cuenta cómo te fue en «Reproducibilidad». Toca el nombre de un investigador para ver su valoración.',
    'discover.placeholder': 'Buscar: nombre, SMILES, etiqueta, investigador, institución…',
    'discover.search': 'Buscar',
    'discover.needAccount': 'Descubrir es para investigadores con cuenta: inicia sesión (Ajustes → Cuenta y sincronización).',
    'discover.count_one': '{count} reacción pública',
    'discover.count': '{count} reacciones públicas',
    'discover.none': 'No se han encontrado reacciones públicas.',
    'discover.notRepeated': 'aún sin repetir',
    'discover.noName': 'Investigador sin nombre público',
    'discover.allResearchers': '← Todos los investigadores',
    'discover.reactions_one': '{count} reacción pública',
    'discover.reactions': '{count} reacciones públicas',
    'discover.tested_one': '{count} repetida por otros',
    'discover.tested': '{count} repetidas por otros',
    'discover.success': '{percent} % de éxito',
    'discover.readOnly': 'Reacción pública de {author}: solo lectura. Para repetirla, usa «Duplicar», y luego cuenta cómo te fue en «Reproducibilidad».',
    'discover.publicNote': 'Cuaderno público: cuando esta reacción se guarde como «Terminado», aparecerá en Descubrir (con espectros y fotos, sin papers ni correos).',
    'discover.notebookLine': 'Público: sus reacciones «Terminadas» aparecen en Descubrir.',
    'profile.title': 'Perfil público',
    'profile.explanation': 'El nombre que ven otros investigadores en Descubrir y en los informes de reproducibilidad. Tu correo nunca se les muestra.',
    'profile.name': 'Nombre público (p. ej. R. Foronda)',
    'profile.institution': 'Institución (opcional, p. ej. DTU Chemistry)',
    'profile.save': 'Guardar perfil',
    'profile.saved': 'Perfil guardado.',
    'profile.missing': 'Aún no tienes nombre público: tus reacciones públicas aparecerían sin nombre.',
    'profile.nameShort': 'El nombre debe tener al menos 2 caracteres.',
    'profile.askNow': 'Este cuaderno ahora es público. Aún no tienes nombre público, así que tus reacciones aparecerían sin nombre.\n¿Rellenar tu perfil público ahora?',
    'notebookDialog.visibility': 'Visibilidad',
    'notebookDialog.private': 'Privado',
    'notebookDialog.publicOption': 'Público (en Descubrir)',
    'notebookDialog.public': 'Público',
    'notebookDialog.visibilityHelp': 'Privado: solo tú (y las personas con las que lo compartas). Público: sus reacciones marcadas como «Terminado» aparecen en Descubrir para investigadores con cuenta, con espectros y fotos, pero nunca los papers ni los correos. En un cuaderno compartido solo se publican TUS reacciones (nunca las de los demás miembros). Puedes cambiarlo cuando quieras.',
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
