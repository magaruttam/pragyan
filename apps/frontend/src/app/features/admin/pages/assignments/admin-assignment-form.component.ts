import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideAlertCircle,
  LucideArrowLeft,
  LucideFileText,
  LucidePaperclip,
  LucideSend,
  LucideSave,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { forkJoin, of } from 'rxjs';
import type {
  AssignmentDetail,
  AssignmentFile,
  AssignmentOption,
} from '../../models/assignment.models';
import { AdminFlashService } from '../../services/admin-flash.service';
import { AssignmentsService } from '../../services/assignments.service';
import { apiErrorMessage } from '../../services/timetable.service';
import { fileSize } from './assignment-ui';

/** "sectionId:subjectId" — one select value for the pair a teacher is allocated. */
function targetKey(sectionId: number, subjectId: number): string {
  return `${sectionId}:${subjectId}`;
}

/** ISO timestamp → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Tomorrow at 17:00 local time, a sensible default due date. */
function defaultDue(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(17, 0, 0, 0);
  return toLocalInput(date.toISOString());
}

/**
 * Create or edit an assignment for a whole section. Teachers pick from the sections and subjects
 * they are allocated; admins from every allocation. Class and subject are fixed once published.
 */
@Component({
  selector: 'app-admin-assignment-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmAlertImports,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmTextarea,
    LucideAlertCircle,
    LucideArrowLeft,
    LucideFileText,
    LucidePaperclip,
    LucideSave,
    LucideSend,
    LucideUpload,
    LucideX,
  ],
  templateUrl: './admin-assignment-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAssignmentFormComponent {
  private readonly api = inject(AssignmentsService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(AdminFlashService);
  private readonly fb = inject(FormBuilder);

  protected readonly assignmentId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly isEditing = this.assignmentId !== null;

  protected readonly options = signal<AssignmentOption[]>([]);
  protected readonly assignment = signal<AssignmentDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedFiles = signal<File[]>([]);
  private readonly targetValue = signal('');
  protected readonly removedAttachmentIds = signal<number[]>([]);

  protected readonly fileSize = fileSize;

  /** Class and subject can only change while it is still a draft. */
  protected readonly targetLocked = computed(() => {
    const current = this.assignment();
    return current !== null && current.status !== 'draft';
  });

  protected readonly isDraft = computed(() => (this.assignment()?.status ?? 'draft') === 'draft');

  protected readonly visibleAttachments = computed<AssignmentFile[]>(() => {
    const removed = new Set(this.removedAttachmentIds());
    return (this.assignment()?.attachments ?? []).filter((file) => !removed.has(file.id));
  });

  protected readonly form = this.fb.nonNullable.group({
    target: ['', Validators.required],
    title: ['', [Validators.required, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(20000)],
    dueAt: [defaultDue(), Validators.required],
    totalMarks: ['', [Validators.min(0), Validators.max(1000)]],
  });

  protected readonly targetLabel = (value: unknown): string => {
    const option = this.options().find((o) => targetKey(o.sectionId, o.subjectId) === value);
    if (option) return `${option.section} · ${option.subject}`;
    const current = this.assignment();
    return current && targetKey(current.sectionId, current.subjectId) === value
      ? `${current.section} · ${current.subject}`
      : '';
  };

  protected readonly targetTeacher = computed(() => {
    const value = this.targetValue();
    return this.options().find((o) => targetKey(o.sectionId, o.subjectId) === value)?.teacher ?? '';
  });

  constructor() {
    this.form.controls.target.valueChanges.subscribe((value) => this.targetValue.set(value));

    forkJoin({
      options: this.api.options(),
      detail: this.assignmentId ? this.api.get(this.assignmentId) : of(null),
    }).subscribe({
      next: ({ options, detail }) => {
        this.options.set(options.options);
        if (detail) {
          const a = detail.assignment;
          this.assignment.set(a);
          this.form.reset({
            target: targetKey(a.sectionId, a.subjectId),
            title: a.title,
            description: a.description,
            dueAt: toLocalInput(a.dueAt),
            totalMarks: a.totalMarks !== null ? String(a.totalMarks) : '',
          });
          if (a.status !== 'draft') {
            this.form.controls.target.disable();
          }
        } else if (options.options.length === 1) {
          const only = options.options[0];
          this.form.controls.target.setValue(targetKey(only.sectionId, only.subjectId));
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, 'Could not load the assignment form.'));
      },
    });
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length > 0) {
      this.selectedFiles.update((prev) => [...prev, ...files]);
    }
    input.value = '';
  }

  protected removeSelectedFile(index: number): void {
    this.selectedFiles.update((prev) => prev.filter((_, i) => i !== index));
  }

  protected removeExisting(id: number): void {
    this.removedAttachmentIds.update((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  protected save(publish: boolean): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const [sectionId, subjectId] = raw.target.split(':').map(Number);
    const due = new Date(raw.dueAt);
    if (Number.isNaN(due.getTime())) {
      this.error.set('Choose a valid due date and time.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    this.api
      .save(this.assignmentId, {
        sectionId,
        subjectId,
        title: raw.title.trim(),
        description: raw.description.trim(),
        dueAt: due.toISOString(),
        totalMarks: raw.totalMarks === '' ? null : Number(raw.totalMarks),
        publish,
        attachments: this.selectedFiles(),
        removeAttachmentIds: this.removedAttachmentIds(),
      })
      .subscribe({
        next: ({ assignment }) => {
          this.saving.set(false);
          this.flash.success(
            publish
              ? 'Assignment published. The whole class can see it now.'
              : this.isEditing
                ? 'Assignment saved.'
                : 'Draft saved. Students cannot see it until you publish it.',
          );
          void this.router.navigate(['/admin/assignments', assignment.id]);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(apiErrorMessage(err, 'Could not save the assignment.'));
        },
      });
  }
}
