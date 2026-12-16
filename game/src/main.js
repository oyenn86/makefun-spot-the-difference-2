// Twin Lanterns — a spot-the-difference hunt across three hand-drawn scenes.
// Click a difference on either picture (or steer the ring with the arrow keys
// and press Enter). Finds build a streak multiplier, wrong clicks cost five
// seconds, and each scene hides more changes than the last: 8, then 9, then 10.

import { SCENES, PANEL_W, PANEL_H, drawScene } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const VIEW_W = 1280;
const VIEW_H = 720;
const PANEL_Y = 104;
const PANEL_X = [24, 24 + PANEL_W + 64];
const FOOTER_Y = PANEL_Y + PANEL_H + 12;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  sceneIdx: 0,
  phase: 'play', // play | paused | complete | campaign | timeup
  found: new Set(),
  foundAt: new Map(),
  score: 0,
  sceneScore: 0,
  streak: 0,
  bestStreak: 0,
  mistakes: 0,
  hintsLeft: 3,
  hintsUsed: 0,
  timeLeft: SCENES[0].seconds,
  message: '',
  messageUntil: 0,
  wrongMarks: [],
  particles: [],
  hintDiff: null,
  hintUntil: 0,
  shakeUntil: 0,
  cursor: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  hover: null,
  muted: false,
  unlocked: Number(localStorage.getItem('twin-lanterns-unlocked') || 0),
  stars: JSON.parse(localStorage.getItem('twin-lanterns-stars') || '[0,0,0]'),
  lastStars: 0,
  lastBonus: 0,
};

function scene() {
  return SCENES[state.sceneIdx];
}

function remaining() {
  return scene().diffs.length - state.found.size;
}

function say(text, now, seconds = 2.6) {
  state.message = text;
  state.messageUntil = now + seconds * 1000;
}

function startScene(idx, now) {
  state.sceneIdx = idx;
  state.phase = 'play';
  state.found = new Set();
  state.foundAt = new Map();
  state.sceneScore = 0;
  state.streak = 0;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.timeLeft = scene().seconds;
  state.wrongMarks = [];
  state.particles = [];
  state.hintDiff = null;
  say(`${scene().name} — find ${scene().diffs.length} differences!`, now, 3.2);
}

// ---------- sound: tiny WebAudio chimes, no audio files ----------

let audioCtx = null;
function tone(freq, delay, dur, type = 'sine', gain = 0.12) {
  if (state.muted) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio is decoration; never let it break the hunt.
  }
}

const sfx = {
  find(streak) {
    const base = 523 + Math.min(streak, 8) * 45;
    tone(base, 0, 0.16, 'sine', 0.14);
    tone(base * 1.5, 0.07, 0.22, 'sine', 0.12);
  },
  wrong() {
    tone(165, 0, 0.2, 'sawtooth', 0.07);
    tone(124, 0.05, 0.24, 'sawtooth', 0.06);
  },
  hint() {
    tone(880, 0, 0.14, 'triangle', 0.1);
    tone(1175, 0.1, 0.2, 'triangle', 0.09);
  },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle', 0.13));
  },
  tick() {
    tone(990, 0, 0.06, 'square', 0.035);
  },
};

// ---------- core actions ----------

function burst(panel, x, y, now) {
  const colours = ['#7bd3a8', '#ffd166', '#ff9ecb', '#6bb8ff'];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const speed = 0.05 + (i % 5) * 0.018;
    state.particles.push({
      panel, x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.03,
      born: now,
      colour: colours[i % colours.length],
    });
  }
}

function completeScene(now) {
  state.lastBonus = Math.ceil(state.timeLeft) * 5;
  state.score += state.lastBonus;
  state.sceneScore += state.lastBonus;
  const clean = state.mistakes === 0 && state.hintsUsed === 0;
  state.lastStars = clean ? 3 : state.mistakes + state.hintsUsed <= 3 ? 2 : 1;
  state.stars[state.sceneIdx] = Math.max(state.stars[state.sceneIdx], state.lastStars);
  state.unlocked = Math.max(state.unlocked, Math.min(2, state.sceneIdx + 1));
  localStorage.setItem('twin-lanterns-unlocked', String(state.unlocked));
  localStorage.setItem('twin-lanterns-stars', JSON.stringify(state.stars));
  state.phase = state.sceneIdx === SCENES.length - 1 ? 'campaign' : 'complete';
  sfx.win();
  say('Every difference found!', now, 4);
}

