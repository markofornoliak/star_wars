export interface FallbackController {
  dispose(): void;
}

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

export function createCanvasFallback(): FallbackController {
  const root = document.documentElement;
  const canvas = document.querySelector<HTMLCanvasElement>('#starfield-fallback');
  if (!canvas) return { dispose() {} };

  root.classList.add('is-lite');
  const context = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D | null;
  if (!context) return { dispose() {} };
  const drawingContext = context;

  let stars: Star[] = [];
  const resize = (): void => {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.max(1, Math.floor(window.innerWidth * ratio));
    canvas.height = Math.max(1, Math.floor(window.innerHeight * ratio));
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    drawingContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = Array.from({ length: Math.min(260, Math.floor((window.innerWidth * window.innerHeight) / 5200)) }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      radius: 0.35 + Math.random() * 1.1,
      alpha: 0.28 + Math.random() * 0.65,
    }));
    draw();
  };

  function draw(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const wash = drawingContext.createRadialGradient(width * 0.72, height * 0.22, 0, width * 0.72, height * 0.22, Math.max(width, height) * 0.85);
    wash.addColorStop(0, '#10213a');
    wash.addColorStop(0.52, '#091321');
    wash.addColorStop(1, '#05070c');
    drawingContext.fillStyle = wash;
    drawingContext.fillRect(0, 0, width, height);
    for (const star of stars) {
      drawingContext.globalAlpha = star.alpha;
      drawingContext.fillStyle = '#d7eaff';
      drawingContext.beginPath();
      drawingContext.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      drawingContext.fill();
    }
    drawingContext.globalAlpha = 1;
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();
  return {
    dispose() {
      window.removeEventListener('resize', resize);
      drawingContext.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
