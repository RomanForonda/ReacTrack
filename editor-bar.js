// =============================================================
//  ReacTrack · editor-bar.js
//  The bar at the bottom of the reaction editor:
//   [ Save ]  Unsaved changes                         [ ⋯ ]
//
//  - "⋯" opens a small menu with the other actions: Duplicate,
//    Print / PDF, Vial labels, Share reaction and Delete (in red, last).
//    What each button does is still in its own file (app.js, report.js,
//    sharing.js): here we only open and close the menu.
//  - Next to "Save", a short text says if there is something to save:
//    "Unsaved changes", "Saved ✓" or "New, not saved yet".
// =============================================================

const moreButton = document.getElementById('btn-more');
const moreMenu = document.getElementById('more-menu');

function setMoreMenu(open) {
  moreMenu.hidden = !open;
  moreButton.setAttribute('aria-expanded', String(open));
}

moreButton.addEventListener('click', () => setMoreMenu(moreMenu.hidden));

// Choosing an option closes the menu (the option's own action runs first)
moreMenu.addEventListener('click', (event) => {
  if (event.target.closest('button')) setMoreMenu(false);
});

// Tapping anywhere else, or the Esc key, also closes it
document.addEventListener('click', (event) => {
  if (!moreMenu.hidden && !event.target.closest('.more-wrapper')) setMoreMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !moreMenu.hidden) {
    setMoreMenu(false);
    moreButton.focus();
  }
});


// -------------------------------------------------------------
// "Unsaved changes" / "Saved ✓"
// -------------------------------------------------------------

const saveState = document.getElementById('save-state');
let shownSaveState = ''; // what is written now (so it is not rewritten for nothing)

function paintSaveState() {
  if (activeView !== 'view-editor' || !current) return;
  // (variables of app.js: hasUnsavedChanges, readOnly, experiments, current)
  let state = '';
  if (!readOnly) {
    if (hasUnsavedChanges) state = 'unsaved';
    else if (experiments.some(e => e.id === current.id)) state = 'saved';
    else state = 'new';
  }
  if (state + language === shownSaveState) return;
  shownSaveState = state + language;
  saveState.dataset.state = state; // the colour comes from styles.css
  saveState.textContent = state ? t('editor.state.' + state) : '';
  if (state === 'saved') saveState.prepend(icon('check')); // "(tick) Saved" (icons.js)
}

// Many places of the app mark "there are changes" (typing, adding a
// photo, drawing a structure…). Instead of calling this from each of
// them, it is checked twice per second: it costs almost nothing.
setInterval(paintSaveState, 500);
// …and straight away while typing, so it feels immediate
document.addEventListener('input', () => setTimeout(paintSaveState));
