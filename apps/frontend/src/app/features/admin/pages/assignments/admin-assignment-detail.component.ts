import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideAlertCircle,
  LucideArrowLeft,
  LucideFileText,
  LucideLock,
  LucidePaperclip,
  LucidePencil,
  LucideSend,
  LucideTrash2,
  LucideUnlock,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import type {
  AssignmentDetail,
  AssignmentFile,
  AssignmentSubmission,
} from '../../models/assignment.models';
import { AdminAuthService } from '../../services/admin-auth.service';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminFlashService } from '../../services/admin-flash.service';
import { AssignmentsService } from '../../services/assignments.service';
import { apiErrorMessage } from '../../services/timetable.service';
import { AdminBadgeComponent } from '../../shared/admin-badge.component';
import {
  ASSIGNMENT_STATUS_LABELS,
  assignmentStatusTone,
  fileSize,
  formatDateTime,
  formatMarks,
  submissionLabel,
  submissionTone,
} from './assignment-ui';

/**
 * One assignment.
 * - Teacher / admin: details, publish / close / reopen / edit / delete, and the class list with grading.
 * - Student: details, their own hand-in (text + files, editable until graded or closed), marks and feedback.
 */
@Component({
  selector: 'app-admin-assignment-detail',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmTableImports,
    HlmTextarea,
    AdminBadgeComponent,
    LucideAlertCircle,
    LucideArrowLeft,
    LucideFileText,
    LucideLock,
    LucidePaperclip,
    LucidePencil,
    LucideSend,
    LucideTrash2,
    LucideUnlock,
    LucideUpload,
    LucideX,
  ],
  templateUrl: './admin-assignment-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeGrading()' },
})
export class AdminAssignmentDetailComponent {
  private readonly api = inject(AssignmentsService);
  private readonly auth = inject(AdminAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);
  private readonly fb = inject(FormBuilder);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly isStudent = computed(() => this.auth.role() === 'student');

