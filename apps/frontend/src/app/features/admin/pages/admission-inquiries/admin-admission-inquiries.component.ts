import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LucideAlertCircle, LucideInbox, LucideRefreshCw, LucideSearch, LucideTrash2 } from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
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
    HlmTabsImports,
    HlmButton,
    HlmInput,
    HlmBadge,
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

  protected onTabChange(tab: string): void {
    this.statusFilter.set((tab || 'all') as 'all' | InquiryStatus);
  }

  protected updateStatus(inquiry: AdmissionInquiryRecord, nextStatus: string): void {
    const status = nextStatus as InquiryStatus;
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

  protected remove(inquiry: AdmissionInquiryRecord): void {
    if (this.busyId() === inquiry.id) {
      return;
    }
    if (!confirm(`Delete inquiry from ${inquiry.parent_name} for ${inquiry.student_name}?`)) {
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

  protected badgeVariantFor(status: InquiryStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch (status) {
      case 'admitted':
        return 'default';
      case 'contacted':
        return 'secondary';
      case 'not_admitted':
        return 'destructive';
      default:
        return 'outline';
    }
  }

  protected labelFor(status: InquiryStatus): string {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'contacted':
        return 'Contacted';
      case 'admitted':
        return 'Admitted';
      case 'not_admitted':
        return 'Not Admitted';
    }
  }
}
