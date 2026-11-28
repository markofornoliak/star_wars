export class SpaceAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private hum: OscillatorNode[] = [];
  private bladeOscillator: OscillatorNode | null = null;
  private bladeGain: GainNode | null = null;

  enable(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0.16;
    master.connect(context.destination);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 170;
    filter.Q.value = 0.45;
    filter.connect(master);

    const oscillatorA = context.createOscillator();
    oscillatorA.type = 'sine';
    oscillatorA.frequency.value = 42;
    const gainA = context.createGain();
    gainA.gain.value = 0.16;
    oscillatorA.connect(gainA);
    gainA.connect(filter);
    oscillatorA.start();

    const oscillatorB = context.createOscillator();
    oscillatorB.type = 'triangle';
    oscillatorB.frequency.value = 61.7;
    const gainB = context.createGain();
    gainB.gain.value = 0.045;
    oscillatorB.connect(gainB);
    gainB.connect(filter);
    oscillatorB.start();

    this.context = context;
    this.master = master;
    this.hum = [oscillatorA, oscillatorB];
    void context.resume();
  }

  disable(): void {
    const context = this.context;
    this.context = null;
    this.master = null;
    this.hum = [];
    this.stopBlade();
    if (context) void context.close();
  }

  playJump(): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master || context.state !== 'running') return;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(190, now);
    oscillator.frequency.exponentialRampToValueAtTime(28, now + 0.72);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(95, now + 0.68);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + 0.86);
  }

  setBlade(active: boolean): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master || context.state !== 'running') return;
    if (!active) {
      this.stopBlade();
      return;
    }
    if (this.bladeOscillator) return;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 94;
    filter.type = 'lowpass';
    filter.frequency.value = 430;
    gain.gain.value = 0.0001;
    oscillator.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    oscillator.start();
    gain.gain.setTargetAtTime(0.055, context.currentTime, 0.12);
    this.bladeOscillator = oscillator;
    this.bladeGain = gain;
  }

  private stopBlade(): void {
    if (!this.bladeOscillator || !this.context) return;
    const oscillator = this.bladeOscillator;
    const gain = this.bladeGain;
    const context = this.context;
    this.bladeOscillator = null;
    this.bladeGain = null;
    if (gain) gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.06);
    window.setTimeout(() => {
      try { oscillator.stop(); } catch { /* Oscillator may already be stopped. */ }
      oscillator.disconnect();
    }, 350);
  }
}
