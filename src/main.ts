import './style.css';
import {
  ANATOMY_COMPONENTS,
  CHAPTERS,
  EDITORIAL_RANGES,
  SPEC_CARDS,
  type AnatomyComponent,
} from './data/horology';
import { SequenceCanvasEngine } from './engine/sequenceCanvas';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function computeBeatEnvelope(
  progress: number,
  start: number,
  peakStart: number,
  peakEnd: number,
  end: number
): { opacity: number; translateY: number; active: boolean } {
  if (progress <= start || progress >= end) {
    const dir = progress <= start ? 16 : -16;
    return { opacity: 0, translateY: dir, active: false };
  }
  if (progress < peakStart) {
    const t = clamp01((progress - start) / Math.max(0.0001, peakStart - start));
    const eased = 1 - Math.pow(1 - t, 3);
    return { opacity: eased, translateY: (1 - eased) * 18, active: eased > 0.35 };
  }
  if (progress <= peakEnd) {
    return { opacity: 1, translateY: 0, active: true };
  }
  const t = clamp01((progress - peakEnd) / Math.max(0.0001, end - peakEnd));
  const eased = t * t * t;
  return { opacity: 1 - eased, translateY: -eased * 16, active: 1 - eased > 0.35 };
}

class RoyalWatchesApp {
  private engine: SequenceCanvasEngine | null = null;
  private scrollyStage = document.getElementById('scrolly-stage') as HTMLElement;
  private canvas = document.getElementById('watch-canvas') as HTMLCanvasElement;

  private preloader = document.getElementById('preloader') as HTMLElement;
  private preloaderRing = document.getElementById('preloader-ring') as unknown as SVGCircleElement;
  private preloaderPercent = document.getElementById('preloader-percent') as HTMLElement;
  private preloaderStatus = document.getElementById('preloader-status') as HTMLElement;

  private topNav = document.getElementById('top-nav') as HTMLElement;
  private scrollCue = document.getElementById('scroll-cue') as HTMLElement;
  private calloutsWrap = document.getElementById('mechanical-callouts') as HTMLElement;
  private calloutNodes = Array.from(document.querySelectorAll<HTMLElement>('.callout'));

  private beatEls = Array.from(document.querySelectorAll<HTMLElement>('.beat'));
  private telemetryRail = document.getElementById('telemetry-rail') as HTMLElement;
  private telemetryChapter = document.getElementById('telemetry-chapter') as HTMLElement;
  private telemetryFrame = document.getElementById('telemetry-frame') as HTMLElement;
  private telemetryFill = document.getElementById('telemetry-fill') as HTMLElement;
  private telemetryPips = Array.from(document.querySelectorAll<HTMLElement>('.telemetry-pip'));

  private stageProgressFill = document.getElementById('stage-progress-fill') as HTMLElement;
  private stagePhaseLabel = document.getElementById('stage-phase-label') as HTMLElement;

  private anatomyHotspots = document.getElementById('anatomy-hotspots') as HTMLElement;
  private inspectorCode = document.getElementById('inspector-code') as HTMLElement;
  private inspectorMaterial = document.getElementById('inspector-material') as HTMLElement;
  private inspectorTitle = document.getElementById('inspector-title') as HTMLElement;
  private inspectorDesc = document.getElementById('inspector-desc') as HTMLElement;
  private inspectorMetrics = document.getElementById('inspector-metrics') as HTMLElement;
  private inspectorPills = document.getElementById('inspector-pills') as HTMLElement;

  private specsGrid = document.getElementById('specs-grid') as HTMLElement;

  private modal = document.getElementById('viewing-modal') as HTMLElement;
  private modalFormView = document.getElementById('modal-form-view') as HTMLElement;
  private modalSuccessView = document.getElementById('modal-success-view') as HTMLElement;
  private modalSuccessCopy = document.getElementById('modal-success-copy') as HTMLElement;
  private conciergeForm = document.getElementById('concierge-form') as HTMLFormElement;

  private isReady = false;

  public mount(): void {
    this.buildAnatomyExplorer();
    this.buildSpecsGrid();
    this.bindNavigation();
    this.bindModal();
    this.bindRevealObservers();

    this.engine = new SequenceCanvasEngine(this.canvas, {
      onLoadProgress: (pct, ready) => this.handlePreloadProgress(pct, ready),
      onFrameChange: (frameIdx, progress) => this.syncUiToStage(frameIdx, progress),
    });

    this.engine.init();
    window.addEventListener('scroll', this.handleScroll, { passive: true });
    window.addEventListener('resize', this.handleScroll, { passive: true });
    this.handleScroll();
  }

