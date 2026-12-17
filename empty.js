// =============================================================
//  ReacTrack · empty.js
//  EMPTY SCREENS: what somebody sees the first time, when a list has
//  nothing in it yet.
//
//  Before, an empty list showed one grey line ("This notebook has no
//  reactions yet"). That tells you what is NOT there, but not what to do
//  about it. Each empty screen here has the same three parts:
//
//      (icon)
//      Title: what this place is for
//      One or two lines: what you can do, in plain words
//      [ A button that does it ]
//
//  WHERE THEY ARE: the <div class="empty-state"> of index.html, each one
//  with its id. This file fills them in; the texts are in i18n.js
//  (empty.<name>Title, empty.<name>Text, empty.<name>Button).
//
//  TO ADD ONE: put a <div class="empty-state" id="x-empty"></div> where
//  it belongs, write its three texts in i18n.js, and add a line to
//  EMPTY_STATES below. Whoever shows or hides it is whoever paints that
//  list (app.js, inventory.js, search.js…), with "hidden".
// =============================================================

const EMPTY_STATES = [
  // An empty notebook (view 1)
  {
    id: 'empty-message', icon: 'pencil', name: 'notebook',
    action: () => document.querySelector('.new-reaction').click(), // (app.js)
  },
  // Nothing matches the filters of the notebook
  {
    id: 'no-matches', icon: 'search', name: 'noMatches',
    action: () => {
      document.getElementById('notebook-filter-status').value = '';
      document.getElementById('notebook-filter-tag').value = '';
      paintNotebook(); // (app.js)
    },
  },
  // The search, before anything has been typed
  { id: 'search-empty', icon: 'search', name: 'search', action: null },
  // The inventory, empty
  {
    id: 'inventory-empty', icon: 'pin', name: 'inventory',
    action: () => document.getElementById('btn-new-inventory').click(),
  },
  // Nothing in the inventory matches the filters
  {
    id: 'inventory-no-matches', icon: 'search', name: 'inventoryNoMatches',
    action: () => clearInventoryFilters(), // (inventory.js)
  },
];

// Draws (or draws again, after a change of language) all the empty screens.
function paintEmptyStates() {
  for (const state of EMPTY_STATES) {
    const box = document.getElementById(state.id);
    if (!box) continue;
    box.innerHTML = '';
    box.className = 'empty-state';

    const drawing = icon(state.icon); // (icons.js)
    drawing.classList.add('empty-state-icon');
    box.append(drawing);
    box.append(create('h3', '', t(`empty.${state.name}Title`)));         // (app.js)
    box.append(create('p', 'muted', t(`empty.${state.name}Text`)));

    if (state.action) {
      const button = create('button', 'btn-primary', t(`empty.${state.name}Button`));
      button.type = 'button';
      button.addEventListener('click', state.action);
      box.append(button);
    }
  }
}
