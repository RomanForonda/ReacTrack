// =============================================================
//  ReacTrack · characterization.js
//  The "Characterization" tab: spectra and analysis files
//  (NMR, IR, MS, HPLC, ChemDraw…) attached to the reaction.
//
//  - Any file can be added. The app guesses the technique from the file
//    name (e.g. "H1_crude.mnova" → ¹H NMR); you can change it afterwards.
//  - Raw NMR data from TopSpin (Bruker) or VnmrJ (Varian/Agilent) is a
//    FOLDER, not a file. "Add folder" packs the whole folder into a .zip
//    and reads its parameters (acqus / procpar) to know the nucleus.
//  - Tapping a file downloads it with its original name, to open it with
//    its program (MestReNova, TopSpin, ChemDraw…). PDFs and images open
//    directly in the browser.
//
//  Each file is an attachment of the reaction:
//    { id, name, type, size, category: 'characterization', technique, note }
// =============================================================

// Techniques, in the order they are listed (names in i18n.js: technique.nmr1h, …)
const TECHNIQUES = [
  'nmr1h', 'nmr13c', 'nmr19f', 'nmr31p', 'nmr2d', 'nmrOther',
  'ir', 'ms', 'chromatography', 'uvvis', 'xray', 'structure', 'other',
];

// Nucleus written in the NMR parameters → technique
const NUCLEI = {
  '1H': 'nmr1h', 'H1': 'nmr1h',
  '13C': 'nmr13c', 'C13': 'nmr13c',
  '19F': 'nmr19f', 'F19': 'nmr19f',
  '31P': 'nmr31p', 'P31': 'nmr31p',
};

const characterizationList = document.getElementById('characterization-list');


// -------------------------------------------------------------
// GUESSING THE TECHNIQUE
// -------------------------------------------------------------

// Does "text" contain "word" as a separate word? Letters and numbers around
// it do not count as a separation, but "_", "-", "." and spaces do:
// hasWord('h1_crude.mnova', 'h1') → true;  hasWord('ch1ral', 'h1') → false
function hasWord(text, word) {
  return new RegExp(`(^|[^a-z0-9])${word}([^a-z0-9]|$)`).test(text);
}

// Technique from the file name. Example: "13C_product.mnova" → 'nmr13c'
function guessTechnique(fileName) {
  const name = fileName.toLowerCase();
  const extension = name.split('.').pop();

  if (['1h', 'h1', 'proton'].some(w => hasWord(name, w))) return 'nmr1h';
  if (['13c', 'c13', 'carbon'].some(w => hasWord(name, w))) return 'nmr13c';
  if (['19f', 'f19'].some(w => hasWord(name, w))) return 'nmr19f';
  if (['31p', 'p31'].some(w => hasWord(name, w))) return 'nmr31p';
  if (['cosy', 'hsqc', 'hmbc', 'hmqc', 'noesy', 'roesy', 'tocsy'].some(w => hasWord(name, w))) return 'nmr2d';
  if (['cdx', 'cdxml', 'mol', 'sdf'].includes(extension)) return 'structure';
  if (extension === 'cif') return 'xray';
  if (extension === 'spa' || ['ir', 'ftir', 'atr'].some(w => hasWord(name, w))) return 'ir';
  if (['ms', 'hrms', 'lcms', 'gcms', 'esi', 'maldi'].some(w => hasWord(name, w)) ||
      name.includes('lc-ms') || name.includes('gc-ms')) return 'ms';
  if (['hplc', 'uplc', 'gc'].some(w => hasWord(name, w))) return 'chromatography';
  if (['uv', 'uvvis'].some(w => hasWord(name, w)) || name.includes('uv-vis')) return 'uvvis';
  if (['mnova', 'jdf', 'fid'].includes(extension)) return 'nmrOther';
  return 'other';
}

// Technique of a raw NMR data folder, read from its parameter files.
//  - Bruker: "acqus" contains a line like  ##$NUC1= <1H>
//            and 2D experiments also have an "acqu2s" file.
//  - Varian/Agilent: "procpar" contains  tn ... (new line) 1 "H1"
// Returns null if the folder does not look like NMR data.
async function techniqueOfNmrFolder(files) {
  const byName = (name) => files.find(f => f.name === name);
  if (byName('acqu2s')) return 'nmr2d';

  const acqus = byName('acqus');
  if (acqus) {
    const nucleus = (await acqus.text()).match(/##\$NUC1=\s*<(\w+)>/)?.[1];
    return NUCLEI[nucleus] ?? 'nmrOther';
  }
  const procpar = byName('procpar');
  if (procpar) {
    const nucleus = (await procpar.text()).match(/(^|\n)tn [^\n]*\n1 "(\w+)"/)?.[2];
    return NUCLEI[nucleus] ?? 'nmrOther';
  }
  return null;
}


// -------------------------------------------------------------
// PACKING A FOLDER INTO A .ZIP
// A .zip is a simple format: for each file, a small "header" with its
// name and size followed by its bytes; at the end, an index of all the
// files. The files are stored without compressing them (raw NMR data
// hardly compresses anyway), which keeps this code short.
// -------------------------------------------------------------

// CRC-32: a "fingerprint" of each file that the .zip format requires,
// so programs can check the file arrived intact.
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Date in the old "MS-DOS" format that .zip uses (two 16-bit numbers)
function dosDateTime(timestamp) {
  const d = new Date(timestamp);
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return { time, date };
}

// Creates a .zip (Blob) with the files. Each one keeps its path inside the
// folder ("10/pdata/1/1r"), so the folder structure is the same when unzipped.
async function zipFiles(files) {
  const encoder = new TextEncoder();
  const parts = [];       // pieces of the .zip, in order
  const index = [];       // central index entries (at the end)
  let offset = 0;         // position (in bytes) where each file starts

  for (const file of files) {
    const name = encoder.encode(file.webkitRelativePath || file.name);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const crc = crc32(bytes);
    const { time, date } = dosDateTime(file.lastModified);

    // Header before the file's bytes (30 bytes + name)
    const header = new DataView(new ArrayBuffer(30));
    header.setUint32(0, 0x04034b50, true);   // "this is a file" signature
    header.setUint16(4, 20, true);           // zip version needed
    header.setUint16(6, 0x0800, true);       // names in UTF-8 (accents OK)
    header.setUint16(8, 0, true);            // 0 = not compressed
    header.setUint16(10, time, true);
    header.setUint16(12, date, true);
    header.setUint32(14, crc, true);
    header.setUint32(18, bytes.length, true); // stored size
    header.setUint32(22, bytes.length, true); // real size (the same)
    header.setUint16(26, name.length, true);
    parts.push(header, name, bytes);

    // Its entry in the index (46 bytes + name)
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);    // "index entry" signature
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, date, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, bytes.length, true);
    entry.setUint32(24, bytes.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);       // where the file starts
    index.push(entry, name);

    offset += 30 + name.length + bytes.length;
  }

  const indexSize = index.reduce((sum, part) => sum + part.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);        // "end of zip" signature
  end.setUint16(8, files.length, true);      // number of files
  end.setUint16(10, files.length, true);
  end.setUint32(12, indexSize, true);
  end.setUint32(16, offset, true);           // where the index starts

  return new Blob([...parts, ...index, end], { type: 'application/zip' });
}

