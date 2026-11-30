// The dimming and the quieting: as rings come to rest, the veil over the
// scene grows darker and the pad sinks lower, both in slow fades. One place
// owns both, so the two halves of winding down always move together.

export class Dimmer {
  constructor(veil, progressEl, sound) {
    this.veil = veil;
    this.progressEl = progressEl;
    this.sound = sound;
  }

  // progress is 0..1: how much of the puzzle has come to rest.
  setCalm(progress) {
    // The veil deepens from barely there to most of the way dark.
    const opacity = 0.1 + 0.6 * progress;
    this.veil.style.opacity = opacity.toFixed(3);
    this.sound.setCalm(progress);
    this.renderProgress(progress);
  }

  // Three small stars at the foot of the screen: lit ones are rings at rest.
  renderProgress(progress) {
    const lit = Math.round(progress * 3);
    this.progressEl.innerHTML = '';
    for (let i = 0; i < 3; i += 1) {
      const span = document.createElement('span');
      span.textContent = '✦';
      span.style.opacity = i < lit ? '1' : '0.25';
      span.style.color = i < lit ? '#f2d492' : '#8fa0c4';
      this.progressEl.appendChild(span);
    }
  }
}
