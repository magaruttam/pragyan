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
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import type { ContactMessageRecord, ContactMessageStatus } from './admin-contact-messages.component';

@Component({
  selector: 'app-admin-contact-message-detail',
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
  ],
  templateUrl: './admin-contact-message-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminContactMessageDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly message = signal<ContactMessageRecord | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly statusOptions: { value: ContactMessageStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'replied', label: 'Replied' },
    { value: 'resolved', label: 'Resolved' },
  ];

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      this.error.set('Invalid contact message ID.');
      return;
    }
    this.load(id);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.error.set(null);

    this.http
      .get<{ contactMessage: ContactMessageRecord }>(`/api/admin/contact-messages/${id}`)
      .subscribe({
        next: (res) => {
          this.message.set(res.contactMessage);
          this.loading.set(false);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(err?.error?.message ?? 'Failed to load contact message details.');
        },
      });
  }

  protected updateStatus(nextValue: string | string[] | null | undefined): void {
    const record = this.message();
    const raw = Array.isArray(nextValue) ? nextValue[0] : nextValue;
    if (!record || !raw) return;

    const status = raw as ContactMessageStatus;
    if (status === record.status || this.busy()) return;

    this.busy.set(true);
    this.http
      .patch<{ contactMessage: ContactMessageRecord }>(
        `/api/admin/contact-messages/${record.id}/status`,
        { status },
      )
      .subscribe({
        next: (res) => {
          this.message.set(res.contactMessage);
          this.busy.set(false);
        },
        error: () => {
          this.busy.set(false);
        },
      });
  }

  protected async remove(): Promise<void> {
    const record = this.message();
    if (!record || this.busy()) return;

    const ok = await this.confirm.ask({
      title: 'Delete Message',
      message: `Delete message from ${record.parent_name}? This cannot be undone.`,
      confirmText: 'Delete Message',
    });
    if (!ok) return;

    this.busy.set(true);
    this.http.delete(`/api/admin/contact-messages/${record.id}`).subscribe({
      next: () => {
        void this.router.navigate(['/admin/contact-messages']);
      },
      error: () => {
        this.busy.set(false);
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
