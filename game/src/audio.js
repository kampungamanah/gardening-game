// Verdant Acres — audio.js
// Every sound is synthesised with WebAudio: no audio files, no network.
// Short effects (plant, water, harvest, coin, pest, error, day jingle) plus a
// soft pentatonic pluck loop that plays while the garden is open.

const MUSIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const MUSIC_STEP_SECONDS = 0.42;

export class GardenAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  /** Must be called from a user gesture the first time; safe to call again. */
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    if (!this.context || !this.master) return;
    const start = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  noise(seconds, volume, when = 0, lowpass = 1200) {
    if (!this.context || !this.master) return;
    const start = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  plant() {
    this.tone(320, 0.12, 'sine', 0.25, 0, 520);
    this.tone(640, 0.1, 'triangle', 0.12, 0.05);
  }

  till() {
    this.noise(0.14, 0.22, 0, 500);
    this.tone(140, 0.1, 'triangle', 0.18, 0, 90);
  }

  water() {
    this.noise(0.35, 0.16, 0, 2400);
    this.tone(900, 0.3, 'sine', 0.05, 0.02, 500);
  }

  harvest() {
    this.tone(660, 0.09, 'triangle', 0.2);
    this.tone(880, 0.09, 'triangle', 0.2, 0.08);
    this.tone(1174, 0.16, 'triangle', 0.2, 0.16);
  }

  coin() {
    this.tone(1318, 0.1, 'sine', 0.18);
    this.tone(1760, 0.18, 'sine', 0.16, 0.07);
  }

  pest() {
    this.tone(220, 0.25, 'sawtooth', 0.08, 0, 110);
  }

  net() {
    this.noise(0.12, 0.2, 0, 3000);
    this.tone(500, 0.12, 'triangle', 0.15, 0.05, 900);
  }

  error() {
    this.tone(180, 0.16, 'square', 0.08, 0, 140);
  }

  refill() {
    this.noise(0.3, 0.12, 0, 1800);
    this.tone(700, 0.2, 'sine', 0.08, 0.1, 1100);
  }

  dayJingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => this.tone(freq, 0.22, 'triangle', 0.16, i * 0.11));
  }

  winJingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
    notes.forEach((freq, i) => this.tone(freq, 0.3, 'triangle', 0.18, i * 0.13));
  }

  startMusic() {
    if (!this.context || this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const step = this.musicStep;
      this.musicStep += 1;
      // A sparse pentatonic walk: a note most steps, a rest now and then.
      if (step % 8 === 6) return;
      const note = MUSIC_NOTES[(step * 2 + Math.floor(step / 4)) % MUSIC_NOTES.length];
      this.tone(note, 0.5, 'sine', 0.05);
      if (step % 4 === 0) this.tone(note / 2, 0.7, 'sine', 0.04);
    }, MUSIC_STEP_SECONDS * 1000);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
