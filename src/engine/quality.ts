export type QualityPreset = 'low' | 'medium' | 'high';
export type QualityPreference = 'auto' | 'low' | 'high';

const pixelRatios: Record<QualityPreset, number> = { low: 0.75, medium: 1, high: 1.75 };

export class QualityManager {
  private preference: QualityPreference;
  private preset: QualityPreset;
  private samples = 0;
  private elapsed = 0;
  private lastChange = 0;

  constructor(preference: QualityPreference = 'auto', mobile = false) {
    this.preference = preference;
    this.preset = preference === 'low' ? 'low' : preference === 'high' ? 'high' : mobile ? 'medium' : 'high';
  }

  get pixelRatio(): number { return Math.min(window.devicePixelRatio || 1, 2, pixelRatios[this.preset]); }
  get particleScale(): number { return this.preset === 'low' ? 0.3 : this.preset === 'medium' ? 0.4 : 1; }
  get bloomScale(): number { return this.preset === 'low' ? 0.4 : this.preset === 'medium' ? 0.65 : 1; }
  get current(): QualityPreset { return this.preset; }
  get mode(): QualityPreference { return this.preference; }

  setPreference(next: QualityPreference, mobile = false): boolean {
    const previous = this.preset;
    this.preference = next;
    this.preset = next === 'low' ? 'low' : next === 'high' ? 'high' : mobile ? 'medium' : 'high';
    this.samples = 0;
    this.elapsed = 0;
    this.lastChange = performance.now();
    return previous !== this.preset;
  }

  sample(delta: number): boolean {
    if (this.preference !== 'auto') return false;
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