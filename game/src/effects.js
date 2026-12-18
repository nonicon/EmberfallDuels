// Feel: synthesized sound (no audio files) and small DOM flourishes —
// floating damage numbers, bursts of suit-coloured sparks, screen shake.

let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, start, length, type = 'sine', gain = 0.08, slideTo = null) {
  if (muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  } catch {
    // Sound is decoration; a browser without audio still plays the game.
  }
}

export const sfx = {
  draw() { tone(520, 0, 0.09, 'triangle', 0.05, 760); },
  play() { tone(330, 0, 0.14, 'triangle', 0.09); tone(495, 0.05, 0.16, 'triangle', 0.07); },
  spell() { tone(880, 0, 0.22, 'sine', 0.07, 1320); tone(1174, 0.08, 0.2, 'sine', 0.05); },
  attack() { tone(180, 0, 0.12, 'sawtooth', 0.06, 90); },
  hit() { tone(120, 0, 0.16, 'square', 0.07, 60); },
  death() { tone(300, 0, 0.3, 'triangle', 0.08, 70); },
  heal() { tone(523, 0, 0.18, 'sine', 0.06); tone(784, 0.09, 0.24, 'sine', 0.06); },
  chain(step) { tone(440 + step * 110, 0, 0.16, 'triangle', 0.09); tone(660 + step * 110, 0.06, 0.18, 'triangle', 0.07); },
  freeze() { tone(1560, 0, 0.28, 'sine', 0.05, 880); },
  turn() { tone(392, 0, 0.12, 'triangle', 0.06); tone(587, 0.08, 0.14, 'triangle', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.1)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.36, 'triangle', 0.09)); },
  select() { tone(700, 0, 0.05, 'sine', 0.035); },
  error() { tone(160, 0, 0.14, 'square', 0.05, 120); },
};

/** A rising number or word anchored to an element, e.g. "-3" over a hero. */
export function floatText(anchor, text, className = '') {
  if (!anchor) return;
  const stage = document.getElementById('stage');
  const a = anchor.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const scale = s.width / 1280;
  const el = document.createElement('div');
  el.className = `float-text ${className}`;
  el.textContent = text;
  el.style.left = `${(a.left - s.left + a.width / 2) / scale}px`;
  el.style.top = `${(a.top - s.top) / scale}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}

/** A burst of sparks in a suit colour at an element's centre. */
export function burst(anchor, color, count = 14) {
  if (!anchor) return;
  const stage = document.getElementById('stage');
  const a = anchor.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const scale = s.width / 1280;
  const cx = (a.left - s.left + a.width / 2) / scale;
  const cy = (a.top - s.top + a.height / 2) / scale;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement('div');
    spark.className = 'spark';
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const distance = 34 + Math.random() * 52;
    spark.style.left = `${cx}px`;
    spark.style.top = `${cy}px`;
    spark.style.background = color;
    spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * distance - 18}px`);
    stage.appendChild(spark);
    setTimeout(() => spark.remove(), 720);
  }
}

/** Confetti rain for the victory screen, in the four suit colours. */
export function confetti(colors) {
  const stage = document.getElementById('stage');
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    piece.style.left = `${Math.random() * 1280}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.9}s`;
    piece.style.animationDuration = `${2.2 + Math.random() * 1.6}s`;
    piece.style.setProperty('--sway', `${(Math.random() - 0.5) * 160}px`);
    stage.appendChild(piece);
    setTimeout(() => piece.remove(), 5200);
  }
}

export function shakeStage() {
  const stage = document.getElementById('stage');
  stage.classList.remove('shake');
  void stage.offsetWidth;
  stage.classList.add('shake');
  setTimeout(() => stage.classList.remove('shake'), 420);
}
