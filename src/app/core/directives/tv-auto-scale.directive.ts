import { Directive, ElementRef, AfterViewInit, OnDestroy, HostListener, Input } from '@angular/core';

@Directive({
  selector: '[appTvAutoScale]',
  standalone: true
})
export class TvAutoScaleDirective implements AfterViewInit, OnDestroy {
  @Input() isRotatedMode: boolean = true;

  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;
  private rafId: number | null = null;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngAfterViewInit(): void {
    this.scheduleAdjust();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.scheduleAdjust());
      this.resizeObserver.observe(this.el.nativeElement);
    }

    if (typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver(() => this.scheduleAdjust());
      this.mutationObserver.observe(this.el.nativeElement, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    this.scheduleAdjust();
  }

  private scheduleAdjust(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.adjustScale();
    });
  }

  public adjustScale(): void {
    const nativeEl = this.el.nativeElement;
    if (!nativeEl) return;

    // Mobile phone mode: let CSS handle natural scrolling layout
    if (window.innerWidth <= 768) {
      nativeEl.style.transform = 'none';
      nativeEl.style.maxWidth = '100%';
      nativeEl.style.width = '100%';
      return;
    }

    // Native portrait TV (e.g. 1080x1920) is unrotated; landscape TV (e.g. 1920x1080) is rotated -90deg
    const isPortraitViewport = window.matchMedia('(orientation: portrait)').matches;
    const useRotated = this.isRotatedMode && !isPortraitViewport;

    const maxVisualWidth = (useRotated ? window.innerHeight : window.innerWidth) * 0.92;
    const maxVisualHeight = (useRotated ? window.innerWidth : window.innerHeight) * 0.76;

    // Reset to natural size constrained to available visual width before measuring
    nativeEl.style.width = 'max-content';
    nativeEl.style.maxWidth = `${Math.floor(maxVisualWidth)}px`;
    nativeEl.style.height = 'auto';
    nativeEl.style.transform = 'scale(1)';

    const actualWidth = nativeEl.scrollWidth;
    const actualHeight = nativeEl.scrollHeight;

    if (actualWidth <= 0 || actualHeight <= 0) return;

    const scaleWidth = maxVisualWidth / actualWidth;
    const scaleHeight = maxVisualHeight / actualHeight;

    let scale = Math.min(scaleWidth, scaleHeight);

    if (scale > 2.2) scale = 2.2;
    if (scale < 0.25) scale = 0.25;

    nativeEl.style.transform = `scale(${scale.toFixed(3)})`;
  }
}
