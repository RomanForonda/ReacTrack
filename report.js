// =============================================================
//  ReacTrack · report.js
//  Things to PRINT (or save as PDF from the print window):
//   - one reaction, complete ("Print / PDF" in the editor)
//   - the Supporting Information of several reactions (search view)
//   - vial labels with a QR code that opens the reaction
//  And the SI as a document for Word.
//
//  How printing works: the content is built in #print-area (outside the
//  screen) and styles.css (@media print) prints only that area.
//  In the print window choose "Save as PDF" to get a PDF file.
// =============================================================

const printArea = document.getElementById('print-area');

// Text safe to put inside HTML ("<" → "&lt;"…), for the Word document
function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"]/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
}

// A titled block of the report; empty texts are not shown
function reportBlock(title, text) {
  if (!text) return null;
  const block = create('section', 'report-block');
  block.append(create('h3', '', title), create('p', 'report-text', text));
  return block;
}

// Conditions in one line: "0 °C → r.t., 16 h, N₂, 0.2 M"
function conditionsText(exp) {
  return [
    exp.reactionType, // the kind of reaction: "Suzuki coupling" (reactions.js)
    exp.temperature,
    exp.time ? `${exp.time} ${t('unit.' + (exp.timeUnit || 'h'))}` : '',
    ATMOSPHERE_LABELS[exp.atmosphere] ?? '',
  ].filter(Boolean).join(', ');
}

// Static table of the compounds of a reaction.
// With the setting "Show hazard pictograms" on (safety.js), an extra GHS column.
function componentsTable(exp) {
  const components = exp.components ?? [];
  if (components.length === 0) return null;
  const withGhs = showGhs();
  // The purity column is only printed if some compound is not pure: in a
  // normal reaction the table stays as narrow as before.
  const withPurity = components.some(c => purityFactor(c) < 1); // (components.js)
  const table = create('table', 'report-table');
  const header = create('tr');
  for (const key of ['components.compound', 'components.role']) header.append(create('th', '', t(key)));
  for (const text of ['MW', ...(withPurity ? ['%'] : []), 'mg', 'mmol', 'eq', 'mL']) {
    // class "number" on the title too: right-aligned above its values
    header.append(create('th', 'number', text));
  }
  if (withGhs) header.append(create('th', '', 'GHS'));
  table.append(header);
  for (const c of components) {
    const row = create('tr');
    const nameCell = create('td', '', c.name || c.smiles);
    // Products: yield and theoretical mass below the name, as in the
    // editor ("Yield 86.8 % · theor. 168.2 mg")
    if (c.role === 'product') {
      const yieldPercent = componentYield(c); // (components.js)
      const theory = theoreticalMass(c, parseFloat(exp.scale));
      const texts = [];
      if (Number.isFinite(yieldPercent)) texts.push(t('components.yield', { value: yieldPercent.toFixed(1) }));
      if (Number.isFinite(theory)) texts.push(t('components.theory', { value: formatNumber(theory, 1) }));
      if (texts.length) nameCell.append(create('div', 'report-yield', texts.join(' · ')));
    }
    row.append(nameCell, create('td', '', t('role.' + c.role)));
    const purity = purityFactor(c) < 1 ? c.purity : '';
    for (const value of [c.mw, ...(withPurity ? [purity] : []), c.mass, c.mmol, c.equiv, c.volume]) {
      row.append(create('td', 'number', value));
    }
    if (withGhs) {
      const cell = create('td', 'report-ghs');
      for (const code of c.ghs?.pictograms ?? []) cell.append(createPictogram(code)); // (components.js)
      row.append(cell);
    }
    table.append(row);
  }
  return table;
}

// "Reaction hazards:" with the pictograms of all the compounds together
// (nothing if the setting is off or no compound has hazards)
function hazardsBlock(exp) {
  if (!showGhs()) return null;
  const codes = new Set((exp.components ?? []).flatMap(c => c.ghs?.pictograms ?? []));
  if (codes.size === 0) return null;
  const block = create('p', 'hazard-summary report-hazards');
  block.append(create('strong', '', t('components.hazards')));
  for (const code of [...codes].sort()) {
    const item = create('span', 'hazard');
    item.append(createPictogram(code), t('ghs.' + code));
    block.append(item);
  }
  return block;
}

// One reaction as a report. "complete" = everything (Print / PDF);
// otherwise only what goes in a Supporting Information.
function reactionReport(exp, complete) {
  const article = create('article', 'report');
  article.append(create('h2', '', `${exp.code} — ${exp.title || t('card.untitled')}`));

  if (complete) {
    const meta = [
      findNotebook(exp.notebookId)?.name, exp.date, t('status.' + exp.status),
      exp.tags, exp.closed ? t('closed.readOnly', { date: formatDateTime(exp.closed) }) : '',
    ].filter(Boolean).join(' · ');
    article.append(create('p', 'muted', meta));
  }

  const scheme = create('div', 'scheme report-scheme');
  scheme.dataset.experimentId = exp.id; // drawn after it is on the page
  article.append(scheme);

  const parts = complete
    ? [
        componentsTable(exp),
        hazardsBlock(exp),
        reportBlock(t('conditions.title'), [conditionsText(exp), exp.scale ? `${t('components.scale')}: ${exp.scale}` : '']
          .filter(Boolean).join(' · ')),
        reportBlock(t('procedure.title'), exp.procedure),
        reportBlock(t('purification.title'), [exp.purification ? t('purification.' + exp.purification) : '',
          exp.purificationDetails].filter(Boolean).join(': ')),
        reportBlock(t('notes.title'), exp.notes),
        reportBlock(t('characterization.dataTitle'), exp.characterizationData),
        reportBlock(t('characterization.filesTitle'), (exp.attachments ?? [])
          .filter(a => a.category === 'characterization')
          .map(a => `${t('technique.' + a.technique)}: ${a.name}${a.note ? ` (${a.note})` : ''}`).join('\n')),
        reportBlock(t('report.history'), (exp.history ?? [])
          .map(h => `${formatDateTime(h.date)} · ${t('history.' + h.action, { status: t('status.' + h.status) })}`).join('\n')),
      ]
    : [
        reportBlock(t('procedure.title'), exp.procedure),
        reportBlock(t('purification.title'), exp.purificationDetails),
        reportBlock(t('characterization.dataTitle'), exp.characterizationData),
      ];
  article.append(...parts.filter(Boolean));
  return article;
}

