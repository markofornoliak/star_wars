import { paintBackdrop } from "./backdrop";
import { CanvasRenderer } from "./canvas2d";
import { clamp, geometry, transitionTime, worldLook } from "./scene";
import type { Scene, Shot, Texture, WorldLook } from "./scene";
import type { GpuRenderer } from "./webgl";

const maxRasterRadius = 210;
const minimumQuality = 0.38;

export class WorldsView {
  private canvas: HTMLCanvasElement;
  private renderer: CanvasRenderer;
  private gpu?: GpuRenderer;
  private gpuPending = false;
  private gpuBlocked = false;
  private quality = 1;
  private fpsSamples: number[] = [];
  private slowWindows = 0;
  private previousAngle = 0;
  private gpuWarmup = 0;
  private nextCanvasDraw = -1;
  private worker = new Worker(new URL("./texture.worker.ts", import.meta.url), {
    type: "module",
  });
  private maps = new Map<string, Texture>();
  private requested = new Set<string>();
  private scene?: Scene;
  private previous?: Scene;
  private wanted: string;
  private looks = new Map<string, WorldLook>();
  private direction = 1;
  private width = 1;
  private height = 1;
  private ratio = 1;
  private visible = false;
  private tick = 0;
  private lastFrame = 0;
  private clock = 0;
  private transition = -1;
  private activeSince = 0;
  private frozenAngle = 0;
  private observer: ResizeObserver;
  private listeners = new AbortController();

  constructor(
    private stage: HTMLElement,
    private motion: MediaQueryList,
    initial: string,
    initialClass = "rock",
  ) {
    this.wanted = initial;
    this.looks.set(initial, worldLook(initial, initialClass));
    this.canvas = stage.querySelector("canvas")!;
    this.renderer = new CanvasRenderer(this.canvas);
    this.stage.dataset.renderer = "2d";
    if (motion.matches) this.stage.dataset.fallback = "reduced-motion";
    this.worker.onmessage = ({
      data,
    }: MessageEvent<{ id: string; texture: Texture }>) => {
      while (this.maps.size >= 4) {
        const stale = [...this.maps.keys()].find(
          (id) => id !== this.scene?.id && id !== this.wanted,
        );
        if (!stale) break;
        this.maps.delete(stale);
        this.requested.delete(stale);
      }
      this.maps.set(data.id, data.texture);
      if (data.id === this.wanted) this.activate(data.id);
    };
    this.worker.onerror = () => {
      this.stage.dataset.renderError = "texture";
    };
    this.motion.addEventListener(
      "change",
      () => {
        this.previous = undefined;
        this.transition = -1;
        if (motion.matches) this.useCanvas("reduced-motion");
        this.renderer.invalidate();
        this.schedule();
      },
      { signal: this.listeners.signal },
    );
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(stage);
    document.addEventListener("visibilitychange", () => this.schedule(), {
      signal: this.listeners.signal,
    });
    this.resize();
    this.preload(initial);
  }

  dispose() {
    this.visible = false;
    cancelAnimationFrame(this.tick);
    this.listeners.abort();
    this.observer.disconnect();
    this.worker.terminate();
    this.gpu?.dispose();
    this.gpu = undefined;
  }

  select(id: string, direction: number, planetClass = "rock") {
    this.direction = direction;
    this.wanted = id;
    if (!this.looks.has(id)) this.looks.set(id, worldLook(id, planetClass));
    if (this.maps.has(id)) this.activate(id);
    else this.preload(id);
  }

  private preload(id: string) {
    if (this.requested.has(id)) return;
    this.requested.add(id);
    this.worker.postMessage(this.looks.get(id));
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    if (!visible && this.gpu) this.useCanvas("offscreen");
    this.schedule();
  }

  private resize() {
    this.width = Math.max(1, this.stage.clientWidth);
    this.height = Math.max(1, this.stage.clientHeight);
    this.ratio = Math.min(2, window.devicePixelRatio || 1);
    if (this.scene) this.scene = this.makeScene(this.scene.id);
    if (this.previous) this.previous = this.makeScene(this.previous.id);
    this.resizeRenderer();
    this.resetTiming();
    this.schedule();
  }

  private resizeRenderer() {
    this.nextCanvasDraw = -1;
    if (this.gpu) this.gpu.resize(this.width, this.height, this.gpuRatio());
    else this.renderer.resize(this.width, this.height, this.ratio);
  }

  private gpuRatio() {
    // Limit the cost of the largest sphere before timing the GPU at screen refresh.
    const radius = this.scene?.sphere[2] ?? maxRasterRadius;
    return Math.min(this.ratio, maxRasterRadius / radius) * this.quality;
  }

  private resetTiming() {
    this.fpsSamples.length = 0;
    this.slowWindows = 0;
    this.gpuWarmup = 8;
  }

