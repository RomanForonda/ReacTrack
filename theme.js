// =============================================================
//  ReacTrack · theme.js
//  Light / dark appearance.
//
//  'auto'  → follows the device setting (dark at night on many phones)
//  'light' → always light
//  'dark'  → always dark
//  It works by putting data-theme="light" or "dark" on <html>; the colours
//  of each theme are in styles.css (the --color-… variables).
// =============================================================

const THEME_KEY = 'reactrack-theme';
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
let theme = localStorage.getItem(THEME_KEY) ?? 'auto';

function applyTheme() {
  const dark = theme === 'dark' || (theme === 'auto' && darkQuery.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  // Colour of the phone's status bar
  document.querySelector('meta[name="theme-color"]').content = dark ? '#1b1d22' : '#ffffff';
}

const themeSelect = document.getElementById('theme-select');
themeSelect.value = theme;
themeSelect.addEventListener('change', () => {
  theme = themeSelect.value;
  localStorage.setItem(THEME_KEY, theme);
  applyTheme();
});
darkQuery.addEventListener('change', applyTheme); // the device changed day/night mode
applyTheme();