function attempt(panel, x, y, now) {
  if (state.phase !== 'play') return;
  const hit = scene().diffs.find(
    (d) => !state.found.has(d.id) && Math.hypot(d.x - x, d.y - y) <= d.r + 8,
  );
  if (hit) {
    state.found.add(hit.id);
    state.foundAt.set(hit.id, now);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const points = 100 + (state.streak - 1) * 25;
    state.score += points;
    state.sceneScore += points;
    burst(panel, hit.x, hit.y, now);
    sfx.find(state.streak);
    say(`${hit.label}  (+${points})`, now);
    if (remaining() === 0) completeScene(now);
  } else {
    state.mistakes += 1;
    state.streak = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.wrongMarks.push({ panel, x, y, born: now });
    state.shakeUntil = now + 280;
    sfx.wrong();
    say('Not there — minus 5 seconds.', now, 1.8);
    if (state.timeLeft <= 0) state.phase = 'timeup';
  }
}

function useHint(now) {
  if (state.phase !== 'play') return;
  if (state.hintsLeft <= 0) {
    say('No hints left in this scene.', now, 1.8);
    return;
  }
  const target = scene().diffs.find((d) => !state.found.has(d.id));
  if (!target) return;
  state.hintsLeft -= 1;
  state.hintsUsed += 1;
  state.hintDiff = target;
  state.hintUntil = now + 2600;
  sfx.hint();
  say('The lantern glow marks the neighbourhood…', now, 2.2);
}

// ---------- buttons (drawn in the footer, hit-tested here) ----------

const BUTTONS = [
  { id: 'hint', label: 'Hint (H)', x: 872, y: FOOTER_Y + 22, w: 118, h: 44 },
  { id: 'pause', label: 'Pause (P)', x: 1002, y: FOOTER_Y + 22, w: 118, h: 44 },
  { id: 'restart', label: 'Restart (R)', x: 872, y: FOOTER_Y + 76, w: 118, h: 44 },
  { id: 'sound', label: 'Sound (M)', x: 1002, y: FOOTER_Y + 76, w: 118, h: 44 },
];

const TABS = SCENES.map((s, i) => ({ idx: i, x: 392 + i * 172, y: 22, w: 160, h: 52 }));

function pressButton(id, now) {
  if (id === 'hint') useHint(now);
  else if (id === 'pause') {
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
  } else if (id === 'restart') startScene(state.sceneIdx, now);
  else if (id === 'sound') state.muted = !state.muted;
}

function canvasPoint(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * VIEW_W,
    y: ((event.clientY - box.top) / box.height) * VIEW_H,
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event);
  state.hover = p;
  state.cursor.visible = false;
});

canvas.addEventListener('pointerdown', (event) => {
  canvas.focus();
  const now = performance.now();
  const p = canvasPoint(event);

  for (const tab of TABS) {
    if (p.x >= tab.x && p.x <= tab.x + tab.w && p.y >= tab.y && p.y <= tab.y + tab.h) {
      if (tab.idx <= state.unlocked || shot) startScene(tab.idx, now);
      else say('Finish the earlier scene to unlock this one.', now, 2);
      return;
    }
  }
  for (const b of BUTTONS) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id, now);
      return;
    }
  }
  if (state.phase === 'complete' || state.phase === 'campaign' || state.phase === 'timeup') {
    // The overlay's big button.
    if (p.x >= 490 && p.x <= 790 && p.y >= 452 && p.y <= 512) {
      if (state.phase === 'complete') startScene(state.sceneIdx + 1, now);
      else if (state.phase === 'campaign') startScene(0, now);
      else startScene(state.sceneIdx, now);
    }
    return;
  }
  for (let panel = 0; panel < 2; panel++) {
    const x = p.x - PANEL_X[panel];
    const y = p.y - PANEL_Y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) attempt(panel, x, y, now);
  }
});

