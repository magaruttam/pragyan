import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideFileText, LucideInfo } from '@lucide/angular';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import type { SchoolUpdate } from '../../core/models/school.models';
import { LanguageService } from '../../core/services/language.service';
import { NoticeService } from '../../core/services/notice.service';
import { SchoolContentService } from '../../core/services/school-content.service';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';
import { UpdateMetaComponent } from '../../shared/components/update-meta/update-meta.component';
import { NotFoundComponent } from '../not-found/not-found.component';

@Component({
  selector: 'app-update-detail',
  standalone: true,
  imports: [
    RouterLink,
    PageIntroComponent,
    UpdateMetaComponent,
    NotFoundComponent,
    LucideArrowLeft,
    LucideInfo,
    LucideFileText,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './update-detail.component.html',
})
export class UpdateDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly content = inject(SchoolContentService);
  private readonly notices = inject(NoticeService);
  protected readonly lang = inject(LanguageService);

  /** undefined while loading, null when there is no such item. */
  protected readonly article = toSignal<SchoolUpdate | null | undefined>(
    combineLatest([this.route.paramMap, this.route.url]).pipe(
      map(([params, segments]) => ({
        slug: params.get('slug') ?? '',
        kind: segments[0]?.path ?? 'news',
      })),
      switchMap(({ kind, slug }) =>
        kind === 'notices'
          ? this.notices.getNotice(slug).pipe(catchError(() => of(null)))
          : this.content.getUpdateByKindAndSlug$(kind, slug).pipe(map((item) => item ?? null)),
      ),
    ),
    { initialValue: undefined },
  );

  protected readonly sectionLabel = computed(() => {
    const item = this.article();
    return item ? this.content.updateSections[item.kind].label : '';
  });

  protected fileSize(bytes: number | null): string {
    if (!bytes) return '';
    return bytes >= 1024 * 1024
      ? (bytes / (1024 * 1024)).toFixed(1) + ' MB'
      : Math.max(1, Math.round(bytes / 1024)) + ' KB';
  }
}
