// The closing breathing cue: once every ring is at rest and the moon has
// set, the screen breathes with the player. Inhale for four slow seconds as
// the circle grows, exhale for six as it shrinks, three rounds, and then
// one quiet line. Nothing else asks for attention after that.

const INHALE_SECONDS = 4;
const EXHALE_SECONDS = 6;
const CYCLES = 3;

export class BreathCue {
  constructor(wordsEl, sound) {
    this.wordsEl = wordsEl;
    this.sound = sound;
    this.active = false;
    this.done = false;
    this.elapsed = 0;
    this.phase = '';
    this.shownWord = '';
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.elapsed = 0;
    this.phase = 'in';
    this.showWord('breathe in…');
    this.sound.breathTone(INHALE_SECONDS);
  }

  // For screenshots: place the cue mid-inhale so the picture reads at once.
  jumpTo(seconds) {
    this.active = true;
    this.elapsed = seconds;
    this.phase = 'in';
    this.showWord('breathe in…');
  }

  showWord(word) {
    if (word === this.shownWord) return;
    this.shownWord = word;
    this.wordsEl.textContent = word;
    this.wordsEl.classList.add('show');
  }

  update(dt) {
    if (!this.active || this.done) return;
    this.elapsed += dt;
    const cycleLength = INHALE_SECONDS + EXHALE_SECONDS;
    const total = CYCLES * cycleLength;
    if (this.elapsed >= total) {
      this.done = true;
      this.showWord('Good night.');
      return;
    }
    const inCycle = this.elapsed % cycleLength;
    if (inCycle < INHALE_SECONDS) {
      if (this.phase !== 'in') {
        this.phase = 'in';
        this.showWord('breathe in…');
        this.sound.breathTone(INHALE_SECONDS);
      }
    } else if (this.phase !== 'out') {
      this.phase = 'out';
      this.showWord('breathe out…');
    }
  }

  // 0 when the circle is smallest, 1 when it is fullest.
  get fullness() {
    if (!this.active) return 0;
    const cycleLength = INHALE_SECONDS + EXHALE_SECONDS;
    const inCycle = this.elapsed % cycleLength;
    if (this.done) return 0.15;
    if (inCycle < INHALE_SECONDS) {
      const t = inCycle / INHALE_SECONDS;
      return t * t * (3 - 2 * t);
    }
    const t = (inCycle - INHALE_SECONDS) / EXHALE_SECONDS;
    return 1 - t * t * (3 - 2 * t);
  }

  draw(ctx, cx, cy) {
    if (!this.active) return;
    const radius = 62 + this.fullness * 88;
    const glow = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius);
    glow.addColorStop(0, 'rgba(242, 234, 216, 0.30)');
    glow.addColorStop(0.75, 'rgba(242, 234, 216, 0.12)');
    glow.addColorStop(1, 'rgba(242, 234, 216, 0)');
    ctx.save();
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 234, 216, 0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}
