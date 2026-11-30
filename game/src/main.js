// Lullock's wiring: input, the title screen, the shot states the screenshots
// use, and the frame loop. The puzzle, the dimming and the breathing cue each
// own their own job; this file only connects them.

import { RingPuzzle } from './rings.js';
import { Dimmer } from './dimmer.js';
import { LullockSound } from './sound.js';
import { BreathCue } from './breath.js';

const TOP = -Math.PI / 2;

const canvas = document.getElementById('sky');
const title = document.getElementById('title');
const beginButton = document.getElementById('begin');
const words = document.getElementById('words');
const progressEl = document.getElementById('progress');
const veil = document.getElementById('veil');
const soundButton = document.getElementById('sound');

const sound = new LullockSound();
const dimmer = new Dimmer(veil, progressEl, sound);
const breath = new BreathCue(words, sound);

const puzzle = new RingPuzzle(
  canvas,
  (settled) => {
    dimmer.setCalm(settled / 3);
    sound.chime();
  },
  () => {
    dimmer.setCalm(1);
  },
);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let begun = false;

function begin() {
  if (begun) return;
  begun = true;
  title.classList.add('hidden');
  sound.start();
}

function settleRingForShot(index) {
  const ring = puzzle.rings[index];
  ring.angle = TOP;
  ring.target = TOP;
  ring.settled = true;
}

if (shot === 'play') {
  // Mid-session: two rings at rest, the third still turning, scene dimmed.
  begun = true;
  title.classList.add('hidden');
  settleRingForShot(0);
  settleRingForShot(1);
  dimmer.setCalm(2 / 3);
} else if (shot === 'end') {
  // The close: every ring at rest, the moon set, the breath halfway in.
  begun = true;
  title.classList.add('hidden');
  settleRingForShot(0);
  settleRingForShot(1);
  settleRingForShot(2);
  puzzle.moonset = 1;
  puzzle.completed = true;
  breath.jumpTo(3);
  dimmer.setCalm(1);
} else {
  dimmer.setCalm(0);
}

beginButton.addEventListener('click', begin);

// Mouse and touch: press a ring to take hold of it, drag slowly around.
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (event) => {
  begin();
  const point = canvasPoint(event);
  const index = puzzle.ringAt(point.x, point.y);
  if (index >= 0) puzzle.beginDrag(index);
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  const point = canvasPoint(event);
  puzzle.dragTo(point.x, point.y);
});

canvas.addEventListener('pointerup', () => puzzle.endDrag());
canvas.addEventListener('pointercancel', () => puzzle.endDrag());

// Keyboard: 1 2 3 pick a ring, arrow keys turn it one gentle step at a time.
window.addEventListener('keydown', (event) => {
  if (event.key === '1' || event.key === '2' || event.key === '3') {
    begin();
    puzzle.select(Number(event.key) - 1);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    begin();
    puzzle.nudge(event.key === 'ArrowLeft' ? -1 : 1);
  }
});

soundButton.addEventListener('click', () => {
  sound.start();
  sound.setMuted(!sound.muted);
  soundButton.textContent = sound.muted ? 'sound: off' : 'sound: on';
});

// The frame loop: slow, steady, and capped, so the pace never hurries.
// In the end screenshot the breath is frozen mid-inhale, so the picture is
// the same whenever it is taken.
const frozenBreath = shot === 'end';
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  puzzle.update(dt);
  if (puzzle.completed && puzzle.moonset >= 1 && !breath.active) breath.start();
  if (!frozenBreath) breath.update(dt);
  puzzle.draw(breath.active ? breath : null);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
