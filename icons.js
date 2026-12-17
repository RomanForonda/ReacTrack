// =============================================================
//  ReacTrack · icons.js
//  The small ICONS of the app, all in the same style: thin lines, no
//  fill, round ends (like the cloud, the pencil or the Discover globe).
//  They are used instead of emojis (🕒 👥 🌐 💬 ✔ ✖ ✕ ✎), which look
//  different on every phone and do not match the rest of the design.
//
//  How to use them:
//   - In JavaScript:  button.append(icon('close'))
//                     withIcon('users', 'Shared · 3 people')  → icon + text
//   - In an HTML text written by us:  `<button>${iconHtml('pencil')}</button>`
//   - In index.html: copy the <svg class="icon"> of another button.
//  The drawing of each icon is a "path" on a 24 × 24 grid (most of them
//  come from the Lucide icon set, ISC licence). To add one, add its path
//  to ICON_PATHS.
// =============================================================

const ICON_PATHS = {
  pencil:  'M12 20h8 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',          // draw / new
  close:   'M6 6l12 12 M18 6L6 18',                                       // remove ✕
  clock:   'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18z M12 7v5l3 2',            // insert time
  users:   'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 1 0 8a4 4 0 1 1 0-8z ' +
           'M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',          // shared notebook
  globe:   'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18z M3 12h18 ' +
           'M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9 M12 3c-2.5 2.6-3.8 5.6-3.8 9s1.3 6.4 3.8 9', // public
  message: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z', // comments
  check:   'M20 6L9 17l-5-5',                     // it worked / saved / confirmed domain
  partial: 'M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0',   // partly (a wave "~")
  cross:   'M6 6l12 12 M18 6L6 18',               // it did not work
  pin:     'M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z M12 7a3 3 0 1 1 0 6a3 3 0 1 1 0-6z', // place (inventory)
  search:  'M11 4a7 7 0 1 1 0 14a7 7 0 1 1 0-14z M20 20l-4-4',            // search / empty screens
  flag:    'M4 22V4 M4 4h12l-2 4 2 4H4',                                  // report content (moderation.js)
};

// The SVG of an icon as HTML text (only for templates written by us)
function iconHtml(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[name]}"/></svg>`;
}

// The SVG of an icon as an element, ready to append
function icon(name, className = '') {
  const box = document.createElement('span');
  box.innerHTML = iconHtml(name, className); // our own HTML: safe
  return box.firstElementChild;
}

// An icon followed by a text, together: e.g. withIcon('users', 'Shared')
function withIcon(name, text, className = '') {
  const element = document.createElement('span');
  element.className = 'icon-text ' + className;
  element.append(icon(name), document.createTextNode(text));
  return element;
}
