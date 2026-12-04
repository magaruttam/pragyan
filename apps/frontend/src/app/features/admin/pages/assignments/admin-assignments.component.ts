import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAlertCircle, LucideClipboardList, LucidePlus } from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { AssignmentListItem, AssignmentStatus } from '../../models/assignment.models';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AssignmentsService } from '../../services/assignments.service';
import { apiErrorMessage } from '../../services/timetable.service';
import { AdminBadgeComponent } from '../../shared/admin-badge.component';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';
import { AdminPageHeaderComponent } from '../../shared/admin-page-header.component';
import {
  ASSIGNMENT_STATUS_LABELS,
  assignmentStatusTone,
  formatDateTime,
  formatMarks,
  submissionLabel,
  submissionTone,
} from './assignment-ui';

type StatusFilter = AssignmentStatus | 'all';

/**
 * Assignment list. Teachers see the work they set (admins see all) with hand-in progress;
 * students see their section's assignments with their own status and marks.
 */
@Component({
  selector: 'app-admin-assignments',
  standalone: true,
  imports: [
    RouterLink,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmSelectImports,
    HlmTableImports,
    AdminBadgeComponent,
    AdminEmptyStateComponent,
    AdminPageHeaderComponent,
    LucideAlertCircle,
    LucidePlus,
  ],
  templateUrl: './admin-assignments.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAssignmentsComponent {
  private readonly api = inject(AssignmentsService);
  private readonly auth = inject(AdminAuthService);

  protected readonly isStudent = computed(() => this.auth.role() === 'student');
  protected readonly isAdmin = computed(() => this.auth.role() === 'admin');

  protected readonly assignments = signal<AssignmentListItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly statusFilter = signal<StatusFilter>('all');

  protected readonly emptyIcon = LucideClipboardList;
  protected readonly statusLabels = ASSIGNMENT_STATUS_LABELS;
  protected readonly statusTone = assignmentStatusTone;
  protected readonly submissionLabel = submissionLabel;
  protected readonly submissionTone = submissionTone;
  protected readonly formatDateTime = formatDateTime;
  protected readonly formatMarks = formatMarks;

  protected readonly statusFilterLabel = (value: unknown): string =>
    value === 'all' || !value ? 'All statuses' : ASSIGNMENT_STATUS_LABELS[value as AssignmentStatus];

  protected readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    return this.assignments().filter(
      (a) =>
        (status === 'all' || a.status === status) &&
        (!query ||
          [a.title, a.section, a.subject, a.teacher].some((text) =>
            text.toLowerCase().includes(query),
          )),
    );
  });

  /** Students: work still to hand in, soonest due first. */
  protected readonly toDo = computed(() =>
    this.filtered()
      .filter((a) => a.mySubmission?.status === 'pending' && a.status === 'published')
      .sort((a, b) => a.dueAt.localeCompare(b.dueAt)),
  );

  protected readonly done = computed(() => {
    const toDo = new Set(this.toDo().map((a) => a.id));
    return this.filtered().filter((a) => !toDo.has(a.id));
  });

  constructor() {
    this.api.list().subscribe({
      next: ({ assignments }) => {
        this.assignments.set(assignments);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, 'Could not load assignments.'));
      },
    });
  }

  protected setStatusFilter(value: unknown): void {
    this.statusFilter.set((value as StatusFilter) || 'all');
  }
}