  private handlePreloadProgress(pct: number, ready: boolean): void {
    const circumference = 182.21;
    const offset = circumference - (pct / 100) * circumference;
    if (this.preloaderRing) {
      this.preloaderRing.style.strokeDashoffset = String(offset);
    }
    this.preloaderPercent.textContent = `${String(pct).padStart(2, '0')}%`;

    if (ready && !this.isReady) {
      this.isReady = true;
      this.preloaderStatus.textContent = 'CALIBRE READY';
      setTimeout(() => {
        this.preloader.classList.add('is-hidden');
        document.body.classList.add('is-loaded');
        this.syncUiToStage(1, this.computeStageProgress());
      }, 260);
    }
  }

  private computeStageProgress(): number {
    const rect = this.scrollyStage.getBoundingClientRect();
    const scrollable = Math.max(1, this.scrollyStage.offsetHeight - window.innerHeight);
    return clamp01(-rect.top / scrollable);
  }

  private handleScroll = (): void => {
    const progress = this.computeStageProgress();
    this.engine?.setTargetProgress(progress);

    // Elevate nav once user scrolls past initial hero breath
    if (window.scrollY > 40) {
      this.topNav.classList.add('is-scrolled');
    } else {
      this.topNav.classList.remove('is-scrolled');
    }

    // Hide right-hand telemetry rail once past the scrolly stage into lower editorial sections
    const rect = this.scrollyStage.getBoundingClientRect();
    if (rect.bottom < window.innerHeight * 0.45) {
      this.telemetryRail.classList.add('is-dimmed');
    } else {
      this.telemetryRail.classList.remove('is-dimmed');
    }

    this.syncUiToStage(this.engine?.getCurrentFrame() ?? 1, progress);
  };

