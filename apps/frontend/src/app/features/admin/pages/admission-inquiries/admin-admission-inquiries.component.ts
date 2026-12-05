import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LucideAlertCircle, LucideInbox, LucideRefreshCw, LucideSearch, LucideTrash2 } from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';

export type InquiryStatus = 'pending' | 'contacted' | 'admitted' | 'not_admitted';

export interface AdmissionInquiryRecord {
  id: number;
  student_name: string;
  parent_name: string;
  class: string;
  email: string | null;
  phone: string;
  message: string | null;
  status: InquiryStatus;
  created_at: string;
  updated_at: string;
}

interface InquiriesApiResponse {
  inquiries: AdmissionInquiryRecord[];
  counts: {
    all: number;
    pending: number;
    contacted: number;
    admitted: number;
    not_admitted: number;
  };
}

@Component({
  selector: 'app-admin-admission-inquiries',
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
  templateUrl: './admin-admission-inquiries.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAdmissionInquiriesComponent {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly inboxIcon = LucideInbox;
  protected readonly inquiries = signal<AdmissionInquiryRecord[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly statusFilter = signal<'all' | InquiryStatus>('all');
  protected readonly searchQuery = signal('');
  protected readonly busyId = signal<number | null>(null);

  protected readonly statusOptions: { value: InquiryStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'admitted', label: 'Admitted' },
    { value: 'not_admitted', label: 'Not Admitted' },
  ];

  protected readonly counts = computed(() => {
    const list = this.inquiries();
    return {
      all: list.length,
      pending: list.filter((i) => i.status === 'pending').length,
      contacted: list.filter((i) => i.status === 'contacted').length,
      admitted: list.filter((i) => i.status === 'admitted').length,
      not_admitted: list.filter((i) => i.status === 'not_admitted').length,
    };
  });

  protected readonly filteredInquiries = computed(() => {
    const filter = this.statusFilter();
    const q = this.searchQuery().trim().toLowerCase();

    return this.inquiries().filter((item) => {
      if (filter !== 'all' && item.status !== filter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.student_name.toLowerCase().includes(q) ||
        item.parent_name.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        (item.email ?? '').toLowerCase().includes(q) ||
        item.class.toLowerCase().includes(q)
      );
    });
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http.get<InquiriesApiResponse>('/api/admin/admission-inquiries').subscribe({
      next: (res) => {
        this.inquiries.set(res.inquiries ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? 'Failed to load admission inquiries.');
      },
    });
  }

  protected openDetail(record: AdmissionInquiryRecord): void {
    void this.router.navigate(['/admin/admission-inquiries', record.id]);
  }

  protected onStatusFilterChange(value: string | string[] | null | undefined): void {
    const next = Array.isArray(value) ? value[0] : value;
    this.statusFilter.set((next || 'all') as 'all' | InquiryStatus);
  }

  protected updateStatus(
    inquiry: AdmissionInquiryRecord,
    nextValue: string | string[] | null | undefined,
  ): void {
    const raw = Array.isArray(nextValue) ? nextValue[0] : nextValue;
    if (!raw) {
      return;
    }
    const status = raw as InquiryStatus;
    if (status === inquiry.status || this.busyId() === inquiry.id) {
      return;
    }

    this.busyId.set(inquiry.id);
    this.http
      .patch<{ inquiry: AdmissionInquiryRecord }>(
        `/api/admin/admission-inquiries/${inquiry.id}/status`,
        { status },
      )
      .subscribe({
        next: (res) => {
          this.inquiries.update((list) =>
            list.map((item) => (item.id === inquiry.id ? res.inquiry : item)),
          );
          this.busyId.set(null);
        },
        error: () => {
          this.busyId.set(null);
        },
      });
  }

  protected async remove(inquiry: AdmissionInquiryRecord): Promise<void> {
    if (this.busyId() === inquiry.id) {
      return;
    }
    const ok = await this.confirm.ask({
      title: 'Delete Inquiry',
      message: `Delete inquiry from ${inquiry.parent_name} for ${inquiry.student_name}? This cannot be undone.`,
      confirmText: 'Delete Inquiry',
    });
    if (!ok) {
      return;
    }

    this.busyId.set(inquiry.id);
    this.http.delete(`/api/admin/admission-inquiries/${inquiry.id}`).subscribe({
      next: () => {
        this.inquiries.update((list) => list.filter((item) => item.id !== inquiry.id));
        this.busyId.set(null);
      },
      error: () => {
        this.busyId.set(null);
      },
    });
  }

  protected dotClassFor(status: InquiryStatus): string {
    switch (status) {
      case 'admitted':
        return 'bg-emerald-500';
      case 'contacted':
        return 'bg-[#1c629e] dark:bg-[#7592ff]';
      case 'not_admitted':
        return 'bg-rose-500';
      default:
        return 'bg-amber-500';
    }
  }

  protected triggerToneFor(status: InquiryStatus): string {
    switch (status) {
      case 'admitted':
        return 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300';
      case 'contacted':
        return 'border-[#1c629e]/25 bg-[#eaf4fb]/70 text-[#124c7b] dark:border-[#465fff]/30 dark:bg-[#465fff]/15 dark:text-[#7592ff]';
      case 'not_admitted':
        return 'border-rose-200 bg-rose-50/70 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300';
      default:
        return 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300';
    }
  }
}