canvas.addEventListener('keydown', (event) => {
  const now = performance.now();
  const step = event.shiftKey ? 26 : 12;
  const c = state.cursor;
  const key = event.key.toLowerCase();
  if (key.startsWith('arrow')) {
    c.visible = true;
    if (key === 'arrowleft') c.x = Math.max(8, c.x - step);
    if (key === 'arrowright') c.x = Math.min(PANEL_W - 8, c.x + step);
    if (key === 'arrowup') c.y = Math.max(8, c.y - step);
    if (key === 'arrowdown') c.y = Math.min(PANEL_H - 8, c.y + step);
    event.preventDefault();
  } else if (key === 'tab' || key === 'q') {
    c.visible = true;
    c.panel = 1 - c.panel;
    event.preventDefault();
  } else if (key === 'enter' || key === ' ') {
    attempt(c.panel, c.x, c.y, now);
    event.preventDefault();
  } else if (key === 'h') useHint(now);
  else if (key === 'p' || key === 'escape') pressButton('pause', now);
  else if (key === 'r') startScene(state.sceneIdx, now);
  else if (key === 'm') state.muted = !state.muted;
  else if (key === 'n' && state.phase === 'complete') startScene(state.sceneIdx + 1, now);
  else if (['1', '2', '3'].includes(key)) {
    const idx = Number(key) - 1;
    if (idx <= state.unlocked || shot) startScene(idx, now);
  }
});

// ---------- rendering ----------

function roundRectPath(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawHeader(now) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Twin Lanterns', 24, 48);
  ctx.fillStyle = '#aeb8d8';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('spot the difference', 26, 74);

  // Scene tabs with stars earned and locks on the ones still shut.
  for (const tab of TABS) {
    const s = SCENES[tab.idx];
    const active = tab.idx === state.sceneIdx;
    const locked = tab.idx > state.unlocked && !shot;
    roundRectPath(tab.x, tab.y, tab.w, tab.h, 12);
    ctx.fillStyle = active ? '#2e3a63' : '#1e2438';
    ctx.fill();
    ctx.lineWidth = active ? 2.5 : 1.2;
    ctx.strokeStyle = active ? '#ffd166' : '#39415e';
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = locked ? '#6b7494' : '#f2ecd9';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`${tab.idx + 1}. ${s.name}`, tab.x + tab.w / 2, tab.y + 24);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = locked ? '#6b7494' : '#ffd166';
    const stars = '★★★'.slice(0, state.stars[tab.idx]) + '☆☆☆'.slice(0, 3 - state.stars[tab.idx]);
    ctx.fillText(locked ? 'locked' : `${stars}  ·  ${s.diffs.length} to find`, tab.x + tab.w / 2, tab.y + 44);
  }

  // Score, streak, clock and hints on the right.
  const mins = Math.floor(state.timeLeft / 60);
  const secs = Math.floor(state.timeLeft % 60);
  const clock = `${mins}:${String(secs).padStart(2, '0')}`;
  const urgent = state.timeLeft <= 20 && state.phase === 'play';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#aeb8d8';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('SCORE', 1256, 30);
  ctx.fillStyle = '#f2ecd9';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(String(state.score), 1256, 62);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = urgent && Math.floor(now / 400) % 2 === 0 ? '#ff7a6b' : '#ffd166';
  ctx.fillText(`⏱ ${clock}`, 1256, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#aeb8d8';
  ctx.font = '15px Georgia, serif';
  const streakText = state.streak >= 2 ? `streak ×${state.streak}  ·  ` : '';
  ctx.fillText(`${streakText}hints ${'●'.repeat(state.hintsLeft)}${'○'.repeat(3 - state.hintsLeft)}`, 920, 86);
}

