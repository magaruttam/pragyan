import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowUpRight,
  LucideCalendar,
  LucideChevronLeft,
  LucideChevronRight,
  LucideImages,
  LucideRefreshCw,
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
import { FiltersComponent } from '../../shared/components/filters/filters.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    PageIntroComponent,
    FiltersComponent,
    LucideArrowUpRight,
    LucideCalendar,
    LucideChevronLeft,
    LucideChevronRight,
    LucideImages,
    LucideRefreshCw,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gallery.component.html',
})
export class GalleryComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly galleryService = inject(GalleryService);
  protected readonly lang = inject(LanguageService);
  private readonly retry$ = new Subject<void>();

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly albums = signal<PublicGalleryAlbum[]>([]);
  protected readonly categories = signal<string[]>([]);
  protected readonly activeCategory = signal('All');
  protected readonly currentPage = signal(1);
  protected readonly lastPage = signal(1);
  protected readonly totalAlbums = signal(0);

  protected readonly skeletonItems = [1, 2, 3, 4, 5, 6];

  protected readonly pages = computed(() => {
    const total = this.lastPage();
    const current = this.currentPage();
    if (total <= 1) return [];
    const range: number[] = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);
    for (let i = start; i <= end; i++) {
      range.push(i);
    }
    return range;
  });

  constructor() {
    let latestParams = { page: 1, category: null as string | null };

    const query$ = this.route.queryParamMap.pipe(
      map((params) => {
        const rawPage = Number(params.get('page') ?? '1');
        const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
        const category = params.get('category')?.trim() || null;
        return { page, category };
      }),
      distinctUntilChanged((a, b) => a.page === b.page && a.category === b.category),
      tap((params) => {
        latestParams = params;
      }),
    );

    const retryWithParams$ = this.retry$.pipe(map(() => latestParams));

    merge(query$, retryWithParams$)
      .pipe(
        tap(({ page, category }) => {
          this.loading.set(true);
          this.error.set(null);
          this.currentPage.set(page);
          this.activeCategory.set(category ?? 'All');
        }),
        switchMap(({ page, category }) =>
          this.galleryService.getAlbums(page, category).pipe(
            catchError(() => {
              this.error.set(
                this.lang.pick(
                  'We could not load the gallery albums right now. Please try again.',
                  'अहिले ग्यालरी एल्बमहरू लोड गर्न सकिएन। कृपया पुनः प्रयास गर्नुहोस्।',
                ),
              );
              this.loading.set(false);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        if (!res) return;
        this.albums.set(res.albums.data);
        this.categories.set(res.categories ?? []);
        this.activeCategory.set(res.activeCategory ?? 'All');
        this.currentPage.set(res.albums.current_page);
        this.lastPage.set(res.albums.last_page);
        this.totalAlbums.set(res.albums.total);
        this.loading.set(false);
      });
  }

  protected onCategoryChange(next: string): void {
    const category = next === 'All' ? null : next;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        category,
        page: null,
      },
      queryParamsHandling: 'merge',
    });
  }

  protected goToPage(page: number): void {
    if (page < 1 || page > this.lastPage() || page === this.currentPage()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: page === 1 ? null : page,
      },
      queryParamsHandling: 'merge',
    });
  }

  protected reload(): void {
    this.retry$.next();
  }
}
