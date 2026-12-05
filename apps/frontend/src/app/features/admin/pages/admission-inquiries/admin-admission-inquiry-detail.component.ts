import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideAlertCircle,
  LucideArrowLeft,
  LucideCalendar,
  LucideGraduationCap,
  LucideMail,
  LucideMessageSquare,
  LucidePhone,
  LucideTrash2,
  LucideUser,
  LucideUsers,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import type { AdmissionInquiryRecord, InquiryStatus } from './admin-admission-inquiries.component';

@Component({
  selector: 'app-admin-admission-inquiry-detail',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    HlmCardImports,
    HlmButton,
    HlmAlertImports,
    HlmSelectImports,
    HlmSeparator,
    HlmSkeleton,
    LucideAlertCircle,
    LucideArrowLeft,
    LucideCalendar,
    LucideGraduationCap,
    LucideMail,
    LucideMessageSquare,
    LucidePhone,
    LucideTrash2,
    LucideUser,
    LucideUsers,
  ],
  templateUrl: './admin-admission-inquiry-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAdmissionInquiryDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly inquiry = signal<AdmissionInquiryRecord | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly statusOptions: { value: InquiryStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'admitted', label: 'Admitted' },
    { value: 'not_admitted', label: 'Not Admitted' },
  ];

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      this.error.set('Invalid admission inquiry ID.');
      return;
    }
    this.load(id);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.http
      .get<{ inquiry: AdmissionInquiryRecord }>(`/api/admin/admission-inquiries/${id}`)
      .subscribe({
        next: (res) => {
          this.inquiry.set(res.inquiry);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(err?.error?.message ?? 'Failed to load admission inquiry details.');
        },
      });
  }

  protected updateStatus(nextValue: string | string[] | null | undefined): void {
    const record = this.inquiry();
    const raw = Array.isArray(nextValue) ? nextValue[0] : nextValue;
    if (!record || !raw) return;

    const status = raw as InquiryStatus;
    if (status === record.status || this.busy()) return;

    this.busy.set(true);
    this.http
      .patch<{ inquiry: AdmissionInquiryRecord }>(
        `/api/admin/admission-inquiries/${record.id}/status`,
        { status },
      )
      .subscribe({
        next: (res) => {
          this.inquiry.set(res.inquiry);
          this.busy.set(false);
        },
        error: () => {
          this.busy.set(false);
        },
      });
  }

  protected async remove(): Promise<void> {
    const record = this.inquiry();
    if (!record || this.busy()) return;

    const ok = await this.confirm.ask({
      title: 'Delete Inquiry',
      message: `Delete inquiry from ${record.parent_name} for ${record.student_name}? This cannot be undone.`,
      confirmText: 'Delete Inquiry',
    });
    if (!ok) return;

    this.busy.set(true);
    this.http.delete(`/api/admin/admission-inquiries/${record.id}`).subscribe({
      next: () => {
        void this.router.navigate(['/admin/admission-inquiries']);
      },
      error: () => {
        this.busy.set(false);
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
