// The puzzle itself: three slow rings under a moonlit sky, drawn on one canvas.
// Each ring carries one bright key star. Turn a ring until its key star rests
// at the top, on the faint guide line, and the ring settles with a soft chime.
// There is no wrong move: a ring can always be turned again until it rests.

const TAU = Math.PI * 2;
const TOP = -Math.PI / 2;
const ALIGN_TOLERANCE = 0.06;
const RING_RADII = [150, 215, 280];
const RING_STARTS = [1.9, -2.4, 0.7];

// A tiny seeded random, so the starfield is the same on every load.
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function angleDistance(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export class RingPuzzle {
  constructor(canvas, onSettle, onComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSettle = onSettle;
    this.onComplete = onComplete;
    this.width = canvas.width;
    this.height = canvas.height;
    this.centerX = 640;
    this.centerY = 440;
    this.selected = 0;
    this.moonset = 0;
    this.completed = false;
    this.time = 0;

    this.rings = RING_RADII.map((radius, i) => ({
      radius,
      angle: RING_STARTS[i],
      target: RING_STARTS[i],
      settled: false,
      dragging: false,
    }));

    const rand = mulberry32(20261130);
    this.stars = [];
    for (let i = 0; i < 150; i += 1) {
      this.stars.push({
        x: rand() * this.width,
        y: rand() * this.height * 0.72,
        r: 0.5 + rand() * 1.3,
        phase: rand() * TAU,
        speed: 0.2 + rand() * 0.5,
      });
    }
  }

  get settledCount() {
    return this.rings.filter((r) => r.settled).length;
  }

  get progress() {
    return this.settledCount / this.rings.length;
  }

  select(index) {
    if (index >= 0 && index < this.rings.length) this.selected = index;
  }

  // Which ring, if any, is under this canvas point.
  ringAt(x, y) {
    const dx = x - this.centerX;
    const dy = y - this.centerY;
    const dist = Math.hypot(dx, dy);
    let best = -1;
    let bestGap = Infinity;
    this.rings.forEach((ring, i) => {
      const gap = Math.abs(dist - ring.radius);
      if (gap < 26 && gap < bestGap) {
        best = i;
        bestGap = gap;
      }
    });
    return best;
  }

  beginDrag(index) {
    const ring = this.rings[index];
    if (!ring || ring.settled) return false;
    ring.dragging = true;
    this.selected = index;
    return true;
  }

  dragTo(x, y) {
    const ring = this.rings[this.selected];
    if (!ring || !ring.dragging || ring.settled) return;
    const angle = Math.atan2(y - this.centerY, x - this.centerX);
    ring.target = angle;
  }

  endDrag() {
    const ring = this.rings[this.selected];
    if (ring) ring.dragging = false;
  }

  // One gentle nudge, from an arrow key: a small fixed step, never a spin.
  nudge(direction) {
    const ring = this.rings[this.selected];
    if (!ring || ring.settled) return;
    ring.target += direction * 0.045;
  }

  update(dt) {
    this.time += dt;
    let allSettled = true;
    for (const ring of this.rings) {
      if (ring.settled) continue;
      allSettled = false;
      // Unheld rings drift on their own, very slowly: the piece is always
      // turning at a gentle pace, even while the player rests.
      if (!ring.dragging) ring.target += 0.036 * dt;
      // Always take the short way round, so a ring never spins fast.
      ring.angle += angleDistance(ring.target, ring.angle) * 0.08;
      const diff = angleDistance(ring.target, TOP);
      if (Math.abs(diff) < ALIGN_TOLERANCE) {
        ring.target = TOP;
        ring.angle = TOP;
        ring.settled = true;
        this.onSettle(this.settledCount);
        if (this.settledCount === this.rings.length && !this.completed) {
          this.completed = true;
          this.onComplete();
        }
      }
    }
    if (this.completed && this.moonset < 1) {
      this.moonset = Math.min(1, this.moonset + dt / 9);
    }
    return allSettled;
  }

  draw(breath) {
    const ctx = this.ctx;
    const { width, height } = this;
    ctx.clearRect(0, 0, width, height);

    // Night sky.
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0a0f26');
    sky.addColorStop(0.55, '#141c3d');
    sky.addColorStop(1, '#232c52');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // Stars, twinkling slowly.
    for (const star of this.stars) {
      const alpha = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(this.time * star.speed + star.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#dfe4f2';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    this.drawMoon(ctx);

    // Faint guide line: the place every key star is travelling to.
    ctx.save();
    ctx.strokeStyle = 'rgba(223, 228, 242, 0.13)';
    ctx.setLineDash([2, 9]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.centerX, 30);
    ctx.lineTo(this.centerX, this.centerY - RING_RADII[2] - 26);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < this.rings.length; i += 1) {
      this.drawRing(ctx, this.rings[i], i);
    }

    // The breathing circle takes over the centre once the moon has set.
    if (breath) breath.draw(ctx, this.centerX, this.centerY, this.time);
  }

  drawMoon(ctx) {
    const sink = this.moonset * 260;
    const x = 1020;
    const y = 130 + sink;
    const r = 46;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.95 - this.moonset * 0.9);
    ctx.shadowColor = 'rgba(242, 234, 216, 0.55)';
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    // A bite out of the disc makes the crescent.
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x + 20, y - 10, r * 0.92, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawRing(ctx, ring, index) {
    const selected = index === this.selected && !ring.settled;
    ctx.save();
    ctx.lineWidth = selected ? 3 : 2;
    ctx.strokeStyle = ring.settled
      ? 'rgba(242, 212, 146, 0.85)'
      : selected
        ? 'rgba(223, 228, 242, 0.85)'
        : 'rgba(216, 205, 180, 0.42)';
    ctx.beginPath();
    ctx.arc(this.centerX, this.centerY, ring.radius, 0, TAU);
    ctx.stroke();

    // Small studs around the ring, like a wooden mobile.
    for (let k = 0; k < 8; k += 1) {
      const a = ring.angle + (k * TAU) / 8;
      const x = this.centerX + Math.cos(a) * ring.radius;
      const y = this.centerY + Math.sin(a) * ring.radius;
      ctx.fillStyle = 'rgba(216, 205, 180, 0.5)';
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, TAU);
      ctx.fill();
    }

    // The key star, bright and warm, travelling with the ring.
    const kx = this.centerX + Math.cos(ring.angle) * ring.radius;
    const ky = this.centerY + Math.sin(ring.angle) * ring.radius;
    ctx.shadowColor = 'rgba(242, 212, 146, 0.9)';
    ctx.shadowBlur = ring.settled ? 22 : 12;
    ctx.fillStyle = '#f2d492';
    this.drawStar(ctx, kx, ky, ring.settled ? 13 : 10);
    ctx.restore();
  }

  drawStar(ctx, x, y, size) {
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const r = i % 2 === 0 ? size : size * 0.38;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
}