function drawPanel(panel, now) {
  const shake = now < state.shakeUntil ? Math.sin(now / 18) * 4 : 0;
  const x0 = PANEL_X[panel] + shake;
  const y0 = PANEL_Y;

  ctx.save();
  roundRectPath(x0, y0, PANEL_W, PANEL_H, 14);
  ctx.clip();
  ctx.translate(x0, y0);
  drawScene(ctx, scene().id, panel);

  // Hint glow: a soft pulsing ring around the neighbourhood, never the spot.
  if (state.hintDiff && now < state.hintUntil) {
    const pulse = 62 + Math.sin(now / 160) * 10;
    ctx.beginPath();
    ctx.arc(state.hintDiff.x, state.hintDiff.y, pulse, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,209,102,0.75)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(state.hintDiff.x, state.hintDiff.y, pulse + 14, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,209,102,0.35)';
    ctx.stroke();
  }

  // Found markers ring both twins, popping in when first spotted.
  for (const d of scene().diffs) {
    if (!state.found.has(d.id)) continue;
    const age = now - (state.foundAt.get(d.id) || now);
    const pop = age < 320 ? 1 + Math.sin((age / 320) * Math.PI) * 0.45 : 1;
    const r = (d.r * 0.78 + 6) * pop;
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = '#37e08b';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x, d.y, r + 5, 0, Math.PI * 2);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(55,224,139,0.45)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(d.x + r * 0.72, d.y - r * 0.72, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#1d9e63';
    ctx.fill();
    ctx.strokeStyle = '#eafff3';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(d.x + r * 0.72 - 5, d.y - r * 0.72);
    ctx.lineTo(d.x + r * 0.72 - 1.5, d.y - r * 0.72 + 4);
    ctx.lineTo(d.x + r * 0.72 + 5.5, d.y - r * 0.72 - 4);
    ctx.stroke();
  }

  // Wrong-click crosses fade out.
  state.wrongMarks = state.wrongMarks.filter((m) => now - m.born < 650);
  for (const m of state.wrongMarks) {
    if (m.panel !== panel) continue;
    const alpha = 1 - (now - m.born) / 650;
    ctx.strokeStyle = `rgba(255,92,92,${alpha})`;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13);
    ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13);
    ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
  }

  // Sparkle burst on a find.
  for (const p of state.particles) {
    if (p.panel !== panel) continue;
    const age = now - p.born;
    if (age > 700) continue;
    const px = p.x + p.vx * age;
    const py = p.y + p.vy * age + 0.00012 * age * age;
    ctx.globalAlpha = 1 - age / 700;
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = p.colour;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Keyboard ring / mouse hover ring.
  const ring = state.cursor.visible && state.cursor.panel === panel
    ? { x: state.cursor.x, y: state.cursor.y }
    : state.hover && state.hover.x >= x0 && state.hover.x <= x0 + PANEL_W
      && state.hover.y >= y0 && state.hover.y <= y0 + PANEL_H
      ? { x: state.hover.x - x0, y: state.hover.y - y0 }
      : null;
  if (ring && state.phase === 'play') {
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, 20, 0, Math.PI * 2);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255,243,207,0.9)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,243,207,0.9)';
    ctx.fill();
  }
  ctx.restore();

  roundRectPath(x0, y0, PANEL_W, PANEL_H, 14);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#39415e';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#aeb8d8';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(panel === 0 ? 'the original' : 'its twin', x0 + PANEL_W / 2, y0 + PANEL_H + 19);
}

