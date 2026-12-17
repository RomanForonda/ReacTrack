// =============================================================
//  ReacTrack · privacy.js   (v0.22)
//  Shows the privacy policy (privacy.html) in ONE language:
//   1. the one in the address: privacy.html?lang=es
//   2. or the one chosen in the app on this device
//   3. or the one of the browser
// =============================================================

(() => {
  const asked = new URLSearchParams(location.search).get('lang');
  const saved = localStorage.getItem('reactrack-language');
  const browser = (navigator.language || 'en').slice(0, 2);
  const chosen = [asked, saved, browser].find(code => code === 'es' || code === 'en') ?? 'en';

  for (const article of document.querySelectorAll('article[data-language]')) {
    article.hidden = article.dataset.language !== chosen;
  }
  document.documentElement.lang = chosen;
  document.title = chosen === 'es' ? 'ReacTrack · Política de privacidad' : 'ReacTrack · Privacy policy';
})();
