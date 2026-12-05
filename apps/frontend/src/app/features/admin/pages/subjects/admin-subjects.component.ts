import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideBook,
  LucideFolderOpen,
  LucidePencil,
  LucidePlus,
  LucidePrinter,
  LucideTrash2,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminFlashService } from '../../services/admin-flash.service';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';

export interface SubjectRecord {
  id: number;
  name: string;
  code: string;
  max_marks: number;
  passing_marks: number;
  assigned_classes: string[] | null;
}

interface SubjectClassOption {
  id: number;
  className: string;
}

interface SubjectsApiResponse {
  subjects: SubjectRecord[];
  classes: SubjectClassOption[];
}

@Component({
  selector: 'app-admin-subjects',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmAlertImports,
    HlmBadge,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmTableImports,
    AdminEmptyStateComponent,
    LucideFolderOpen,
    LucidePencil,
    LucidePlus,
    LucidePrinter,
    LucideTrash2,
  ],
  templateUrl: './admin-subjects.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeModal()',
  },
})
export class AdminSubjectsComponent {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly bookIcon = LucideBook;
  protected readonly subjects = signal<SubjectRecord[]>([]);
  protected readonly classOptions = signal<SubjectClassOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly searchQuery = signal('');
  protected readonly classFilter = signal('');

  protected readonly modalOpen = signal(false);
  protected readonly editingSubject = signal<SubjectRecord | null>(null);
  protected readonly selectedClasses = signal<string[]>([]);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]],
    code: ['', [Validators.required, Validators.maxLength(50)]],
    max_marks: [100, [Validators.required, Validators.min(1)]],
    passing_marks: [33, [Validators.required, Validators.min(0)]],
  });

  protected readonly filteredSubjects = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cls = this.classFilter();

    return this.subjects().filter((s) => {
      if (cls && !(s.assigned_classes ?? []).includes(cls)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        (s.assigned_classes ?? []).some((c) => c.toLowerCase().includes(q))
      );
    });
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);

    this.http.get<SubjectsApiResponse>('/api/admin/subjects').subscribe({
      next: (res) => {
        this.subjects.set(res.subjects ?? []);
        this.classOptions.set(res.classes ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message ?? 'Failed to load subjects.');
      },
    });
  }

  protected openAddModal(): void {
    this.editingSubject.set(null);
    this.formError.set(null);
    this.selectedClasses.set([]);
    this.form.reset({
      name: '',
      code: '',
      max_marks: 100,
      passing_marks: 33,
    });
    this.modalOpen.set(true);
  }

  protected openEditModal(subject: SubjectRecord): void {
    this.editingSubject.set(subject);
    this.formError.set(null);
    this.selectedClasses.set([...(subject.assigned_classes ?? [])]);
    this.form.reset({
      name: subject.name,
      code: subject.code,
      max_marks: subject.max_marks,
      passing_marks: subject.passing_marks,
    });
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.formError.set(null);
  }

  protected toggleClass(className: string): void {
    this.selectedClasses.update((current) =>
      current.includes(className)
        ? current.filter((c) => c !== className)
        : [...current, className],
    );
  }

  protected save(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      code: raw.code.trim().toUpperCase(),
      max_marks: Number(raw.max_marks) || 100,
      passing_marks: Number(raw.passing_marks) || 0,
      assigned_classes: this.selectedClasses(),
    };

    const editing = this.editingSubject();
    this.saving.set(true);
    this.formError.set(null);

    if (editing) {
      this.http
        .put<{ subject: SubjectRecord }>(`/api/admin/subjects/${editing.id}`, payload)
        .subscribe({
          next: (res) => {
            this.subjects.update((list) =>
              list.map((s) => (s.id === editing.id ? res.subject : s)),
            );
            this.saving.set(false);
            this.closeModal();
            this.flash.success('Subject updated successfully.');
          },
          error: (err) => {
            this.saving.set(false);
            this.formError.set(err?.error?.message ?? 'Failed to update subject.');
          },
        });
      return;
    }

    this.http.post<{ subject: SubjectRecord }>('/api/admin/subjects', payload).subscribe({
      next: (res) => {
        this.subjects.update((list) => [res.subject, ...list]);
        this.saving.set(false);
        this.closeModal();
        this.flash.success('Subject created successfully.');
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message ?? 'Failed to create subject.');
      },
    });
  }

  protected async remove(subject: SubjectRecord): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete Subject',
      message: `Delete subject "${subject.name}" (${subject.code})? This cannot be undone.`,
      confirmText: 'Delete Subject',
    });
    if (!ok) {
      return;
    }

    this.http.delete(`/api/admin/subjects/${subject.id}`).subscribe({
      next: () => {
        this.subjects.update((list) => list.filter((s) => s.id !== subject.id));
        this.flash.success(`${subject.name} deleted.`);
      },
      error: () => {
        this.flash.error('Failed to delete subject.');
      },
    });
  }

  protected exportCsv(): void {
    const rows = [
      ['Subject Name', 'Code', 'Max Marks', 'Passing Marks', 'Assigned Classes'],
      ...this.filteredSubjects().map((s) => [
        s.name,
        s.code,
        String(s.max_marks),
        String(s.passing_marks),
        (s.assigned_classes ?? []).join('; '),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'subjects.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  protected printPage(): void {
    if (typeof window !== 'undefined') window.print();
  }
}
