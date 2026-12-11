export interface SequenceEngineCallbacks {
  onLoadProgress: (percent: number, ready: boolean) => void;
  onFrameChange: (frameIndex: number, scrollProgress: number) => void;
}

const TOTAL_FRAMES = 250;

function framePath(index: number): string {
  const num = String(index).padStart(3, '0');
  return `/frames/ezgif-frame-${num}.jpg`;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Maps normalized scroll progress [0..1] to continuous frame number [1..250].
 * 0.00 -> 0.14 : Frame 1   -> 45   (Assembled rotation)
 * 0.14 -> 0.36 : Frame 45  -> 120  (Crystal lift & disassembly)
 * 0.36 -> 0.68 : Frame 120 -> 250  (Full floating mechanical diagram & detail)
 * 0.68 -> 0.93 : Frame 250 -> 1    (Graceful eased reassembly)
 * 0.93 -> 1.00 : Frame 1           (Sovereign lock)
 */
export function progressToFrame(p: number): number {
  const t = clamp01(p);

  if (t < 0.14) {
    const local = easeInOutCubic(t / 0.14);
    return 1 + local * 44;
  }
  if (t < 0.36) {
    const local = easeInOutCubic((t - 0.14) / 0.22);
    return 45 + local * 75;
  }
  if (t < 0.68) {
    const local = (t - 0.36) / 0.32;
    return 120 + local * 130;
  }
  if (t < 0.93) {
    const local = easeInOutCubic((t - 0.68) / 0.25);
    return 250 - local * 249;
  }
  return 1;
}

export class SequenceCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: SequenceEngineCallbacks;

  private frames: (HTMLImageElement | null)[] = new Array(TOTAL_FRAMES + 1).fill(null);
  private loadedFlags: boolean[] = new Array(TOTAL_FRAMES + 1).fill(false);

  private currentScrollProgress = 0;
  private targetScrollProgress = 0;
  private lastRenderedFrame = -1;

  private pointerX = 0;
  private pointerY = 0;
  private smoothPointerX = 0;
  private smoothPointerY = 0;

  private viewportW = 0;
  private viewportH = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private isPreloadDone = false;

  constructor(canvas: HTMLCanvasElement, callbacks: SequenceEngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
  }

  public init(): void {
    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });

    this.preloadSequence();
    this.startLoop();
  }

  public destroy(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
  }

  public setTargetProgress(progress: number): void {
    this.targetScrollProgress = clamp01(progress);
  }

  public getCurrentFrame(): number {
    return Math.round(progressToFrame(this.currentScrollProgress));
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (window.innerWidth < 768) return;
    this.pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    this.pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  };

  private resize = (): void => {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewportW = window.innerWidth;
    this.viewportH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewportW * this.dpr);
    this.canvas.height = Math.floor(this.viewportH * this.dpr);
    this.canvas.style.width = `${this.viewportW}px`;
    this.canvas.style.height = `${this.viewportH}px`;
    this.lastRenderedFrame = -1;
  };

  private loadFrame(index: number): Promise<void> {
    return new Promise((resolve) => {
      if (this.loadedFlags[index]) {
        resolve();
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.src = framePath(index);
      const finish = () => {
        this.frames[index] = img;
        this.loadedFlags[index] = true;
        resolve();
      };
      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(finish).catch(finish);
        } else {
          finish();
        }
      };
      img.onerror = () => resolve();
    });
  }

  private async preloadSequence(): Promise<void> {
    // Priority keyframes so first paint & coarse scrub feel instant
    const prioritySet = new Set<number>([1, 2, 15, 30, 45, 65, 85, 105, 120, 145, 175, 210, 250]);
    for (let i = 1; i <= TOTAL_FRAMES; i += 8) {
      prioritySet.add(i);
    }

    const priorityList = Array.from(prioritySet).sort((a, b) => a - b);
    let loadedPriority = 0;

    await Promise.all(
      priorityList.map(async (idx) => {
        await this.loadFrame(idx);
        loadedPriority++;
        const pct = Math.round((loadedPriority / priorityList.length) * 100);
        this.callbacks.onLoadProgress(pct, false);
        if (idx === 1) {
          this.lastRenderedFrame = -1;
        }
      })
    );

    this.isPreloadDone = true;
    this.callbacks.onLoadProgress(100, true);

    // Stream remaining frames silently in background batches
    const remaining: number[] = [];
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      if (!prioritySet.has(i)) remaining.push(i);
    }

    const batchSize = 10;
    for (let i = 0; i < remaining.length; i += batchSize) {
      const slice = remaining.slice(i, i + batchSize);
      await Promise.all(slice.map((idx) => this.loadFrame(idx)));
    }
  }

  private findClosestLoadedFrame(desired: number): HTMLImageElement | null {
    const clamped = Math.max(1, Math.min(TOTAL_FRAMES, desired));
    if (this.loadedFlags[clamped] && this.frames[clamped]) {
      return this.frames[clamped];
    }
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const forward = clamped + offset;
      if (forward <= TOTAL_FRAMES && this.loadedFlags[forward] && this.frames[forward]) {
        return this.frames[forward];
      }
      const backward = clamped - offset;
      if (backward >= 1 && this.loadedFlags[backward] && this.frames[backward]) {
        return this.frames[backward];
      }
    }
    return null;
  }

  private startLoop(): void {
    const tick = () => {
      // Smooth spring-like damping toward scroll target
      const diff = this.targetScrollProgress - this.currentScrollProgress;
      if (Math.abs(diff) > 0.00008) {
        this.currentScrollProgress += diff * 0.14;
      } else {
        this.currentScrollProgress = this.targetScrollProgress;
      }

      // Subtle pointer parallax smoothing
      this.smoothPointerX += (this.pointerX - this.smoothPointerX) * 0.08;
      this.smoothPointerY += (this.pointerY - this.smoothPointerY) * 0.08;

      const exactFrame = progressToFrame(this.currentScrollProgress);
      const frameIdx = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(exactFrame)));

      const needsRedraw =
        frameIdx !== this.lastRenderedFrame ||
        Math.abs(diff) > 0.0002 ||
        Math.abs(this.pointerX - this.smoothPointerX) > 0.003;

      if (needsRedraw && this.isPreloadDone) {
        this.renderFrame(frameIdx);
        this.lastRenderedFrame = frameIdx;
        this.callbacks.onFrameChange(frameIdx, this.currentScrollProgress);
      } else if (!this.isPreloadDone && this.loadedFlags[1]) {
        this.renderFrame(1);
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private renderFrame(frameIdx: number): void {
    const img = this.findClosestLoadedFrame(frameIdx);
    const ctx = this.ctx;
    const w = this.viewportW;
    const h = this.viewportH;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Pure obsidian studio floor matching frame edges
    ctx.fillStyle = '#030304';
    ctx.fillRect(0, 0, w, h);

    if (!img || !img.naturalWidth) {
      ctx.restore();
      return;
    }

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    // Adaptive scaling: keep full horizontal exploded width visible without clipping
    const scaleX = w / iw;
    const scaleY = h / ih;
    const isPortraitOrNarrow = w / h < 1.35;
    let baseScale = isPortraitOrNarrow ? scaleX * 0.98 : Math.min(scaleX * 1.02, scaleY * 1.02);

    // Subtle luxury breath zoom when exploded (frames 115..250)
    const explodedFactor = clamp01((frameIdx - 90) / 80);
    const breathScale = 1 + explodedFactor * 0.035;
    const drawScale = baseScale * breathScale;

    const dw = iw * drawScale;
    const dh = ih * drawScale;

    // Subtle parallax offset (max ±7px)
    const offsetX = this.smoothPointerX * -7;
    const offsetY = this.smoothPointerY * -5;

    const dx = (w - dw) * 0.5 + offsetX;
    const dy = (h - dh) * 0.5 + offsetY;

    ctx.drawImage(img, dx, dy, dw, dh);

    // Seamless corner mask covering the subtle bottom-right source watermark in pure black space
    const maskRadius = Math.max(85, dw * 0.11);
    const maskCx = dx + dw * 0.905;
    const maskCy = dy + dh * 0.845;
    const cornerGrad = ctx.createRadialGradient(maskCx, maskCy, 0, maskCx, maskCy, maskRadius);
    cornerGrad.addColorStop(0, 'rgba(3, 3, 4, 1)');
    cornerGrad.addColorStop(0.58, 'rgba(3, 3, 4, 0.98)');
    cornerGrad.addColorStop(1, 'rgba(3, 3, 4, 0)');
    ctx.fillStyle = cornerGrad;
    ctx.beginPath();
    ctx.arc(maskCx, maskCy, maskRadius, 0, Math.PI * 2);
    ctx.fill();

    // Soft outer frame-edge feather so any slight JPEG black variance melts into #030304
    const edgeFeather = Math.max(32, dw * 0.05);
    const topGrad = ctx.createLinearGradient(0, dy, 0, dy + edgeFeather);
    topGrad.addColorStop(0, '#030304');
    topGrad.addColorStop(1, 'rgba(3, 3, 4, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(dx - 4, dy - 4, dw + 8, edgeFeather + 4);

    const botGrad = ctx.createLinearGradient(0, dy + dh - edgeFeather, 0, dy + dh);
    botGrad.addColorStop(0, 'rgba(3, 3, 4, 0)');
    botGrad.addColorStop(1, '#030304');
    ctx.fillStyle = botGrad;
    ctx.fillRect(dx - 4, dy + dh - edgeFeather, dw + 8, edgeFeather + 4);

    ctx.restore();
  }
}
