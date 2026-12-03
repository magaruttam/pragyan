import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideFileText,
  LucideMegaphone,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
} from '@lucide/angular';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { AdminNotice } from '../../models/admin.models';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminDataService } from '../../services/admin-data.service';
import { AdminFlashService } from '../../services/admin-flash.service';

@Component({
  selector: 'app-admin-notices',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmTableImports,
    LucideFileText,
    LucideMegaphone,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
  ],
  templateUrl: './admin-notices.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNoticesComponent {
  private readonly data = inject(AdminDataService);
  private readonly confirm = inject(AdminConfirmService);
  private readonly flash = inject(AdminFlashService);

  protected readonly notices = this.data.notices;
  protected readonly searchQuery = signal('');
  protected readonly busyId = signal<number | null>(null);

  protected readonly filteredNotices = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) return this.notices();

    return this.notices().filter((notice) => {
      const names = (notice.attachments ?? []).map((a) => a.name).join(' ');
      const haystack = `${notice.title} ${notice.content ?? ''} ${names}`.toLowerCase();
      return haystack.includes(query);
    });
  });

  protected async remove(notice: AdminNotice): Promise<void> {
    if (this.busyId() === notice.id) return;

    const ok = await this.confirm.ask({
      title: 'Delete Notice',
      message: `Delete "${notice.title}"? This cannot be undone.`,
      confirmText: 'Delete Notice',
    });
    if (!ok) return;

    this.busyId.set(notice.id);
    this.data.deleteNotice(notice.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.flash.success('Notice deleted.');
      },
      error: () => {
        this.busyId.set(null);
      },
    });
  }
}
