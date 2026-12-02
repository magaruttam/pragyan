import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideExpand,
  LucideX,
} from '@lucide/angular';
import { LanguageService } from '../../../core/services/language.service';

export interface FilmGalleryItem {
  src: string;
  alt: string;
  albumSlug?: string | null;
}

@Component({
  selector: 'app-film-gallery-reel',
  standalone: true,
  imports: [RouterLink, LucideArrowLeft, LucideArrowRight, LucideExpand, LucideX],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './film-gallery-reel.component.html',
})
export class FilmGalleryReelComponent {
  protected readonly lang = inject(LanguageService);
  readonly photos = input<readonly FilmGalleryItem[]>([]);

  protected readonly activeIndex = signal(0);
  protected readonly detailIndex = signal<number | null>(null);
  private pointerStartX: number | null = null;
  private wheelLockUntil = 0;

  protected readonly detailPhoto = computed(() => {
    const idx = this.detailIndex();
    const items = this.photos();
    if (idx === null || items.length === 0) return null;
    return items[idx] ?? null;
  });

  constructor() {
    effect(() => {
      const len = this.photos().length;
      if (len === 0) {
        this.activeIndex.set(0);
        this.detailIndex.set(null);
      } else if (this.activeIndex() >= len) {
        this.activeIndex.set(0);
      }
    });
  }

  protected formatTimecode(index: number): string {
    const secs = (index + 1) * 12;
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  protected formatFrameNumber(index: number): string {
    return String(index + 1).padStart(2, '0');
  }

  protected getRelativeOffset(index: number): number {
    const total = this.photos().length;
    if (total <= 1) return 0;

    let diff = index - this.activeIndex();
    if (total >= 3) {
      const half = total / 2;
      if (diff > half) diff -= total;
      if (diff < -half) diff += total;
    }
    return diff;
  }

  protected getCardTransform(index: number): string {
    const offset = this.getRelativeOffset(index);
    if (offset === 0) {
      return 'translate3d(0%, 0, 0px) rotateY(0deg) scale(1)';
    }
    if (offset === -1) {
      return 'translate3d(-72%, 0, -140px) rotateY(26deg) scale(0.82)';
    }
    if (offset === 1) {
      return 'translate3d(72%, 0, -140px) rotateY(-26deg) scale(0.82)';
    }
    if (offset === -2) {
      return 'translate3d(-126%, 0, -260px) rotateY(36deg) scale(0.68)';
    }
    if (offset === 2) {
      return 'translate3d(126%, 0, -260px) rotateY(-36deg) scale(0.68)';
    }
    const dir = offset < 0 ? -1 : 1;
    return `translate3d(${dir * 165}%, 0, -340px) rotateY(${dir * -42}deg) scale(0.56)`;
  }

  protected getCardOpacity(index: number): number {
    const abs = Math.abs(this.getRelativeOffset(index));
    if (abs === 0) return 1;
    if (abs === 1) return 0.72;
    if (abs === 2) return 0.36;
    return 0;
  }

  protected getCardZIndex(index: number): number {
    const abs = Math.abs(this.getRelativeOffset(index));
    return Math.max(0, 30 - abs * 10);
  }

  protected isCardInteractive(index: number): boolean {
    return Math.abs(this.getRelativeOffset(index)) <= 2;
  }

  protected onReelStillClick(index: number): void {
    if (index === this.activeIndex()) {
      this.openDetail(index);
    } else {
      this.activeIndex.set(index);
    }
  }

  protected prevStill(): void {
    const total = this.photos().length;
    if (total === 0) return;
    this.activeIndex.set((this.activeIndex() - 1 + total) % total);
  }

  protected nextStill(): void {
    const total = this.photos().length;
    if (total === 0) return;
    this.activeIndex.set((this.activeIndex() + 1) % total);
  }

  protected openDetail(index: number): void {
    this.activeIndex.set(index);
    this.detailIndex.set(index);
  }

  protected closeDetail(): void {
    this.detailIndex.set(null);
  }

  protected prevDetail(): void {
    const idx = this.detailIndex();
    const total = this.photos().length;
    if (idx === null || total === 0) return;
    const next = (idx - 1 + total) % total;
    this.activeIndex.set(next);
    this.detailIndex.set(next);
  }

  protected nextDetail(): void {
    const idx = this.detailIndex();
    const total = this.photos().length;
    if (idx === null || total === 0) return;
    const next = (idx + 1) % total;
    this.activeIndex.set(next);
    this.detailIndex.set(next);
  }

  protected onPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a')) return;
    this.pointerStartX = event.clientX;
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.pointerStartX === null) return;
    const dx = event.clientX - this.pointerStartX;
    this.pointerStartX = null;
    if (Math.abs(dx) > 42) {
      if (dx < 0) {
        this.nextStill();
      } else {
        this.prevStill();
      }
    }
  }

  protected onPointerCancel(): void {
    this.pointerStartX = null;
  }

  protected onReelWheel(event: WheelEvent): void {
    const isHorizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const delta = isHorizontal ? event.deltaX : event.shiftKey ? event.deltaY : 0;
    if (Math.abs(delta) < 12) return;

    event.preventDefault();
    const now = Date.now();
    if (now < this.wheelLockUntil) return;
    this.wheelLockUntil = now + 300;

    if (delta > 0) {
      this.nextStill();
    } else {
      this.prevStill();
    }
  }

  @HostListener('window:keydown', ['$event'])
  protected handleKeydown(event: KeyboardEvent): void {
    if (this.detailIndex() === null) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeDetail();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.prevDetail();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.nextDetail();
    }
  }
}
