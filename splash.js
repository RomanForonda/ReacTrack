// =============================================================
//  ReacTrack · splash.js
//  WELCOME SCREEN: when the app opens, the logo appears with a short
//  message ("Welcome back" or, the first time, "Welcome to ReacTrack")
//  and then fades away on its own.
//
//  Rules it follows:
//   - It lasts about one and a half seconds. Tapping it closes it at once.
//   - It never blocks the app: the app loads behind it, and if anything
//     goes wrong the screen is removed anyway.
//   - Not shown again if the app was opened a few minutes ago (coming back
//     from the camera or from another app does not start the show again).
//   - If the person asked their phone for "less movement" (reduced motion),
//     the logo is shown without any animation.
//   - It can be switched off in ⚙️ Settings.
//
//  The drawing is in index.html (<div id="splash">) and the movement
//  in styles.css (the "splash-*" rules).
// =============================================================

const SPLASH_KEY = 'reactrack-splash';       // 'no' = switched off in Settings
const SPLASH_LAST_KEY = 'reactrack-splash-last'; // when it was last shown
const SPLASH_SEEN_KEY = 'reactrack-splash-seen'; // has the app been opened before?
const SPLASH_TIME = 1600;                    // ms on screen
const SPLASH_AGAIN_AFTER = 10 * 60 * 1000;   // 10 minutes

function splashEnabled() {
  return localStorage.getItem(SPLASH_KEY) !== 'no';
}

// Was it shown a moment ago? (the app comes back from the background)
function splashShownRecently() {
  const last = Number(localStorage.getItem(SPLASH_LAST_KEY) || 0);
  return Date.now() - last < SPLASH_AGAIN_AFTER;
}

const splash = document.getElementById('splash');

// The screen starts VISIBLE in index.html (so it is seen from the very
// first moment, with no blink of the app behind). This takes it away:
// fading out, or at once when it is switched off.
function hideSplash(atOnce = false) {
  if (!splash || splash.hidden) return;
  if (atOnce) {
    splash.hidden = true;
    return;
  }
  splash.classList.add('splash-leaving'); // fades out (styles.css)
  setTimeout(() => { splash.hidden = true; }, 400);
}

function showSplash() {
  if (!splash) return;
  // The very first time, a longer welcome ("Welcome to ReacTrack")
  if (!localStorage.getItem(SPLASH_SEEN_KEY)) {
    document.getElementById('splash-message').textContent = t('splash.welcomeFirst');
  }
  localStorage.setItem(SPLASH_SEEN_KEY, 'yes');
  localStorage.setItem(SPLASH_LAST_KEY, String(Date.now()));

  // "Less movement" switched on in the phone: no animation, less time
  const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  splash.classList.toggle('splash-calm', Boolean(calm));
  setTimeout(hideSplash, calm ? 900 : SPLASH_TIME);
}

// Tapping or pressing a key closes it straight away
splash?.addEventListener('click', () => hideSplash());
window.addEventListener('keydown', () => hideSplash(), { once: true });

// The switch in ⚙️ Settings
const splashSwitch = document.getElementById('setting-splash');
if (splashSwitch) {
  splashSwitch.checked = splashEnabled();
  splashSwitch.addEventListener('change', () => {
    localStorage.setItem(SPLASH_KEY, splashSwitch.checked ? 'yes' : 'no');
  });
}

// Start (app.js calls this once everything is loaded)
function startSplash() {
  if (!splashEnabled() || splashShownRecently()) {
    hideSplash(true); // straight away: the app is already there behind it
    return;
  }
  showSplash();
}
