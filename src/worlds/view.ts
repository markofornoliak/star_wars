import { paintBackdrop } from "./backdrop";
import { CanvasRenderer } from "./canvas2d";
import { clamp, geometry, PROFILES, transitionTime } from "./scene";
import type { Scene, Shot, Texture } from "./scene";
import type { GpuRenderer } from "./webgl";
import type { WorldId } from "../data/planets";

export class WorldsView {
  private canvas: HTMLCanvasElement;
  private renderer: CanvasRenderer;
  private gpu?: GpuRenderer;
  private gpuPending = false;
  private gpuBlocked = false;
  private quality = 1;
  private fpsSamples: number[] = [];
  private slowerFrames = 0;
  private previousAngle = 0;
  private gpuWarmup = 0;
  private nextCanvasDraw = -1;
  private worker = new Worker(new URL("./texture.worker.ts", import.meta.url), {
    type: "module",
  });
  private maps = new Map<WorldId, Texture>();
  private requested = new Set<WorldId>();
  private scene?: Scene;
  private previous?: Scene;
  private wanted: WorldId;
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

  constructor(
    private stage: HTMLElement,
    private motion: MediaQueryList,
    initial: WorldId,
  ) {
    this.wanted = initial;
    this.canvas = stage.querySelector("canvas")!;
    this.renderer = new CanvasRenderer(this.canvas);
    this.stage.dataset.renderer = "2d";
    if (motion.matches) this.stage.dataset.fallback = "reduced-motion";
    this.stage.dataset.renderer = "2d";
    this.worker.onmessage = ({
      data,
    }: MessageEvent<{ id: WorldId; texture: Texture }>) => {
      this.maps.set(data.id, data.texture);
      if (data.id === this.wanted) this.activate(data.id);
    };
    this.worker.onerror = () => {
      this.stage.dataset.renderError = "texture";
    };
    this.motion.addEventListener("change", () => {
      this.previous = undefined;
      this.transition = -1;
      if (motion.matches) this.useCanvas("reduced-motion");
      this.renderer.invalidate();
      this.schedule();
    });
    new ResizeObserver(() => this.resize()).observe(stage);
    document.addEventListener("visibilitychange", () => this.schedule());
    this.resize();
    this.preload(initial);
  }

  select(id: WorldId, direction: number) {
    this.direction = direction;
    this.wanted = id;
    if (this.maps.has(id)) this.activate(id);
    else this.preload(id);
  }

  private preload(id: WorldId) {
    if (this.requested.has(id)) return;
    this.requested.add(id);
    this.worker.postMessage(id);
  }

  setVisible(visible: boolean) {
    this.visible = visible;
    this.schedule();
  }

  private resize() {
    this.width = Math.max(1, this.stage.clientWidth);
    this.height = Math.max(1, this.stage.clientHeight);
    this.ratio = Math.min(2, window.devicePixelRatio || 1);
    this.resizeRenderer();
    this.fpsSamples.length = 0;
    this.gpuWarmup = 8;
    if (this.scene) this.scene = this.makeScene(this.scene.id);
    if (this.previous) this.previous = this.makeScene(this.previous.id);
    this.schedule();
  }

  private resizeRenderer() {
    this.nextCanvasDraw = -1;
    if (this.gpu)
      this.gpu.resize(this.width, this.height, this.ratio * this.quality);
    else this.renderer.resize(this.width, this.height, this.ratio);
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
      gpu.resize(this.width, this.height, this.ratio);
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
    }
  }

  private useCanvas(reason: string) {
    this.stage.dataset.renderer = "2d";
    this.stage.dataset.fallback = reason;
    if (reason !== "reduced-motion") this.gpuBlocked = true;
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
    this.slowerFrames =
      delta > 20 ? this.slowerFrames + 1 : Math.max(0, this.slowerFrames - 1);
    if (this.slowerFrames >= 6 && this.quality > 0.38) {
      this.quality = Math.max(0.38, this.quality * 0.8);
      this.slowerFrames = 0;
      this.fpsSamples.length = 0;
      this.gpuWarmup = 8;
      this.resizeRenderer();
      return;
    }
    this.fpsSamples.push(delta);
    if (this.fpsSamples.length < 65) return;
    const fps =
      1000 /
      (this.fpsSamples.reduce((sum, value) => sum + value, 0) /
        this.fpsSamples.length);
    this.stage.dataset.fps = fps.toFixed(1);
    this.stage.dataset.renderScale = this.quality.toFixed(2);
    this.fpsSamples.length = 0;
    if (fps < 30) this.useCanvas("performance");
  }

  private makeScene(id: WorldId): Scene {
    return {
      id,
      map: this.maps.get(id)!,
      sky: paintBackdrop(id, this.width, this.height),
      sphere: geometry(id, this.width, this.height),
    };
  }

  private activate(id: WorldId) {
    if (this.scene?.id === id) return;
    this.previous = this.motion.matches ? undefined : this.scene;
    this.previousAngle = this.previous
      ? PROFILES[this.previous.id].rotation +
        (this.clock - this.activeSince) / 120000
      : 0;
    this.scene = this.makeScene(id);
    this.nextCanvasDraw = -1;
    this.gpuWarmup = 8;
    this.fpsSamples.length = 0;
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
        PROFILES[this.scene.id].rotation +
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
    if (!this.motion.matches) this.schedule();
    else this.lastFrame = 0;
  };
}