function drawFooter(now) {
  const y = FOOTER_Y + 16;
  // The remaining counter: the number the whole game turns on.
  roundRectPath(24, y, 300, 66, 16);
  ctx.fillStyle = remaining() === 0 ? '#1d5c3e' : '#2e3a63';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = remaining() === 0 ? '#37e08b' : '#ffd166';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2ecd9';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(remaining() === 0 ? 'ALL FOUND ✓' : `${remaining()} LEFT`, 174, y + 46);

  // Progress dots, one per difference.
  const total = scene().diffs.length;
  for (let i = 0; i < total; i++) {
    const x = 174 + (i - (total - 1) / 2) * 30;
    ctx.beginPath();
    ctx.arc(x, y + 96, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < state.found.size ? '#37e08b' : '#39415e';
    ctx.fill();
    if (i < state.found.size) {
      ctx.strokeStyle = '#eafff3';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 96);
      ctx.lineTo(x - 1, y + 99.5);
      ctx.lineTo(x + 4.5, y + 92.5);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#aeb8d8';
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`${state.found.size} of ${total} found in ${scene().name}`, 174, y + 126);

  // Message line and how to play.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe3ae';
  ctx.font = 'italic 21px Georgia, serif';
  const message = now < state.messageUntil ? state.message : scene().tagline;
  ctx.fillText(message, 600, y + 40);
  ctx.fillStyle = '#8b94b5';
  ctx.font = '15.5px Georgia, serif';
  ctx.fillText('Click a difference on either picture — or arrow keys + Enter, Tab swaps picture.', 600, y + 74);
  ctx.fillText('Finds in a row build your streak. A wrong click costs 5 seconds.', 600, y + 98);

  for (const b of BUTTONS) {
    const label = b.id === 'sound' && state.muted ? 'Muted (M)' : b.id === 'pause' && state.phase === 'paused' ? 'Resume (P)' : b.label;
    const hovered = state.hover && state.hover.x >= b.x && state.hover.x <= b.x + b.w
      && state.hover.y >= b.y && state.hover.y <= b.y + b.h;
    roundRectPath(b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = hovered ? '#2e3a63' : '#1e2438';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#39415e';
    ctx.stroke();
    ctx.fillStyle = '#f2ecd9';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(label, b.x + b.w / 2, b.y + 28);
  }
}

function drawOverlay(now) {
  if (state.phase === 'play') return;
  ctx.fillStyle = 'rgba(10,12,24,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  roundRectPath(390, 196, 500, 336, 20);
  ctx.fillStyle = '#1c2238';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();
  ctx.textAlign = 'center';

  if (state.phase === 'paused') {
    ctx.fillStyle = '#f2ecd9';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused', 640, 330);
    ctx.font = '19px Georgia, serif';
    ctx.fillStyle = '#aeb8d8';
    ctx.fillText('Press P to keep hunting.', 640, 372);
    return;
  }

  const titles = {
    complete: `${scene().name} complete!`,
    campaign: 'All three scenes complete!',
    timeup: 'Out of time!',
  };
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText(titles[state.phase], 640, 262);

  if (state.phase !== 'timeup') {
    ctx.font = '46px Georgia, serif';
    ctx.fillText('★'.repeat(state.lastStars) + '☆'.repeat(3 - state.lastStars), 640, 322);
    ctx.fillStyle = '#f2ecd9';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`Scene score ${state.sceneScore}  ·  time bonus +${state.lastBonus}`, 640, 362);
    ctx.fillStyle = '#aeb8d8';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(
      state.phase === 'campaign'
        ? `Total score ${state.score} — the lanterns are twins again.`
        : `Total score ${state.score} · best streak ×${Math.max(1, state.bestStreak)}`,
      640, 392,
    );
  } else {
    ctx.fillStyle = '#f2ecd9';
    ctx.font = '20px Georgia, serif';
    ctx.fillText(`${remaining()} difference${remaining() === 1 ? '' : 's'} still hiding in ${scene().name}.`, 640, 330);
    ctx.fillStyle = '#aeb8d8';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('The twins keep their secrets — this time.', 640, 364);
  }

  const label = state.phase === 'complete'
    ? `Next: ${SCENES[state.sceneIdx + 1].name} →`
    : state.phase === 'campaign' ? 'Play again' : 'Try again';
  roundRectPath(490, 452, 300, 60, 14);
  ctx.fillStyle = '#c98a2d';
  ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(label, 640, 490);
  void now;
}

function draw(now) {
  ctx.fillStyle = '#141830';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHeader(now);
  drawPanel(0, now);
  drawPanel(1, now);
  drawFooter(now);
  drawOverlay(now);
}

// ---------- shot mode: deterministic poses for screenshots ----------

function setupShot() {
  const poses = {
    market: { scene: 0, found: 3, score: 375, time: 132, streak: 3, message: 'An awning stripe went teal  (+150)' },
    cabin: { scene: 1, found: 4, score: 950, time: 141, streak: 2, message: 'A smoke puff drifted away  (+125)' },
    reef: { scene: 2, found: 4, score: 1625, time: 168, streak: 4, hint: true, message: 'The lantern glow marks the neighbourhood…' },
    complete: { scene: 0, found: 8, score: 1250, time: 74, streak: 8, complete: true, message: 'Every difference found!' },
  };
  const pose = poses[shot] || poses.market;
  state.unlocked = 2;
  state.stars = [3, 2, 0];
  startScene(pose.scene, performance.now());
  const now = performance.now();
  scene().diffs.slice(0, pose.found).forEach((d, i) => {
    state.found.add(d.id);
    state.foundAt.set(d.id, now - 900 - i * 10);
  });
  state.score = pose.score;
  state.sceneScore = pose.score;
  state.timeLeft = pose.time;
  state.streak = pose.streak;
  state.bestStreak = pose.streak;
  if (pose.hint) {
    state.hintsLeft = 2;
    state.hintsUsed = 1;
    state.hintDiff = scene().diffs[pose.found];
    state.hintUntil = now + 60000;
  }
  if (pose.complete) {
    state.lastBonus = 370;
    state.lastStars = 3;
    state.stars[0] = 3;
    state.phase = 'complete';
  }
  say(pose.message, now, 60);
  draw(now);
}

// ---------- main loop ----------

let lastFrame = performance.now();
let lastTickSecond = -1;
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (state.phase === 'play' && !shot) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    const whole = Math.ceil(state.timeLeft);
    if (whole <= 10 && whole !== lastTickSecond && whole > 0) {
      lastTickSecond = whole;
      sfx.tick();
    }
    if (state.timeLeft <= 0) {
      state.phase = 'timeup';
      say('Out of time!', now, 4);
    }
  }
  state.particles = state.particles.filter((p) => now - p.born < 750);
  draw(now);
  requestAnimationFrame(frame);
}

if (shot) setupShot();
else {
  startScene(0, performance.now());
  canvas.focus();
}
requestAnimationFrame(frame);
