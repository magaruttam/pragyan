import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  LucideAlertCircle,
  LucideInbox,
  LucideRefreshCw,
  LucideSearch,
  LucideTrash2,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';

export type ContactMessageStatus = 'pending' | 'replied' | 'resolved';

export interface ContactMessageRecord {
  id: number;
  parent_name: string;
  phone: string;
  email: string;
  grade: string;
  message: string;
  status: ContactMessageStatus;
  created_at: string;
  updated_at: string;
}

interface ContactMessagesApiResponse {
  messages: ContactMessageRecord[];
  counts: {
    all: number;
    pending: number;
    replied: number;
    resolved: number;
  };
}

@Component({
  selector: 'app-admin-contact-messages',
  standalone: true,
  imports: [
    DatePipe,
    HlmCardImports,
    HlmTableImports,
    HlmSelectImports,
    HlmButton,
    HlmInput,
    HlmAlertImports,
    AdminEmptyStateComponent,
    LucideAlertCircle,
    LucideRefreshCw,
    LucideSearch,
    LucideTrash2,
  ],
  templateUrl: './admin-contact-messages.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminContactMessagesComponent {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly inboxIcon = LucideInbox;
  protected readonly messages = signal<ContactMessageRecord[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly statusFilter = signal<'all' | ContactMessageStatus>('all');
  protected readonly searchQuery = signal('');
  protected readonly busyId = signal<number | null>(null);

  protected readonly statusOptions: { value: ContactMessageStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'replied', label: 'Replied' },
    { value: 'resolved', label: 'Resolved' },
  ];

  protected readonly counts = computed(() => {
    const list = this.messages();
    return {
      all: list.length,
      pending: list.filter((i) => i.status === 'pending').length,
      replied: list.filter((i) => i.status === 'replied').length,
      resolved: list.filter((i) => i.status === 'resolved').length,
    };
  });

  protected readonly filteredMessages = computed(() => {
    const filter = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();

    return this.messages().filter((item) => {
      if (filter !== 'all' && item.status !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.parent_name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.grade.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http.get<ContactMessagesApiResponse>('/api/admin/contact-messages').subscribe({
      next: (res) => {
        this.messages.set(res.messages ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? 'Failed to load contact messages.');
      },
    });
  }

  protected openDetail(record: ContactMessageRecord): void {
    void this.router.navigate(['/admin/contact-messages', record.id]);
  }

  protected onStatusFilterChange(value: string | string[] | null | undefined): void {
    const next = Array.isArray(value) ? value[0] : value;
    this.statusFilter.set((next || 'all') as 'all' | ContactMessageStatus);
  }

  protected updateStatus(
    record: ContactMessageRecord,
    nextValue: string | string[] | null | undefined,
  ): void {
    const raw = Array.isArray(nextValue) ? nextValue[0] : nextValue;
    if (!raw) {
      return;
    }
    const status = raw as ContactMessageStatus;
    if (status === record.status || this.busyId() === record.id) {
      return;
    }

    this.busyId.set(record.id);
    this.http
      .patch<{ contactMessage: ContactMessageRecord }>(
        `/api/admin/contact-messages/${record.id}/status`,
        { status },
      )
      .subscribe({
        next: (res) => {
          this.messages.update((list) =>
            list.map((item) => (item.id === record.id ? res.contactMessage : item)),
          );
          this.busyId.set(null);
        },
        error: () => {
          this.busyId.set(null);
        },
      });
  }

  protected async remove(record: ContactMessageRecord): Promise<void> {
    if (this.busyId() === record.id) {
      return;
    }
    const ok = await this.confirm.ask({
      title: 'Delete Message',
      message: `Delete message from ${record.parent_name}? This cannot be undone.`,
      confirmText: 'Delete Message',
    });
    if (!ok) {
      return;
    }

    this.busyId.set(record.id);
    this.http.delete(`/api/admin/contact-messages/${record.id}`).subscribe({
      next: () => {
        this.messages.update((list) => list.filter((item) => item.id !== record.id));
        this.busyId.set(null);
      },
      error: () => {
        this.busyId.set(null);
      },
    });
  }

  protected dotClassFor(status: ContactMessageStatus): string {
    switch (status) {
      case 'resolved':
        return 'bg-emerald-500';
      case 'replied':
        return 'bg-[#1c629e] dark:bg-[#7592ff]';
      default:
        return 'bg-amber-500';
    }
  }

  protected triggerToneFor(status: ContactMessageStatus): string {
    switch (status) {
      case 'resolved':
        return 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300';
      case 'replied':
        return 'border-[#1c629e]/25 bg-[#eaf4fb]/70 text-[#124c7b] dark:border-[#465fff]/30 dark:bg-[#465fff]/15 dark:text-[#7592ff]';
      default:
        return 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300';
    }
  }
}
