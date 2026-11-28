export type QualityPreset = 'low' | 'medium' | 'high';

const pixelRatios: Record<QualityPreset, number> = {
  low: 0.75,
  medium: 1,
  high: 1.5,
};

export class QualityManager {
  private preset: QualityPreset;
  private samples = 0;
  private elapsed = 0;
  private frames = 0;
  private lastChange = 0;

  constructor(initial: QualityPreset = 'medium') {
    this.preset = initial;
  }

  get pixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, pixelRatios[this.preset]);
  }

  get particleScale(): number {
    return this.preset === 'low' ? 0.3 : this.preset === 'medium' ? 0.55 : 1;
  }

  get bloomScale(): number {
    return this.preset === 'low' ? 0.45 : this.preset === 'medium' ? 0.7 : 1;
  }

  get current(): QualityPreset {
    return this.preset;
  }

  setPreset(next: QualityPreset): void {
    this.preset = next;
  }

  sample(delta: number): boolean {
    this.frames += 1;
    this.elapsed += delta;
    this.samples += 1;
    if (this.elapsed < 2) return false;

    const fps = this.samples / this.elapsed;
    this.elapsed = 0;
    this.samples = 0;
    if (performance.now() - this.lastChange < 6000) return false;

    if (fps < 42 && this.preset !== 'low') {
      this.preset = this.preset === 'high' ? 'medium' : 'low';
      this.lastChange = performance.now();
      return true;
    }
    if (fps > 57 && this.preset === 'low') {
      this.preset = 'medium';
      this.lastChange = performance.now();
      return true;
    }
    return false;
  }
}
