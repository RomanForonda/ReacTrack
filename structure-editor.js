// =============================================================
//  ReacTrack · structure-editor.js
//  Window to DRAW a structure with the finger or the mouse.
//
//  Uses JSME (lib/jsme/, BSD licence) by Peter Ertl and Bruno Bienfait:
//  https://jsme-editor.github.io
//  JSME is loaded only the first time the window is opened, so it does
//  not slow down the start of the app.
//
//  Since v0.14 JSME lives in its own frame (jsme.html + jsme-frame.js),
//  apart from the app: it needs to run "inline" code, which the security
//  policy of the app forbids. The app and the frame talk by messages.
//
//  Use:  const smiles = await openStructureEditor('CCO');
//        → the SMILES drawn, or null if "Cancel" was pressed.
// =============================================================

const structureDialog = document.getElementById('structure-dialog');
const jsmeStatus = document.getElementById('jsme-status');
let jsmeFrame = null;       // the <iframe> with jsme.html, once created
let jsmeLoading = null;     // promise of the loading (so it is loaded only once)
let structureAnswer = null; // function that gives the answer to whoever opened the window
let smilesAnswer = null;    // function waiting for the SMILES of the frame

// Messages of the frame: "ready" (JSME loaded) and "smiles" (answer to "get")
let jsmeReady = null;
window.addEventListener('message', (event) => {
  if (!jsmeFrame || event.source !== jsmeFrame.contentWindow || event.origin !== location.origin) return;
  const message = event.data ?? {};
  if (message.type === 'ready') jsmeReady?.();
  if (message.type === 'smiles' && smilesAnswer) {
    smilesAnswer(message.smiles ?? null);
    smilesAnswer = null;
  }
});

// Creates the frame with JSME (only once) and waits until it is loaded
function loadJsme() {
  if (!jsmeLoading) {
    jsmeLoading = new Promise((resolve, reject) => {
      jsmeReady = resolve;
      jsmeFrame = document.createElement('iframe');
      jsmeFrame.className = 'jsme-frame';
      jsmeFrame.title = t('editorDialog.title');
      jsmeFrame.src = 'jsme.html';
      document.getElementById('jsme-container').append(jsmeFrame);
      setTimeout(() => reject(new Error('JSME')), 30000); // never loaded (e.g. offline the first time)
    }).catch(error => {
      jsmeFrame?.remove();
      jsmeFrame = null;
      jsmeLoading = null; // it can be tried again later
      throw error;
    });
  }
  return jsmeLoading;
}

function tellJsme(message) {
  jsmeFrame?.contentWindow.postMessage(message, location.origin);
}

// Asks the frame for the SMILES drawn
function smilesOfJsme() {
  if (!jsmeFrame) return Promise.resolve(null);
  return new Promise(resolve => {
    smilesAnswer = resolve;
    tellJsme({ type: 'get' });
    setTimeout(() => resolve(null), 3000); // (the frame does not answer: nothing)
  });
}

// Size of the drawing area: the width of the window and a comfortable height.
function jsmeSize() {
  const container = document.getElementById('jsme-container');
  const width = Math.max(280, container.clientWidth);
  const height = Math.round(Math.min(460, window.innerHeight * 0.6));
  return { width, height };
}

async function openStructureEditor(initialSmiles = '') {
  structureDialog.showModal();
  jsmeStatus.textContent = t('editorDialog.loading');
  try {
    await loadJsme();
  } catch (error) {
    jsmeStatus.textContent = t('editorDialog.loadError');
    return new Promise(resolve => { structureAnswer = resolve; });
  }
  jsmeStatus.textContent = '';
  const { width, height } = jsmeSize();
  jsmeFrame.style.width = `${width}px`;
  jsmeFrame.style.height = `${height}px`;
  tellJsme({ type: 'show', smiles: initialSmiles, width: `${width}px`, height: `${height}px` });

  // The answer arrives when one of the buttons is pressed
  return new Promise(resolve => { structureAnswer = resolve; });
}

// Closes the window and gives the answer (SMILES, or null)
function closeStructureEditor(answer) {
  structureDialog.close();
  if (structureAnswer) structureAnswer(answer);
  structureAnswer = null;
}

document.getElementById('btn-structure-ok').addEventListener('click', async () => {
  closeStructureEditor(await smilesOfJsme());
});
document.getElementById('btn-structure-clear').addEventListener('click', () => {
  tellJsme({ type: 'clear' });
});
document.getElementById('btn-structure-cancel').addEventListener('click', () => {
  closeStructureEditor(null);
});
// Closing with the Esc key = cancel
structureDialog.addEventListener('cancel', () => closeStructureEditor(null));
