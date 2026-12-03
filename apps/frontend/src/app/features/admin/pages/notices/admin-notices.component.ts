import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideExternalLink,
  LucideMegaphone,
  LucidePencil,
  LucidePlus,
  LucideShieldCheck,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import type { AdminNotice, PublicationState } from '../../models/admin.models';
import { AdminDataService } from '../../services/admin-data.service';

type NoticeTab = 'all' | 'published' | 'draft' | 'review' | 'archived';

@Component({
  selector: 'app-admin-notices',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    HlmAlertImports,
    HlmBadge,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmSelectImports,
    HlmTableImports,
    HlmTabsImports,
    LucideExternalLink,
    LucideMegaphone,
    LucidePencil,
    LucidePlus,
    LucideShieldCheck,
  ],
  templateUrl: './admin-notices.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNoticesComponent {
  private readonly data = inject(AdminDataService);
  protected readonly notices = this.data.notices;

  protected readonly statusTab = signal<NoticeTab>('all');
  protected readonly searchQuery = signal('');
  protected readonly audienceFilter = signal<string>('');

  protected readonly publishedCount = computed(
    () => this.notices().filter((n) => n.publicationState === 'published').length,
  );
  protected readonly draftCount = computed(
    () => this.notices().filter((n) => n.publicationState === 'draft').length,
  );
  protected readonly reviewCount = computed(
    () =>
      this.notices().filter(
        (n) =>
          n.publicationState === 'review' ||
          n.publicationState === 'approved' ||
          n.publicationState === 'scheduled',
      ).length,
  );
  protected readonly archivedCount = computed(
    () =>
      this.notices().filter(
        (n) => n.publicationState === 'withdrawn' || n.publicationState === 'archived',
      ).length,
  );

  protected readonly hasActiveFilters = computed(
    () =>
      this.statusTab() !== 'all' ||
      this.searchQuery().trim().length > 0 ||
      this.audienceFilter() !== '',
  );

  protected readonly filteredNotices = computed(() => {
    const tab = this.statusTab();
    const query = this.searchQuery().trim().toLowerCase();
    const audience = this.audienceFilter();

    return this.notices().filter((notice) => {
      if (tab === 'published' && notice.publicationState !== 'published') return false;
      if (tab === 'draft' && notice.publicationState !== 'draft') return false;
      if (
        tab === 'review' &&
        notice.publicationState !== 'review' &&
        notice.publicationState !== 'approved' &&
        notice.publicationState !== 'scheduled'
      ) {
        return false;
      }
      if (
        tab === 'archived' &&
        notice.publicationState !== 'withdrawn' &&
        notice.publicationState !== 'archived'
      ) {
        return false;
      }

      if (audience && notice.audience !== audience) return false;

      if (query) {
        const haystack = `${notice.title} ${notice.slug ?? ''} ${notice.audience}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  });

  protected setStatusTab(tab: string): void {
    if (
      tab === 'all' ||
      tab === 'published' ||
      tab === 'draft' ||
      tab === 'review' ||
      tab === 'archived'
    ) {
      this.statusTab.set(tab);
    }
  }

  protected resetFilters(): void {
    this.statusTab.set('all');
    this.searchQuery.set('');
    this.audienceFilter.set('');
  }

  protected stateLabel(state: PublicationState): string {
    switch (state) {
      case 'published':
        return 'Published';
      case 'draft':
        return 'Draft';
      case 'review':
        return 'In review';
      case 'approved':
        return 'Approved';
      case 'scheduled':
        return 'Scheduled';
      case 'withdrawn':
        return 'Withdrawn';
      case 'archived':
        return 'Archived';
    }
  }

  protected stateBadgeClass(state: PublicationState): string {
    switch (state) {
      case 'published':
        return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
      case 'review':
      case 'approved':
      case 'scheduled':
        return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300';
      case 'withdrawn':
        return 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-300';
      default:
        return 'border-border bg-muted text-muted-foreground';
    }
  }

  protected audienceLabel(audience: AdminNotice['audience']): string {
    switch (audience) {
      case 'all':
        return 'Everyone';
      case 'public':
        return 'Public';
      case 'parents':
        return 'Parents';
      case 'students':
        return 'Students';
      case 'teachers':
        return 'Teachers';
      case 'staff':
        return 'Staff';
    }
  }
}
