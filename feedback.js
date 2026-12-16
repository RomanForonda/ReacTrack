// =============================================================
//  ReacTrack · feedback.js
//  "SEND FEEDBACK": a button so anyone using the app can report a
//  problem, ask for something or send an idea, without leaving the app.
//
//  Where the button is:
//   - in ⚙️ Settings (group "Help"), always;
//   - in the ⋯ menu of a reaction ("Report a problem"), because that is
//     where a mistake is usually noticed.
//
//  Where the message goes: a "feedback" table in YOUR Supabase project.
//  Run supabase-feedback.sql once (SQL Editor → paste → Run) and the
//  messages appear in Supabase → Table editor → feedback.
//  Nobody can read that table from the app: only you, from Supabase.
//
//  What is sent, besides the text: the kind (problem / idea / other), the
//  version of the app, the language, the screen size and the browser
//  (so a bug can be understood), and the e-mail ONLY if there is an
//  account signed in or the person writes one to be answered.
//  Nothing else of the notebooks is sent.
// =============================================================

const feedbackDialog = document.getElementById('feedback-dialog');
const feedbackText = document.getElementById('feedback-text');
const feedbackEmail = document.getElementById('feedback-email');
const feedbackKind = document.getElementById('feedback-kind');
const feedbackStatus = document.getElementById('feedback-status');
const feedbackSendButton = document.getElementById('btn-send-feedback');

// "about" (optional): what the person was looking at, e.g. the code of a
// reaction. It is only a text, to help understand the report.
let feedbackAbout = '';

function openFeedbackDialog(about = '') {
  feedbackAbout = about;
  feedbackStatus.textContent = '';
  feedbackText.value = '';
  feedbackEmail.value = syncUser?.email ?? '';
  feedbackSendButton.disabled = false;
  feedbackDialog.showModal();
  feedbackText.focus();
}

// Technical data that helps to understand a problem (no personal data)
function feedbackContext() {
  return {
    version: APP_VERSION,                        // (config.js)
    language,                                     // (i18n.js)
    about: feedbackAbout,
    screen: `${window.innerWidth}×${window.innerHeight}`,
    browser: navigator.userAgent.slice(0, 300),
    installed: window.matchMedia?.('(display-mode: standalone)').matches ?? false,
    online: navigator.onLine,
  };
}

async function sendFeedback() {
  const message = feedbackText.value.trim();
  if (message.length < 5) {
    feedbackStatus.textContent = t('feedback.writeSomething');
    return;
  }
  if (!syncClient) { // config.js not filled in: there is nowhere to send it
    feedbackStatus.textContent = t('feedback.notConfigured');
    return;
  }
  feedbackSendButton.disabled = true;
  feedbackStatus.textContent = t('feedback.sending');
  try {
    const { error } = await syncClient.from('feedback').insert({
      kind: feedbackKind.value,              // 'bug' | 'idea' | 'other'
      message: message.slice(0, 4000),
      email: feedbackEmail.value.trim().slice(0, 200) || null,
      context: feedbackContext(),
    });
    if (error) throw error;
    feedbackStatus.textContent = t('feedback.thanks');
    setTimeout(() => feedbackDialog.close(), 1500);
  } catch (error) {
    feedbackSendButton.disabled = false;
    // The table does not exist yet (supabase-feedback.sql not run)
    const missing = /relation .*feedback.* does not exist|schema cache/i.test(error.message ?? '');
    feedbackStatus.textContent = missing
      ? t('feedback.notConfigured')
      : t('feedback.error', { error: error.message || String(error) });
  }
}

feedbackSendButton?.addEventListener('click', sendFeedback);
document.getElementById('btn-close-feedback')?.addEventListener('click', () => feedbackDialog.close());

// Button in ⚙️ Settings
document.getElementById('btn-feedback')?.addEventListener('click', () => {
  document.getElementById('settings-dialog').close();
  openFeedbackDialog();
});

// Button in the ⋯ menu of a reaction: the code of the reaction travels
// with the message, so the report can be placed.
document.getElementById('btn-report-problem')?.addEventListener('click', () => {
  setMoreMenu(false); // closes the ⋯ menu (editor-bar.js)
  openFeedbackDialog(current?.code ? `reaction ${current.code}` : '');
});
