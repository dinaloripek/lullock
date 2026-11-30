// Lullock's sound: one soft pad chord and a single chime, all synthesized
// with WebAudio. No audio files, no network. The pad starts low and quiet
// and gets quieter still as the puzzle settles, so the room itself seems to
// fall asleep. Audio only starts after a first gesture, as browsers require.

export class LullockSound {
  constructor() {
    this.context = null;
    this.padGain = null;
    this.muted = false;
    this.started = false;
  }

  // Call from a click or keypress. Safe to call more than once.
  start() {
    if (this.started) return;
    this.started = true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    this.context = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);

    // A slow major-seventh pad: root, fifth, major seventh, an octave up.
    // Sine waves through a low-pass filter, so nothing ever sounds sharp.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    filter.connect(master);

    const frequencies = [174.61, 261.63, 329.63, 523.25];
    for (const freq of frequencies) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = (Math.random() - 0.5) * 4;
      const voice = ctx.createGain();
      voice.gain.value = 0.16;
      osc.connect(voice);
      voice.connect(filter);
      osc.start();
    }

    this.padGain = master;
    // Fade the pad in over six slow seconds.
    master.gain.linearRampToValueAtTime(0.085, ctx.currentTime + 6);
  }

  // progress is 0..1: how much of the puzzle has come to rest.
  // The pad sinks from its opening level to barely a whisper.
  setCalm(progress) {
    if (!this.padGain || !this.context) return;
    const level = 0.085 * (1 - 0.72 * progress);
    this.padGain.gain.linearRampToValueAtTime(
      this.muted ? 0 : level,
      this.context.currentTime + 2.5,
    );
  }

  // One soft chime when a ring settles: a high sine that decays slowly.
  chime() {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 784;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 3.4);
  }

  // A breath tone: a low sine that swells with the inhale and fades out.
  breathTone(seconds) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 220;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.05, t + seconds * 0.6);
    gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.1);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.padGain && this.context) {
      this.padGain.gain.linearRampToValueAtTime(
        muted ? 0 : 0.05,
        this.context.currentTime + 0.8,
      );
    }
  }
}
