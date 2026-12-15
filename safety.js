// =============================================================
//  ReacTrack · safety.js
//  SETTING "Show hazard pictograms (GHS)" (in ⚙️ Settings).
//
//  On (the default): the pictograms are shown in the compounds table,
//  in the "Reaction hazards" summary and in the printed report.
//  Off: they are hidden EVERYWHERE in the app and in the report.
//
//  How it works:
//   - On screen: the class "hide-ghs" on <html> hides them (styles.css).
//   - In the report: report.js asks showGhs() before adding them.
//  The safety data itself is still saved with each compound: turning
//  the setting on again shows everything again.
// =============================================================

const SHOW_GHS_KEY = 'reactrack-show-ghs';

// true = show the pictograms. Not saved yet → true.
function showGhs() {
  return localStorage.getItem(SHOW_GHS_KEY) !== 'no';
}

function applyGhsSetting() {
  document.documentElement.classList.toggle('hide-ghs', !showGhs());
}

const ghsSwitch = document.getElementById('setting-show-ghs');
ghsSwitch.checked = showGhs();
ghsSwitch.addEventListener('change', () => {
  localStorage.setItem(SHOW_GHS_KEY, ghsSwitch.checked ? 'yes' : 'no');
  applyGhsSetting();
});

applyGhsSetting();
