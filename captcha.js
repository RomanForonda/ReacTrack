// =============================================================
//  ReacTrack · captcha.js   (v0.22)
//  A CAPTCHA against robots that create accounts or try passwords.
//
//  It uses Cloudflare TURNSTILE: free, without puzzles of traffic lights,
//  and most people do not even see it (it checks the browser in the
//  background and only asks for a tick when it has doubts).
//  Supabase understands it directly: the token Turnstile gives is sent
//  with "Sign in" and "Create account", and Supabase checks it with
//  Cloudflare before letting anybody in.
//
//  HOW TO SWITCH IT ON (once; "Captcha" in README.md, step by step):
//   1. Cloudflare → Turnstile → Add widget: domain romanforonda.github.io
//      → it gives a "site key" (public) and a "secret key".
//   2. Supabase → Authentication → Attack Protection → Captcha:
//      provider Turnstile, paste the SECRET key.
//   3. Paste the SITE key in config.js (CAPTCHA_CONFIG.siteKey).
//  Steps 2 and 3 go together: with only one of them, nobody can sign in.
//  (README.md, steps 11 and 12)
//
//  While siteKey is empty, nothing changes: no captcha, nothing loaded.
// =============================================================

const CAPTCHA_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const captchaOn = () => Boolean(typeof CAPTCHA_CONFIG !== 'undefined' && CAPTCHA_CONFIG.siteKey);

let captchaToken = null;    // the "I am a person" ticket (it can be used only once)
let captchaWidget = null;   // the box drawn by Turnstile
let captchaLoading = null;  // the script, while it downloads

// The script of Cloudflare is downloaded only when it is needed (the
// first time the panel "Sign in" is shown), never for people with an
// account or without sync.
function loadCaptchaScript() {
  if (window.turnstile) return Promise.resolve();
  if (!captchaLoading) {
    captchaLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = CAPTCHA_SCRIPT;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        captchaLoading = null; // another try next time
        reject(new Error('captcha'));
      };
      document.head.append(script);
    });
  }
  return captchaLoading;
}

// Draws the captcha inside "box" (an empty element of the panel)
async function showCaptcha(box) {
  if (!captchaOn()) return;
  box.hidden = false;
  try {
    await loadCaptchaScript();
  } catch (error) {
    box.textContent = t('captcha.offline');
    return;
  }
  if (!box.isConnected) return; // the panel was redrawn meanwhile
  // The panel is redrawn often: the box of before is no longer on the page
  if (captchaWidget !== null) {
    try { window.turnstile.remove(captchaWidget); } catch (error) { /* already gone */ }
  }
  captchaToken = null;
  captchaWidget = window.turnstile.render(box, {
    sitekey: CAPTCHA_CONFIG.siteKey,
    language: language,                       // (i18n.js) 'es' or 'en'
    theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
    appearance: 'interaction-only',           // invisible unless it has doubts
    callback: (token) => { captchaToken = token; },
    'expired-callback': () => { captchaToken = null; },
    'error-callback': () => { captchaToken = null; },
  });
}

// What is added to the sign-in / sign-up of Supabase:
//   { captchaToken: '…' }, or {} when the captcha is off.
// It throws a readable error when the check is not finished yet.
function captchaOptions() {
  if (!captchaOn()) return {};
  if (!captchaToken) throw new Error(t('captcha.wait'));
  return { captchaToken };
}

// A ticket is valid only once: after each attempt, a new one is asked for
function resetCaptcha() {
  captchaToken = null;
  if (window.turnstile && captchaWidget !== null) {
    try { window.turnstile.reset(captchaWidget); } catch (error) { /* already gone */ }
  }
}