// A chosen folder → one .zip file named after the folder, plus its technique.
async function folderToAttachment(fileList) {
  const files = [...fileList];
  const folderName = files[0].webkitRelativePath.split('/')[0];
  const zip = await zipFiles(files);
  const file = new File([zip], `${folderName}.zip`, { type: 'application/zip' });
  const technique = await techniqueOfNmrFolder(files) ?? guessTechnique(folderName);
  return { file, technique };
}


// -------------------------------------------------------------
// LIST OF FILES IN THE TAB
// -------------------------------------------------------------

// Options of the technique selector
const TECHNIQUE_OPTIONS = TECHNIQUES
  .map(code => `<option value="${code}" data-i18n="technique.${code}"></option>`)
  .join('');

// Draws the list. "urls" has the temporary address of each file (app.js).
function paintCharacterization(attachments, urls) {
  characterizationList.innerHTML = '';
  const sorted = [...attachments].sort(
    (a, b) => TECHNIQUES.indexOf(a.technique) - TECHNIQUES.indexOf(b.technique));

  for (const attachment of sorted) {
    const item = create('li', 'spectrum');
    item.dataset.id = attachment.id;

    // Technique selector (our own HTML: safe)
    const technique = create('select', 'spectrum-technique');
    technique.innerHTML = TECHNIQUE_OPTIONS;
    translatePage(technique);
    technique.value = attachment.technique ?? 'other';
    technique.setAttribute('aria-label', t('characterization.technique')); // for screen readers

    // File name: downloads it (or opens it, if the browser can show it)
    const link = create('a', 'attachment-name', attachment.name);
    if (urls.has(attachment.id)) {
      link.href = urls.get(attachment.id);
      const canBeShown = /^(application\/pdf|image\/)/.test(attachment.type);
      if (canBeShown) {
        link.target = '_blank';
      } else {
        link.download = attachment.name; // saves it with its original name
      }
    } else {
      link.textContent += t('attachments.notOnDevice');
    }

    const note = create('input', 'spectrum-note');
    note.value = attachment.note ?? '';
    note.placeholder = t('characterization.notePlaceholder');
    note.setAttribute('aria-label', note.placeholder);

    const top = create('div', 'spectrum-top');
    top.append(technique, createRemoveAttachmentButton(attachment.id));
    const file = create('div', 'spectrum-file');
    file.append(link, create('span', 'muted', formatSize(attachment.size)));
    item.append(top, file, note);
    characterizationList.append(item);
  }
}

// Changing the technique or the note → save it in the attachment
characterizationList.addEventListener('change', (event) => {
  const id = event.target.closest('.spectrum').dataset.id;
  const attachment = current.attachments.find(a => a.id === id);
  if (event.target.classList.contains('spectrum-technique')) attachment.technique = event.target.value;
  if (event.target.classList.contains('spectrum-note')) attachment.note = event.target.value.trim();
  hasUnsavedChanges = true;
});

// "+ Add files": each file with the technique guessed from its name
document.getElementById('input-characterization').addEventListener('change', (event) => {
  addAttachments(event.target.files, 'characterization',
    file => ({ technique: guessTechnique(file.name), note: '' }));
  event.target.value = ''; // allows choosing the same file again
});

// "+ Add folder": the whole folder as one .zip
const folderInput = document.getElementById('input-characterization-folder');
folderInput.addEventListener('change', async (event) => {
  if (event.target.files.length === 0) return;
  const label = folderInput.closest('label');
  label.classList.add('busy'); // greyed out while packing
  try {
    const { file, technique } = await folderToAttachment(event.target.files);
    addAttachments([file], 'characterization', () => ({ technique, note: '' }));
  } catch (error) {
    alert(t('characterization.folderError', { error: error.message }));
  } finally {
    label.classList.remove('busy');
    event.target.value = '';
  }
});

// Phones and tablets cannot choose folders: hide that button there
if (matchMedia('(pointer: coarse)').matches) {
  folderInput.closest('label').hidden = true;
}
