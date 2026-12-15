// =============================================================
//  ReacTrack · timers.js
//  TIMERS: "check the TLC in 30 min", "end of the reaction in 16 h".
//
//  Running timers are shown in a bar below the top bar, in every view.
//  When one ends: notification (if allowed), vibration and a beep.
//  They are saved in the browser, so they survive closing the app; but
//  phones pause web pages in the background, so the alarm may only sound
//  when the app is opened again (installed as an app it works better).
//
//  Each timer: { id, experimentId, code, label, end (ms), rung (true/false) }
// =============================================================

const TIMERS_KEY = 'reactrack-timers';
const timerBar = document.getElementById('timer-bar');
let timers = loadList(TIMERS_KEY); // (storage.js: also survives damaged data)

function saveTimers() {
  localStorage.setItem(TIMERS_KEY, JSON.stringify(timers));
}

// The browser asks once whether the app may show notifications
function askNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

// Starts a timer for the reaction open in the editor
function startTimer(minutes, label) {
  unlockSound(); // this is a tap: the alarm will be allowed to sound (iPhone)
  askNotificationPermission();
  timers.push({
    id: newId(),
    experimentId: current.id,
    code: form.elements.code.value || current.code,
    label,
    end: Date.now() + minutes * 60 * 1000,
    rung: false,
  });
  saveTimers();
  paintTimers();
}

// Remaining time as text: "4:05", "1:02:03"
function formatRemaining(ms) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = String(seconds % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function timerText(timer) {
  const remaining = timer.end - Date.now();
  return `${timer.code} · ${timer.label} · ${remaining > 0 ? formatRemaining(remaining) : t('timers.done')}`;
}

// Draws the bar with all the timers
function paintTimers() {
  timerBar.hidden = timers.length === 0;
  timerBar.innerHTML = '';
  for (const timer of timers) {
    const item = create('span', 'timer');
    item.dataset.id = timer.id;
    item.classList.toggle('timer-done', timer.end <= Date.now());
    const text = create('button', 'timer-text', timerText(timer));
    text.type = 'button';
    text.addEventListener('click', () => {
      const exp = experiments.find(e => e.id === timer.experimentId);
      if (exp && !(activeView === 'view-editor' && current?.id === exp.id)) openOtherReaction(exp);
    });
    const remove = create('button', 'timer-remove');
    remove.append(icon('close')); // ✕ (icons.js)
    remove.type = 'button';
    remove.title = t('timers.remove');
    remove.addEventListener('click', () => {
      timers = timers.filter(x => x !== timer);
      saveTimers();
      paintTimers();
    });
    item.append(text, remove);
    timerBar.append(item);
  }
}

// ONE sound "engine" for the whole app. The iPhone only lets a page make sound
// if the engine was started by a TAP of the person: unlockSound() is called
// when a timer is started (a tap), and the alarm reuses it later.
let audio = null;
function unlockSound() {
  try {
    audio ??= new AudioContext();
    audio.resume();
  } catch (error) {
    // No sound available: never mind
  }
}

// After reloading the page, timers may still be running: the first tap
// anywhere also unlocks the sound
document.addEventListener('pointerdown', unlockSound, { once: true });

// Short beeps made by the browser itself (no sound file needed)
function beep() {
  try {
    audio ??= new AudioContext(); // (if it was not unlocked, it may stay silent)
    audio.resume();
    for (let i = 0; i < 3; i++) {
      const tone = audio.createOscillator();
      tone.frequency.value = 880; // Hz
      tone.connect(audio.destination);
      tone.start(audio.currentTime + i * 0.4);
      tone.stop(audio.currentTime + i * 0.4 + 0.2);
    }
  } catch (error) {
    // No sound available: never mind
  }
}

// A timer has ended: notify in every possible way
async function ring(timer) {
  beep();
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  if ('Notification' in window && Notification.permission === 'granted') {
    const title = `${timer.code} · ${timer.label}`;
    const options = { body: t('timers.done'), icon: 'icons/icon-192.png', tag: timer.id };
    // Installed apps show notifications through the service worker
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) registration.showNotification(title, options);
    else new Notification(title, options);
  }
}

// Every second: update the texts and ring the timers that just ended
function tick() {
  let changed = false;
  for (const timer of timers) {
    if (!timer.rung && timer.end <= Date.now()) {
      timer.rung = true;
      changed = true;
      ring(timer);
    }
    const item = timerBar.querySelector(`[data-id="${timer.id}"]`);
    if (item) {
      item.querySelector('.timer-text').textContent = timerText(timer);
      item.classList.toggle('timer-done', timer.end <= Date.now());
    }
  }
  if (changed) saveTimers();
}

// Buttons in "Conditions": 15 min, 30 min, 1 h…
document.querySelectorAll('.timer-controls [data-minutes]').forEach(button => {
  button.addEventListener('click', () => {
    startTimer(Number(button.dataset.minutes), t('timers.check', { minutes: button.dataset.minutes }));
  });
});

// "End of reaction": uses the reaction time and its unit
document.getElementById('btn-timer-reaction').addEventListener('click', () => {
  const time = parseFloat(form.elements.time.value);
  if (!(time > 0)) {
    alert(t('timers.noTime'));
    return;
  }
  const minutesPerUnit = { min: 1, h: 60, days: 1440 };
  startTimer(time * minutesPerUnit[form.elements.timeUnit.value], t('timers.reactionEnd'));
});

paintTimers();
setInterval(tick, 1000);