  protected readonly assignment = signal<AssignmentDetail | null>(null);
  protected readonly submissions = signal<AssignmentSubmission[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly statusLabels = ASSIGNMENT_STATUS_LABELS;
  protected readonly statusTone = assignmentStatusTone;
  protected readonly submissionLabel = submissionLabel;
  protected readonly submissionTone = submissionTone;
  protected readonly formatDateTime = formatDateTime;
  protected readonly formatMarks = formatMarks;
  protected readonly fileSize = fileSize;

  // ---- Student hand-in -------------------------------------------------------
  protected readonly mine = computed(() => this.assignment()?.mySubmission ?? null);
  protected readonly answer = signal('');
  protected readonly newFiles = signal<File[]>([]);
  protected readonly removedFileIds = signal<number[]>([]);
  protected readonly submitError = signal<string | null>(null);

  /** Red due date only while work is still owed: for a student, their own work; for staff, while open. */
  protected readonly dueWarning = computed(() => {
    const a = this.assignment();
    if (!a || !a.overdue || a.status !== 'published') return false;
    return this.isStudent() ? (this.mine()?.status ?? 'pending') === 'pending' : true;
  });

  protected readonly canSubmit = computed(
    () => this.assignment()?.status === 'published' && this.mine()?.status !== 'graded',
  );

  protected readonly keptFiles = computed<AssignmentFile[]>(() => {
    const removed = new Set(this.removedFileIds());
    return (this.mine()?.files ?? []).filter((f) => !removed.has(f.id));
  });

  // ---- Teacher grading -------------------------------------------------------
  protected readonly grading = signal<AssignmentSubmission | null>(null);
  protected readonly gradeError = signal<string | null>(null);

  protected readonly gradeForm = this.fb.nonNullable.group({
    marksObtained: [''],
    feedback: ['', Validators.maxLength(5000)],
  });

  /** Live from the class list once loaded, so grading updates the figures. */
  protected readonly progress = computed(() => {
    const rows = this.submissions();
    if (rows.length === 0) return this.assignment()?.counts ?? null;
    return {
      students: rows.length,
      submitted: rows.filter((r) => r.submittedAt !== null).length,
      graded: rows.filter((r) => r.status === 'graded').length,
    };
  });

  protected readonly pending = computed(
    () => this.submissions().filter((s) => s.status === 'pending').length,
  );

  constructor() {
    this.load();
  }

  private load(): void {
    this.api.get(this.id).subscribe({
      next: ({ assignment }) => {
        this.assignment.set(assignment);
        this.resetHandIn();
        this.loading.set(false);
        if (!this.isStudent() && assignment.status !== 'draft') {
          this.loadSubmissions();
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(
          err?.status === 404
            ? 'This assignment does not exist or is not shared with you.'
            : apiErrorMessage(err, 'Could not load the assignment.'),
        );
      },
    });
  }

  private loadSubmissions(): void {
    this.api.submissions(this.id).subscribe({
      next: ({ submissions }) => this.submissions.set(submissions),
      error: (err) => this.error.set(apiErrorMessage(err, 'Could not load the class list.')),
    });
  }

  private resetHandIn(): void {
    this.answer.set(this.mine()?.answerText ?? '');
    this.newFiles.set([]);
    this.removedFileIds.set([]);
  }

  // ---- Teacher actions -------------------------------------------------------

  protected changeStatus(action: 'publish' | 'close' | 'reopen'): void {
    const messages = {
      publish: 'Published. Every student in the class can see it now.',
      close: 'Closed. Students can no longer hand in work.',
      reopen: 'Reopened. Students can hand in work again.',
    };
    this.busy.set(true);
    this.api.changeStatus(this.id, action).subscribe({
      next: () => {
        this.busy.set(false);
        this.flash.success(messages[action]);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(err, 'Could not change the status.'));
      },
    });
  }

  protected async remove(): Promise<void> {
    const current = this.assignment();
    if (!current) return;
    const ok = await this.confirm.ask({
      title: 'Delete assignment',
      message: `Delete "${current.title}" with all student work and marks? This cannot be undone.`,
      confirmText: 'Delete',
    });
    if (!ok) return;

    this.busy.set(true);
    this.api.remove(this.id).subscribe({
      next: () => {
        this.flash.success('Assignment deleted.');
        void this.router.navigate(['/admin/assignments']);
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(apiErrorMessage(err, 'Could not delete the assignment.'));
      },
    });
  }

  protected openGrading(row: AssignmentSubmission): void {
    this.gradeError.set(null);
    this.gradeForm.reset({
      marksObtained: row.marksObtained !== null ? String(row.marksObtained) : '',
      feedback: row.feedback,
    });
    this.grading.set(row);
  }

  protected closeGrading(): void {
    this.grading.set(null);
  }

  protected saveGrade(): void {
    const row = this.grading();
    if (!row || this.busy()) return;
    const raw = this.gradeForm.getRawValue();

    this.busy.set(true);
    this.gradeError.set(null);
    this.api
      .grade(this.id, row.id, {
        marksObtained: raw.marksObtained === '' ? null : Number(raw.marksObtained),
        feedback: raw.feedback.trim(),
      })
      .subscribe({
        next: ({ submission }) => {
          this.busy.set(false);
          this.submissions.update((rows) => rows.map((r) => (r.id === submission.id ? submission : r)));
          this.grading.set(null);
          this.flash.success(`Saved ${submission.student}'s grade.`);
        },
        error: (err) => {
          this.busy.set(false);
          this.gradeError.set(apiErrorMessage(err, 'Could not save the grade.'));
        },
      });
  }

  // ---- Student actions -------------------------------------------------------

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length > 0) {
      this.newFiles.update((prev) => [...prev, ...files]);
    }
    input.value = '';
  }

  protected removeNewFile(index: number): void {
    this.newFiles.update((prev) => prev.filter((_, i) => i !== index));
  }

  protected removeKeptFile(id: number): void {
    this.removedFileIds.update((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  protected submitWork(): void {
    if (this.busy()) return;
    if (!this.answer().trim() && this.keptFiles().length + this.newFiles().length === 0) {
      this.submitError.set('Write an answer or attach at least one file.');
      return;
    }

    const firstTime = this.mine()?.status !== 'submitted';
    this.busy.set(true);
    this.submitError.set(null);
    this.api
      .submit(this.id, {
        answerText: this.answer(),
        files: this.newFiles(),
        removeFileIds: this.removedFileIds(),
      })
      .subscribe({
        next: ({ submission }) => {
          this.busy.set(false);
          this.assignment.update((a) => (a ? { ...a, mySubmission: submission } : a));
          this.resetHandIn();
          this.flash.success(firstTime ? 'Work handed in.' : 'Your work was updated.');
        },
        error: (err) => {
          this.busy.set(false);
          this.submitError.set(apiErrorMessage(err, 'Could not hand in your work.'));
        },
      });
  }
}
