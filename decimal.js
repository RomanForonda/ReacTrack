// =============================================================
//  ReacTrack · decimal.js
//  NUMBERS WITH A COMMA: "1,5" works the same as "1.5".
//
//  The problem: on a phone in Spanish the number keyboard often has a
//  comma, not a dot. A field <input type="number"> then may treat "1,5"
//  as empty (no number), and the calculations go wrong without warning.
//
//  The solution: the number fields are normal text fields with
//  inputmode="decimal" (the phone still shows the number keyboard), and
//  this file changes the comma into a dot WHILE you type. So the rest of
//  the app (parseFloat…) always receives "1.5".
//
//  Which fields: every <input inputmode="decimal"> of the app (the table of
//  compounds, the reaction time, the yield of a report…). To add one, just
//  write inputmode="decimal" on it.
// =============================================================

// "1,5" → "1.5"; letters and other symbols are removed; only one dot is kept.
// Examples: "2,50" → "2.50"   "1.2.3" → "1.23"   "12 mg" → "12"
function cleanDecimal(text) {
  const onlyDigits = text.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const firstDot = onlyDigits.indexOf('.');
  if (firstDot === -1) return onlyDigits;
  // keep the first dot, remove the others
  return onlyDigits.slice(0, firstDot + 1) + onlyDigits.slice(firstDot + 1).replace(/\./g, '');
}

// "capture" (the true at the end): this runs BEFORE the other listeners of
// the app, so when components.js recalculates, the value is already clean.
document.addEventListener('input', (event) => {
  const field = event.target;
  if (field.tagName !== 'INPUT' || field.inputMode !== 'decimal') return;
  const clean = cleanDecimal(field.value);
  if (clean === field.value) return;

  // Changing the value moves the cursor to the end: we put it back where it
  // was (after the cleaned text that was before it)
  const cursor = field.selectionStart ?? field.value.length;
  const newCursor = cleanDecimal(field.value.slice(0, cursor)).length;
  field.value = clean;
  field.setSelectionRange(newCursor, newCursor);
}, true);
