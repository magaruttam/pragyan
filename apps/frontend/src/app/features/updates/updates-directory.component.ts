import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { LucideArrowRight } from '@lucide/angular';
import { map } from 'rxjs';
import type { SchoolUpdate, UpdateKind } from '../../core/models/school.models';
import { LanguageService } from '../../core/services/language.service';
import { NoticeService } from '../../core/services/notice.service';
import { SchoolContentService } from '../../core/services/school-content.service';
import { FiltersComponent } from '../../shared/components/filters/filters.component';
import { NoticeListComponent } from '../../shared/components/notice-list/notice-list.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';
import { PhotoComponent } from '../../shared/components/photo/photo.component';
import { UpdateMetaComponent } from '../../shared/components/update-meta/update-meta.component';

@Component({
  selector: 'app-updates-directory',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    PageIntroComponent,
    FiltersComponent,
    NoticeListComponent,
    PhotoComponent,
    UpdateMetaComponent,
    LucideArrowRight,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './updates-directory.component.html',
})
export class UpdatesDirectoryComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly content = inject(SchoolContentService);
  protected readonly lang = inject(LanguageService);
  private readonly notices = inject(NoticeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly kind = toSignal(
    this.route.data.pipe(map((data) => (data['kind'] as UpdateKind) ?? 'events')),
    { initialValue: 'events' as UpdateKind },
  );

  protected readonly category = signal('All');

  protected readonly tabs = (Object.entries(this.content.updateSections) as [
    UpdateKind,
    { label: string; description: string },
  ][])
    .filter(([key]) => key !== 'news')
    .map(([key, meta]) => ({ key, label: meta.label }));

  protected readonly sectionMeta = computed(() => this.content.updateSections[this.kind()]);

  protected readonly kindLabel = computed(() => {
    const k = this.kind();
    if (k === 'events') return this.lang.pick('events', 'कार्यक्रमहरू');
    if (k === 'notices') return this.lang.pick('notices', 'सूचनाहरू');
    return this.lang.pick('updates', 'अपडेटहरू');
  });

  /** Official notices from the backend; only used on the Notice Board. */
  protected readonly noticeItems = signal<SchoolUpdate[]>([]);
  protected readonly noticePage = signal(0);
  protected readonly noticesHasMore = signal(false);
  protected readonly noticesLoading = signal(false);
  protected readonly noticesError = signal(false);

  protected readonly isNotices = computed(() => this.kind() === 'notices');

  protected readonly items = computed(() =>
    this.isNotices()
      ? this.noticeItems()
      : this.content.updates().filter((item) => item.kind === this.kind()),
  );

  constructor() {
    effect(() => {
      if (this.isNotices() && this.noticePage() === 0) this.loadNotices(1);
    });
  }

  protected loadNotices(page: number): void {
    if (this.noticesLoading()) return;
    this.noticesLoading.set(true);
    this.noticesError.set(false);
    this.notices
      .getNotices(page)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.noticeItems.update((current) =>
            result.page === 1 ? result.items : [...current, ...result.items],
          );
          this.noticePage.set(result.page);
          this.noticesHasMore.set(result.hasMore);
          this.noticesLoading.set(false);
        },
        error: () => {
          this.noticesError.set(true);
          this.noticesLoading.set(false);
          // Mark page 1 as attempted so the effect does not retry in a loop.
          if (this.noticePage() === 0) this.noticePage.set(-1);
        },
      });
  }

  protected readonly hasOfficialItems = computed(() =>
    this.items().some((item) => !item.sample),
  );

  protected readonly categories = computed(() => [
    ...new Set(this.items().map((item) => item.category)),
  ]);

  protected readonly visibleItems = computed(() => {
    const active = this.category();
    return this.items().filter((item) => active === 'All' || item.category === active);
  });
}