// Puts the content in the print area, draws the schemes and opens the print window.
// "async": it waits for the pictures (GHS pictograms) to be loaded, or
// they could be missing on the paper.
async function printContent(elements, documentTitle, experimentsById) {
  printArea.innerHTML = '';
  printArea.append(...elements);
  for (const scheme of printArea.querySelectorAll('.report-scheme')) {
    const drawn = buildScheme(scheme, experimentsById.get(scheme.dataset.experimentId));
    if (!drawn) scheme.remove();
  }
  const images = [...printArea.querySelectorAll('img')].filter(image => !image.complete);
  await Promise.all(images.map(image => new Promise(done => {
    image.addEventListener('load', done, { once: true });
    image.addEventListener('error', done, { once: true });
    setTimeout(done, 3000); // never wait more than 3 seconds
  })));
  const previousTitle = document.title;
  document.title = documentTitle; // suggested name of the PDF file
  window.addEventListener('afterprint', () => {
    document.title = previousTitle;
    printArea.innerHTML = '';
  }, { once: true });
  window.print();
}

// "Print / PDF" in the editor: the open reaction, complete
document.getElementById('btn-print').addEventListener('click', () => {
  const exp = currentAsShown();
  printContent([reactionReport(exp, true)], exp.code, new Map([[exp.id, exp]]));
});

// SI of the reactions found in the search (oldest first, as in a paper)
function siExperiments() {
  return [...lastSearchResults].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
}

document.getElementById('btn-si-pdf').addEventListener('click', () => {
  const list = siExperiments();
  const title = create('h1', '', t('si.title'));
  printContent([title, ...list.map(exp => reactionReport(exp, false))],
    `SI-${today()}`, new Map(list.map(exp => [exp.id, exp])));
});

// SI for Word: an HTML document saved as .doc, which Word opens and can save as .docx.
// Only text (the schemes are better made in ChemDraw for a publication).
document.getElementById('btn-si-word').addEventListener('click', () => {
  const sections = siExperiments().map(exp => {
    const paragraphs = [exp.procedure, exp.purificationDetails, exp.characterizationData]
      .filter(Boolean)
      .map(text => `<p>${escapeHtml(text).replace(/\n/g, '<br>')}</p>`)
      .join('');
    return `<h2>${escapeHtml(exp.code)} — ${escapeHtml(exp.title)}</h2>${paragraphs}`;
  }).join('');
  const html = `<html><head><meta charset="utf-8"><title>${escapeHtml(t('si.title'))}</title>
    <style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt} h2{font-size:13pt}</style></head>
    <body><h1>${escapeHtml(t('si.title'))}</h1>${sections}</body></html>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([html], { type: 'application/msword' }));
  link.download = `reactrack-SI-${today()}.doc`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
});


// -------------------------------------------------------------
// VIAL LABELS
// -------------------------------------------------------------

// Address that opens this reaction in the app (used by the QR code)
function experimentLink(id) {
  return `${location.href.split('#')[0]}#exp=${id}`;
}

// QR code as SVG (lib/qrcode.js, MIT licence, by Kazuhiko Arase)
function qrSvg(text) {
  const qr = qrcode(0, 'M'); // 0 = size chosen automatically; M = medium error correction
  qr.addData(text);
  qr.make();
  return qr.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
}

// One label: QR on the left; code, compound, structure and data on the right
function createLabel(exp) {
  const product = (exp.components ?? []).find(c => c.role === 'product');
  const label = create('div', 'vial-label');
  const qr = create('div', 'label-qr');
  qr.innerHTML = qrSvg(experimentLink(exp.id)); // SVG made by the library: safe
  const info = create('div', 'label-info');
  info.append(create('strong', '', exp.code), create('div', 'label-name', product?.name || exp.title || ''));
  if (product?.smiles) {
    const molecule = drawMolecule(product.smiles);
    if (molecule) {
      const box = create('div', 'label-structure');
      box.append(molecule.svg);
      info.append(box);
    }
  }
  const yieldPercent = product ? componentYield(product) : NaN;
  info.append(create('div', 'label-data', [
    exp.date,
    product?.mass ? `${product.mass} mg` : '',
    Number.isFinite(yieldPercent) ? `${yieldPercent.toFixed(0)} %` : '',
    findNotebook(exp.notebookId)?.name,
  ].filter(Boolean).join(' · ')));
  label.append(qr, info);
  return label;
}

document.getElementById('btn-labels').addEventListener('click', () => {
  const answer = prompt(t('labels.howMany'), '4');
  const copies = parseInt(answer, 10);
  if (!(copies > 0)) return;
  const exp = currentAsShown();
  const sheet = create('div', 'label-sheet');
  for (let i = 0; i < Math.min(copies, 60); i++) sheet.append(createLabel(exp));
  printArea.innerHTML = '';
  printArea.append(sheet);
  for (const svg of sheet.querySelectorAll('.label-structure svg')) trimMolecule(svg);
  printContent([sheet], `${exp.code}-labels`, new Map());
});
