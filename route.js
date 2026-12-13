// =============================================================
//  ReacTrack · route.js
//  SYNTHETIC ROUTE: links between reactions.
//
//  Two reactions are linked when a PRODUCT of one is a REACTANT of the
//  other. The same compound is recognized by (in this order):
//    1. the same PubChem CID,
//    2. the same SMILES text,
//    3. the same name (ignoring capitals and accents).
//  The safest way to link them is the button "Use product in a new
//  reaction", which copies the product exactly.
// =============================================================

const routeBox = document.getElementById('route-box');
const routeDialog = document.getElementById('route-dialog');
const routeSteps = document.getElementById('route-steps');

// Are a and b the same compound?
function sameCompound(a, b) {
  if (a.cid && b.cid) return String(a.cid) === String(b.cid);
  if (a.smiles && b.smiles && a.smiles === b.smiles) return true;
  return Boolean(a.name) && normalize(a.name) === normalize(b.name);
}

const withRole = (exp, role) =>
  (exp.components ?? []).filter(c => c.role === role && (c.name || c.smiles));

// Does a product of "before" appear as a reactant of "after"?
function isLinked(before, after) {
  return withRole(before, 'product').some(p => withRole(after, 'reactant').some(r => sameCompound(p, r)));
}

// The reaction open in the editor, as it is in the form right now
function currentAsShown() {
  return { ...current, ...readForm() };
}

// All reactions, with the open one in its current (maybe unsaved) state
function allWithCurrent(exp) {
  return [...experiments.filter(e => e.id !== exp.id), exp];
}

function previousSteps(exp) {
  return experiments.filter(other => other.id !== exp.id && isLinked(other, exp));
}

function nextSteps(exp) {
  return experiments.filter(other => other.id !== exp.id && isLinked(exp, other));
}

// Opens another reaction (asking first if there are unsaved changes)
function openOtherReaction(exp) {
  if (hasUnsavedChanges && !confirm(t('editor.confirmLeave'))) return;
  openEditor(structuredClone(exp));
}

// A small button with the code and title of a reaction
function createReactionChip(exp, arrow) {
  const chip = create('button', 'chip', `${arrow} ${exp.code} · ${exp.title || t('card.untitled')}`);
  chip.type = 'button';
  chip.addEventListener('click', () => openOtherReaction(exp));
  return chip;
}

// Draws the route box below the scheme of the editor.
function paintRoute() {
  const exp = currentAsShown();
  const previous = previousSteps(exp);
  const next = nextSteps(exp);
  const products = withRole(exp, 'product');
  routeBox.innerHTML = '';

  if (previous.length) {
    const line = create('div', 'route-line');
    line.append(create('span', 'muted', t('route.comesFrom')), ...previous.map(e => createReactionChip(e, '←')));
    routeBox.append(line);
  }
  if (next.length) {
    const line = create('div', 'route-line');
    line.append(create('span', 'muted', t('route.usedIn')), ...next.map(e => createReactionChip(e, '→')));
    routeBox.append(line);
  }

  const buttons = create('div', 'actions-row');
  if (products.length) {
    const useButton = create('button', 'btn-small', t('route.useProduct'));
    useButton.type = 'button';
    useButton.addEventListener('click', useProductInNewReaction);
    buttons.append(useButton);
  }
  if (previous.length || next.length) {
    const routeButton = create('button', 'btn-small', t('route.viewRoute'));
    routeButton.type = 'button';
    routeButton.addEventListener('click', showFullRoute);
    buttons.append(routeButton);
  }
  if (buttons.children.length) routeBox.append(buttons);
}

// New reaction whose starting material (1 eq) is the product of this one.
// The scale is the mmol of product obtained, if known.
function useProductInNewReaction() {
  if (hasUnsavedChanges && !confirm(t('editor.confirmLeave'))) return;
  const exp = currentAsShown();
  const product = withRole(exp, 'product')[0];
  // Same notebook, unless I am only a reader there (sharing.js)
  let notebook = findNotebook(exp.notebookId) ?? currentNotebook();
  if (!canCreateIn(notebook.id)) notebook = notebooks.find(n => canCreateIn(n.id));
  if (!notebook) {
    alert(t('share.readerCannotCreate'));
    return;
  }
  openEditor({
    id: newId(),
    notebookId: notebook.id,
    code: nextCode(notebook),
    date: today(),
    status: 'planned',
    scale: product.mmol || '',
    // The product becomes the limiting reagent, with the mmol that were obtained
    components: [{
      role: 'reactant', name: product.name, smiles: product.smiles, cid: product.cid,
      formula: product.formula, mw: product.mw, equiv: '1', mmol: product.mmol || '',
      source: product.mmol ? 'mmol' : 'equiv', limiting: true, ghs: product.ghs,
    }],
    notes: t('route.fromProduct', { code: exp.code }),
    attachments: [],
    created: new Date().toISOString(),
  });
  hasUnsavedChanges = true; // the new reaction is not saved yet
}

// Window with the whole route: every reaction linked to this one, before
// and after, grouped by step (Step 1 = the first reaction of the route).
function showFullRoute() {
  const start = currentAsShown();
  const all = allWithCurrent(start);
  const level = new Map([[start.id, 0]]); // id → position in the route
  const pending = [start];
  while (pending.length) {
    const exp = pending.shift();
    for (const other of all) {
      if (level.has(other.id)) continue; // already visited
      if (isLinked(other, exp)) level.set(other.id, level.get(exp.id) - 1);
      else if (isLinked(exp, other)) level.set(other.id, level.get(exp.id) + 1);
      else continue;
      pending.push(other);
    }
  }

  const first = Math.min(...level.values());
  const steps = new Map(); // step number → reactions
  for (const exp of all.filter(e => level.has(e.id))) {
    const step = level.get(exp.id) - first + 1;
    if (!steps.has(step)) steps.set(step, []);
    steps.get(step).push(exp);
  }

  routeSteps.innerHTML = '';
  routeDialog.showModal(); // visible before drawing the schemes
  for (const step of [...steps.keys()].sort((a, b) => a - b)) {
    routeSteps.append(create('h3', 'route-step-title', t('route.step', { step })));
    const list = create('ul', 'card-list');
    for (const exp of steps.get(step)) {
      const card = createExperimentCard(exp, true);
      if (exp.id === start.id) card.classList.add('card-current');
      list.append(card);
    }
    routeSteps.append(list);
  }
}

// Tapping a reaction of the route: ask about unsaved changes, close the window
// (this listener runs before the card's own one: "true" = capture phase)
routeSteps.addEventListener('click', (event) => {
  const card = event.target.closest('.card');
  if (!card) return;
  if (card.classList.contains('card-current') ||
      (hasUnsavedChanges && !confirm(t('editor.confirmLeave')))) {
    event.stopPropagation(); // do not open it
    if (card.classList.contains('card-current')) routeDialog.close();
    return;
  }
  routeDialog.close();
}, true);

document.getElementById('btn-close-route').addEventListener('click', () => routeDialog.close());
