// =============================================================
//  ReacTrack · jsme-frame.js
//  Runs INSIDE jsme.html, the frame of the structure editor. It talks with
//  structure-editor.js (the app) only by messages:
//    app → frame:  { type: 'show', smiles, width, height }   draw this
//                  { type: 'clear' }                         empty the drawing
//                  { type: 'get' }                           what is drawn?
//    frame → app:  { type: 'ready' }                         JSME is loaded
//                  { type: 'smiles', smiles }                the answer to 'get'
// =============================================================

let applet = null; // the JSME editor, once created

// Called by JSME itself when it has finished loading
function jsmeOnLoad() {
  tellApp({ type: 'ready' });
}

function tellApp(message) {
  window.parent.postMessage(message, location.origin);
}

window.addEventListener('message', (event) => {
  // Only messages of the app itself (same website, the page that contains us)
  if (event.origin !== location.origin || event.source !== window.parent) return;
  const message = event.data ?? {};
  if (message.type === 'show') {
    if (!applet) applet = new JSApplet.JSME('jsme', message.width, message.height);
    else applet.setSize(message.width, message.height);
    applet.reset();
    if (message.smiles) applet.readGenericMolecularInput(String(message.smiles));
  } else if (message.type === 'clear') {
    applet?.reset();
  } else if (message.type === 'get') {
    tellApp({ type: 'smiles', smiles: applet ? applet.smiles() : null });
  }
});
