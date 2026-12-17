// =============================================================
//  ReacTrack · config.js
//  Settings of the CLOUD SYNC (accounts and sync between devices).
//
//  Sync uses Supabase (https://supabase.com), a free cloud database.
//  While these two values are empty, the app works exactly as before,
//  only on this device. To turn sync on, follow "Cloud sync" in README.md
//  and paste here the two values of YOUR Supabase project
//  (Project Settings → API):
//
//   - url:     "Project URL", like https://abcdefghijkl.supabase.co
//   - anonKey: the "anon public" key (a long text starting with "eyJ…"
//              or "sb_publishable_…")
//
//  The anon key is designed to be public (it can be in a public GitHub
//  repository): what protects your data are the security rules in
//  supabase-setup.sql, which only let each user see their own data.
//  NEVER paste here the "service_role" / "secret" key.
// =============================================================

// Version of the app. It is shown in ⚙️ Settings and travels with every
// message sent with the "Send feedback" button, so a problem can be
// placed in the right version. Change it when you publish a new version
// (and the VERSION of sw.js too).
const APP_VERSION = 'v0.22';

const SYNC_CONFIG = {
  url: 'https://ugbbdtnytynhrqqxwwvl.supabase.co', // (if you change it, change it also in the security line of index.html)
  anonKey: 'sb_publishable_tV1_UxxRMQk3RUSD-TwrWQ_nNZgX9Fs',
};

// CAPTCHA against robots (v0.22, captcha.js). Empty = switched off.
// To switch it on, follow "Captcha" in README.md: the SITE key of
// Cloudflare Turnstile goes here (it is public, like the anon key), and
// its SECRET key goes ONLY into Supabase, never here.
const CAPTCHA_CONFIG = {
  siteKey: '0x4AAAAAAG0Q7c73_1bZir-T',
};
