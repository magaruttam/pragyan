import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideArrowUpRight,
  LucideCalendar,
  LucideChevronLeft,
  LucideChevronRight,
  LucideImages,
  LucideRefreshCw,
  LucideX,
} from '@lucide/angular';
import {
  catchError,
  distinctUntilChanged,
  map,
  merge,
  of,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { PublicGalleryAlbum } from '../../core/models/gallery.models';
import { GalleryService } from '../../core/services/gallery.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-gallery-album-detail',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    LucideArrowLeft,
    LucideArrowUpRight,
    LucideCalendar,
    LucideChevronLeft,
    LucideChevronRight,
    LucideImages,
    LucideRefreshCw,
    LucideX,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gallery-album-detail.component.html',
})
export class GalleryAlbumDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly galleryService = inject(GalleryService);
  protected readonly lang = inject(LanguageService);
  private readonly dialogRef = viewChild<ElementRef<HTMLDialogElement>>('lightboxDialog');
  private readonly retry$ = new Subject<void>();

  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly album = signal<PublicGalleryAlbum | null>(null);
  protected readonly selectedIndex = signal<number | null>(null);
  private triggerEl: HTMLButtonElement | null = null;

  protected readonly skeletonPhotos = [1, 2, 3, 4, 5, 6, 7, 8];

  protected readonly photos = computed(() =>
    (this.album()?.photos ?? []).filter((photo) => photo.url !== null),
  );

  protected readonly activePhoto = computed(() => {
    const idx = this.selectedIndex();
    return idx === null ? null : (this.photos()[idx] ?? null);
  });

  constructor() {
    effect(() => {
      const isOpen = this.selectedIndex() !== null;
      const modal = this.dialogRef()?.nativeElement;
      if (isOpen && modal && !modal.open) {
        modal.showModal();
      }
    });

    let currentSlug = '';

    const slug$ = this.route.paramMap.pipe(
      map((params) => params.get('slug') ?? ''),
      distinctUntilChanged(),
      tap((slug) => {
        currentSlug = slug;
      }),
    );

    const retrySlug$ = this.retry$.pipe(map(() => currentSlug));

    merge(slug$, retrySlug$)
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.notFound.set(false);
          this.error.set(null);
          this.album.set(null);
          this.selectedIndex.set(null);
        }),
        switchMap((slug) => {
          if (!slug) {
            this.notFound.set(true);
            this.loading.set(false);
            return of(null);
          }

          return this.galleryService.getAlbumBySlug(slug).pipe(
            catchError((err: unknown) => {
              if (err instanceof HttpErrorResponse && err.status === 404) {
                this.notFound.set(true);
              } else {
                this.error.set(
                  this.lang.pick(
                    'We could not load this album right now. Please try again.',
                    'अहिले यो एल्बम लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।',
                  ),
                );
              }
              this.loading.set(false);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        if (!res) return;

        if (!res.album) {
          this.notFound.set(true);
          this.loading.set(false);
          return;
        }

        this.album.set(res.album);
        this.loading.set(false);
      });
  }

  protected openLightbox(index: number, event: Event): void {
    this.triggerEl = event.currentTarget as HTMLButtonElement;
    this.selectedIndex.set(index);
  }

  protected closeLightbox(): void {
    this.dialogRef()?.nativeElement.close();
  }

  protected onDialogClose(): void {
    this.selectedIndex.set(null);
    this.triggerEl?.focus();
  }

  protected onDialogBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeLightbox();
    }
  }

  protected onDialogKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.step(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.step(1);
    }
  }

  protected step(direction: number): void {
    const len = this.photos().length;
    if (len === 0) return;
    this.selectedIndex.update((idx) => (idx === null ? null : (idx + direction + len) % len));
  }

  protected reload(): void {
    this.retry$.next();
  }
}