  private async tryGpu(shots: readonly Shot[]) {
    if (this.motion.matches || this.gpuBlocked || this.gpuPending || this.gpu)
      return;
    this.gpuPending = true;
    try {
      const { GpuRenderer } = await import("./webgl");
      if (
        this.motion.matches ||
        document.hidden ||
        !this.visible ||
        this.scene !== shots.at(-1)?.scene
      ) {
        this.schedule();
        return;
      }
      const canvas = this.canvas.cloneNode() as HTMLCanvasElement;
      const gpu = new GpuRenderer(canvas);
      gpu.resize(this.width, this.height, this.gpuRatio());
      gpu.draw(shots, this.clock);
      canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        if (this.gpu === gpu) this.useCanvas("context-lost");
      });
      this.canvas.replaceWith(canvas);
      this.canvas = canvas;
      this.gpu = gpu;
      this.gpuWarmup = 10;
      this.stage.dataset.renderer = "webgl";
      delete this.stage.dataset.fallback;
    } catch {
      this.useCanvas("unavailable");
    } finally {
      this.gpuPending = false;
      if (!this.gpuBlocked) this.schedule();
    }
  }

  private useCanvas(reason: string) {
    this.stage.dataset.renderer = "2d";
    this.stage.dataset.fallback = reason;
    if (reason !== "reduced-motion" && reason !== "offscreen")
      this.gpuBlocked = true;
    if (!this.gpu) return;
    this.frozenAngle = (this.clock - this.activeSince) / 120000;
    this.gpu.dispose();
    this.gpu = undefined;
    const canvas = this.canvas.cloneNode() as HTMLCanvasElement;
    canvas.style.backgroundImage = "";
    this.renderer = new CanvasRenderer(canvas);
    this.canvas.replaceWith(canvas);
    this.canvas = canvas;
    this.resizeRenderer();
    this.schedule();
  }

  private measure(delta: number) {
    if (this.gpuWarmup > 0) {
      this.gpuWarmup--;
      return;
    }
    if (!delta) return;
    this.fpsSamples.push(delta);
    if (this.fpsSamples.length < 36) return;
    const slowFrames = this.fpsSamples.filter((time) => time > 20);
    const fps =
      (1000 * this.fpsSamples.length) /
      this.fpsSamples.reduce((sum, value) => sum + value, 0);
    this.stage.dataset.fps = fps.toFixed(1);
    this.stage.dataset.renderScale = (this.gpuRatio() / this.ratio).toFixed(2);
    this.fpsSamples.length = 0;

    // Repeated delays above 20 ms lower raster cost.
    if (slowFrames.length >= 2 && fps < 59 && this.quality > minimumQuality) {
      this.quality = Math.max(minimumQuality, this.quality * 0.8);
      this.resetTiming();
      this.resizeRenderer();
      return;
    }
    this.slowWindows = fps < 30 ? this.slowWindows + 1 : 0;
    if (this.slowWindows === 2) this.useCanvas("performance");
  }

  private makeScene(id: string): Scene {
    const profile = this.looks.get(id)!.profile;
    return {
      id,
      profile,
      map: this.maps.get(id)!,
      sky: paintBackdrop(id, profile, this.width, this.height),
      sphere: geometry(profile, this.width, this.height),
    };
  }

  private activate(id: string) {
    if (this.scene?.id === id) return;
    this.previous = this.motion.matches ? undefined : this.scene;
    this.previousAngle = this.previous
      ? this.previous.profile.rotation +
        (this.clock - this.activeSince) / 120000
      : 0;
    this.scene = this.makeScene(id);
    this.nextCanvasDraw = -1;
    this.resetTiming();
    if (this.gpu) this.resizeRenderer();
    this.transition = this.previous ? this.clock : -1;
    this.activeSince = this.clock;
    this.frozenAngle = 0;
    delete this.stage.dataset.fps;
    this.schedule();
  }

  private schedule() {
    if (!this.visible || document.hidden) {
      cancelAnimationFrame(this.tick);
      this.tick = 0;
      this.lastFrame = 0;
    } else if (this.scene && !this.tick) {
      this.tick = requestAnimationFrame(this.frame);
    }
  }

  private frame = (timestamp: number) => {
    this.tick = 0;
    if (!this.visible || document.hidden || !this.scene) return;
    const delta = this.lastFrame ? timestamp - this.lastFrame : 0;
    this.lastFrame = timestamp;
    if (!this.motion.matches) this.clock += Math.min(55, delta);
    const elapsed = this.clock - this.transition;
    const shift = this.width * 0.74 * this.direction;
    const progress = this.transition < 0 ? 1 : clamp(elapsed / transitionTime);
    const ease = progress * progress * (3 - 2 * progress);
    const shots: Shot[] = [];
    if (this.previous && progress < 1) {
      shots.push({
        scene: this.previous,
        offset: -shift * ease,
        opacity: 1 - ease,
        angle: this.previousAngle,
      });
    } else {
      if (this.previous) this.nextCanvasDraw = -1;
      this.previous = undefined;
    }
    shots.push({
      scene: this.scene,
      offset: this.previous ? shift * (1 - ease) : 0,
      opacity: this.previous ? ease : 1,
      angle:
        this.scene.profile.rotation +
        (this.gpu
          ? (this.clock - this.activeSince) / 120000
          : this.frozenAngle),
    });
    if (this.gpu) {
      this.gpu.draw(shots, this.clock);
      if (progress === 1) this.measure(delta);
    } else if (
      this.motion.matches ||
      progress < 1 ||
      timestamp >= this.nextCanvasDraw ||
      delta === 0
    ) {
      this.renderer.draw(
        this.width,
        this.height,
        shots,
        this.clock,
        this.motion.matches,
      );
      this.nextCanvasDraw = timestamp + 112;
    }
    if (progress === 1) {
      this.stage.dataset.renderedWorld = this.scene.id;
      if (!this.gpu) void this.tryGpu(shots);
    }
    if (
      !this.motion.matches &&
      (this.gpu || progress < 1 || (!this.gpuBlocked && !this.gpuPending))
    )
      this.schedule();
    else this.lastFrame = 0;
  };
}
