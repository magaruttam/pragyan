import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideBookOpen,
  LucideBriefcase,
  LucideCalendar,
  LucideGlobe,
  LucideMail,
  LucideMapPin,
  LucidePhone,
  LucideTrash2,
  LucideUser,
} from '@lucide/angular';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import type { AdminTeacher, TeacherStatus } from '../../models/admin.models';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminDataService } from '../../services/admin-data.service';
import { AdminFlashService } from '../../services/admin-flash.service';

@Component({
  selector: 'app-admin-teacher-detail',
  standalone: true,
  imports: [
    RouterLink,
    HlmAvatarImports,
    HlmBadge,
    HlmButton,
    HlmCardImports,
    HlmSelectImports,
    HlmSeparator,
    LucideArrowLeft,
    LucideBookOpen,
    LucideBriefcase,
    LucideCalendar,
    LucideGlobe,
    LucideMail,
    LucideMapPin,
    LucidePhone,
    LucideTrash2,
    LucideUser,
  ],
  templateUrl: './admin-teacher-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'imageModalOpen.set(false)',
  },
})
export class AdminTeacherDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly data = inject(AdminDataService);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  private readonly teacherId = computed(() => Number(this.route.snapshot.paramMap.get('id')));
  private readonly fetchedTeacher = signal<AdminTeacher | null>(null);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly imageModalOpen = signal(false);

  protected readonly teacher = computed<AdminTeacher | null>(() => {
    return (
      this.fetchedTeacher() ??
      this.data.teachers().find((t) => t.id === this.teacherId()) ??
      null
    );
  });

  protected readonly initials = computed(() => {
    const t = this.teacher();
    if (!t) return 'T';
    const first = t.firstName?.[0] ?? '';
    const last = t.lastName?.[0] ?? '';
    return `${first}${last}`.toUpperCase() || 'T';
  });

  constructor() {
    const id = this.teacherId();
    if (Number.isFinite(id) && id > 0) {
      this.data.getTeacher(id).subscribe({
        next: (res) => {
          this.fetchedTeacher.set(res.teacher);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
        },
      });
    } else {
      this.loading.set(false);
    }
  }

  protected changeStatus(nextValue: string | string[] | null | undefined): void {
    const t = this.teacher();
    const raw = Array.isArray(nextValue) ? nextValue[0] : nextValue;
    if (!t || !raw || raw === t.status || this.busy()) return;

    const status = raw as TeacherStatus;
    this.busy.set(true);
    this.data.updateTeacher(t.id, { status }).subscribe({
      next: (res) => {
        this.fetchedTeacher.set(res.teacher);
        this.busy.set(false);
        this.flash.success('Teacher status updated.');
      },
      error: () => {
        this.busy.set(false);
        this.flash.error('Failed to update teacher status.');
      },
    });
  }

  protected async deleteTeacher(): Promise<void> {
    const t = this.teacher();
    if (!t || this.busy()) return;

    const fullName = t.fullName || `${t.firstName} ${t.lastName}`;
    const ok = await this.confirm.ask({
      title: 'Delete Teacher',
      message: `Delete ${fullName}? This cannot be undone.`,
      confirmText: 'Delete Teacher',
    });
    if (!ok) return;

    this.busy.set(true);
    this.data.deleteTeacher(t.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.flash.success(`${fullName} deleted.`);
        void this.router.navigate(['/admin/teachers']);
      },
      error: () => {
        this.busy.set(false);
        this.flash.error(`Failed to delete ${fullName}.`);
      },
    });
  }
}
