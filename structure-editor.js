// =============================================================
//  ReacTrack · structure-editor.js
//  Window to DRAW a structure with the finger or the mouse.
//
//  Uses JSME (lib/jsme/, BSD licence) by Peter Ertl and Bruno Bienfait:
//  https://jsme-editor.github.io
//  JSME is loaded only the first time the window is opened, so it does
//  not slow down the start of the app.
//
//  Use:  const smiles = await openStructureEditor('CCO');
//        → the SMILES drawn, or null if "Cancel" was pressed.
// =============================================================

const structureDialog = document.getElementById('structure-dialog');
const jsmeStatus = document.getElementById('jsme-status');
let jsmeApplet = null;      // the editor, once created
let jsmeLoading = null;     // promise of the loading (so it is loaded only once)
let structureAnswer = null; // function that gives the answer to whoever opened the window

// Loads JSME. When it is ready, JSME calls the global function jsmeOnLoad().
function loadJsme() {
  if (!jsmeLoading) {
    jsmeLoading = new Promise((resolve, reject) => {
      window.jsmeOnLoad = resolve;
      const script = document.createElement('script');
      script.src = 'lib/jsme/jsme.nocache.js';
      script.onerror = () => {
        jsmeLoading = null; // it can be tried again later
        reject(new Error('JSME'));
      };
      document.head.append(script);
    });
  }
  return jsmeLoading;
}

// Size of the drawing area: the width of the window and a comfortable height.
function jsmeSize() {
  const container = document.getElementById('jsme-container');
  const width = Math.max(280, container.clientWidth);
  const height = Math.round(Math.min(460, window.innerHeight * 0.6));
  return { width: `${width}px`, height: `${height}px` };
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
  if (!jsmeApplet) {
    jsmeApplet = new JSApplet.JSME('jsme-container', width, height);
  } else {
    jsmeApplet.setSize(width, height);
  }
  jsmeApplet.reset();
  if (initialSmiles) jsmeApplet.readGenericMolecularInput(initialSmiles);

  // The answer arrives when one of the buttons is pressed
  return new Promise(resolve => { structureAnswer = resolve; });
}

// Closes the window and gives the answer (SMILES, or null)
function closeStructureEditor(answer) {
  structureDialog.close();
  if (structureAnswer) structureAnswer(answer);
  structureAnswer = null;
}

document.getElementById('btn-structure-ok').addEventListener('click', () => {
  closeStructureEditor(jsmeApplet ? jsmeApplet.smiles() : null);
});
document.getElementById('btn-structure-clear').addEventListener('click', () => {
  jsmeApplet?.reset();
});
document.getElementById('btn-structure-cancel').addEventListener('click', () => {
  closeStructureEditor(null);
});
// Closing with the Esc key = cancel
structureDialog.addEventListener('cancel', () => closeStructureEditor(null));