  private syncUiToStage(frameIdx: number, progress: number): void {
    // Scroll cue fades swiftly after 2.5% scroll
    const cueOpacity = clamp01(1 - progress / 0.035);
    this.scrollCue.style.opacity = String(cueOpacity);
    this.scrollCue.style.pointerEvents = cueOpacity > 0.1 ? 'auto' : 'none';

    // Editorial beats interpolation
    EDITORIAL_RANGES.forEach((range) => {
      const el = this.beatEls[range.beatIndex];
      if (!el) return;
      const env = computeBeatEnvelope(
        progress,
        range.start,
        range.peakStart,
        range.peakEnd,
        range.end
      );
      el.style.opacity = env.opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${env.translateY.toFixed(2)}px, 0)`;
      el.style.pointerEvents = env.active ? 'auto' : 'none';
    });

    // Floating Mechanical Callouts appear cleanly during Chapter IV (0.525 .. 0.705)
    // leaving Chapter III's top-left editorial intro 100% unobstructed
    const calloutStrength = computeBeatEnvelope(progress, 0.52, 0.555, 0.665, 0.705);
    this.calloutsWrap.style.opacity = calloutStrength.opacity.toFixed(3);
    this.calloutsWrap.classList.toggle('is-visible', calloutStrength.active);

    this.calloutNodes.forEach((node, idx) => {
      const staggerStart = 0.525 + idx * 0.01;
      const local = clamp01((progress - staggerStart) / 0.04);
      const fadeOut = clamp01((0.705 - progress) / 0.04);
      const alpha = Math.min(local, fadeOut);
      node.style.opacity = alpha.toFixed(3);
      node.style.transform = `translate(-50%, -50%) translateY(${((1 - alpha) * 10).toFixed(1)}px)`;
    });

    // Chapter Telemetry & Bottom Scrub Bar
    let activeChapter = CHAPTERS[0];
    for (const ch of CHAPTERS) {
      if (progress >= ch.start) {
        activeChapter = ch;
      }
    }

    this.telemetryChapter.textContent = activeChapter.label;
    this.telemetryFrame.textContent = `FRM ${String(frameIdx).padStart(3, '0')}`;
    this.telemetryFill.style.height = `${(progress * 100).toFixed(1)}%`;

    this.telemetryPips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx === activeChapter.pipIndex);
      pip.classList.toggle('passed', idx < activeChapter.pipIndex);
    });

    this.stageProgressFill.style.width = `${(progress * 100).toFixed(2)}%`;
    this.stagePhaseLabel.textContent = activeChapter.phaseLabel;
  }

  private scrollToStageProgress(targetProgress: number): void {
    const stageTop = this.scrollyStage.offsetTop;
    const scrollable = Math.max(1, this.scrollyStage.offsetHeight - window.innerHeight);
    const y = stageTop + scrollable * clamp01(targetProgress);
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  private bindNavigation(): void {
    document.querySelectorAll<HTMLElement>('[data-scroll-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.scrollTarget ?? '0');
        this.scrollToStageProgress(val);
      });
    });

    const replayBtn = document.getElementById('replay-scroll-btn');
    replayBtn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  private buildAnatomyExplorer(): void {
    this.anatomyHotspots.innerHTML = '';

    ANATOMY_COMPONENTS.forEach((comp, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hotspot-pin';
      btn.style.left = `${comp.x}%`;
      btn.style.top = `${comp.y}%`;
      btn.setAttribute('aria-label', `Inspect ${comp.title}`);
      btn.innerHTML = `<span class="hotspot-pulse"></span><span class="hotspot-num mono">0${idx + 1}</span>`;
      btn.addEventListener('click', () => this.selectAnatomyComponent(comp, idx));
      btn.addEventListener('mouseenter', () => this.selectAnatomyComponent(comp, idx));
      this.anatomyHotspots.appendChild(btn);
    });

    // Default highlight: Twin Balance Tourbillon (index 3)
    this.selectAnatomyComponent(ANATOMY_COMPONENTS[3], 3);
  }

  private selectAnatomyComponent(comp: AnatomyComponent, idx: number): void {
    const pins = Array.from(this.anatomyHotspots.querySelectorAll<HTMLElement>('.hotspot-pin'));
    pins.forEach((p, i) => p.classList.toggle('is-active', i === idx));

    this.inspectorCode.textContent = comp.code;
    this.inspectorMaterial.textContent = comp.material;
    this.inspectorTitle.textContent = comp.title;
    this.inspectorDesc.textContent = comp.description;

    this.inspectorMetrics.innerHTML = comp.metrics
      .map(
        (m) => `
      <div class="metric-cell">
        <span class="metric-label mono">${m.label}</span>
        <span class="metric-val">${m.value}</span>
      </div>
    `
      )
      .join('');

    this.inspectorPills.innerHTML = comp.tags
      .map((t) => `<span class="inspector-pill mono">${t}</span>`)
      .join('');
  }

  private buildSpecsGrid(): void {
    this.specsGrid.innerHTML = SPEC_CARDS.map(
      (card) => `
      <article class="spec-card ${card.span === 'wide' ? 'spec-wide' : ''} reveal-on-scroll">
        <div class="spec-eyebrow mono">${card.eyebrow}</div>
        <div class="spec-value-row">
          <span class="spec-value">${card.value}</span>
          ${card.unit ? `<span class="spec-unit mono">${card.unit}</span>` : ''}
        </div>
        <h3 class="spec-title">${card.title}</h3>
        <p class="spec-detail">${card.detail}</p>
      </article>
    `
    ).join('');
  }

  private bindModal(): void {
    const openTriggers = [
      document.getElementById('open-concierge-btn'),
      document.getElementById('allocation-cta-btn'),
    ];

    const openModal = () => {
      this.modalFormView.hidden = false;
      this.modalSuccessView.hidden = true;
      this.modal.hidden = false;
      requestAnimationFrame(() => this.modal.classList.add('is-open'));
      document.body.style.overflow = 'hidden';
    };

    const closeModal = () => {
      this.modal.classList.remove('is-open');
      setTimeout(() => {
        this.modal.hidden = true;
        document.body.style.overflow = '';
      }, 280);
    };

    openTriggers.forEach((btn) => btn?.addEventListener('click', openModal));
    this.modal.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', closeModal);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modal.hidden) {
        closeModal();
      }
    });

    this.conciergeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('collector-name') as HTMLInputElement).value.trim();
      const salon = (document.getElementById('collector-salon') as HTMLSelectElement).value;

      this.modalSuccessCopy.textContent = `Thank you, ${name || 'Collector'}. Your private viewing dossier for the Calibre RW-01 Sovereign has been assigned to our ${salon} director.`;
      this.modalFormView.hidden = true;
      this.modalSuccessView.hidden = false;
      this.conciergeForm.reset();
    });
  }

  private bindRevealObservers(): void {
    const targets = document.querySelectorAll('.reveal-on-scroll, .pillar, .section-header');
    if (!('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    targets.forEach((el) => io.observe(el));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const app = new RoyalWatchesApp();
  app.mount();
});
