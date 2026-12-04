import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  LucideArchive,
  LucideCopyPlus,
  LucideRotateCcw,
  LucideSend,
  LucideSettings2,
  LucideTrash2,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import type {
  SubjectLoad,
  TimetableCellClick,
  TimetableOptions,
  TimetableRoom,
  TimetableTeacherRef,
  TimetableVersion,
  TimetableViewData,
} from '../../models/timetable.models';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminFlashService } from '../../services/admin-flash.service';
import { apiErrorMessage, optionLabel, TimetableService } from '../../services/timetable.service';
import { TimetableGridComponent } from '../../shared/timetable-grid/timetable-grid.component';

/**
 * Admin timetable editor: pick a version and a class, click cells to add/edit/remove lessons,
 * watch per-subject load, and publish/archive versions.
 */
@Component({
  selector: 'app-admin-timetable-editor',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmAlertImports,
    HlmBadge,
    HlmButton,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    TimetableGridComponent,
    LucideArchive,
    LucideCopyPlus,
    LucideRotateCcw,
    LucideSend,
    LucideSettings2,
    LucideTrash2,
  ],
  templateUrl: './admin-timetable-editor.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeModals()' },
})
export class AdminTimetableEditorComponent {
  private readonly api = inject(TimetableService);
  private readonly fb = inject(FormBuilder);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly options = signal<TimetableOptions | null>(null);
  protected readonly versions = signal<TimetableVersion[]>([]);
  protected readonly timetableId = signal('');
  protected readonly sectionId = signal('');
  protected readonly data = signal<TimetableViewData | null>(null);
  protected readonly load = signal<SubjectLoad[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal(false);

  protected readonly version = computed(
    () => this.versions().find((v) => String(v.id) === this.timetableId()) ?? null,
  );
  protected readonly editable = computed(() => {
    const status = this.version()?.status;
    return status === 'draft' || status === 'published';
  });
  protected readonly sectionLabel = computed(() => {
    const view = this.data()?.view;
    return view?.type === 'section' ? view.section.label : '';
  });
  protected readonly scheduledTotal = computed(() =>
    this.load().reduce((sum, row) => sum + row.scheduled, 0),
  );
  protected readonly allocatedTotal = computed(() =>
    this.load().reduce((sum, row) => sum + row.allocated, 0),
  );

  // Cell modal
  protected readonly cell = signal<TimetableCellClick | null>(null);
  protected readonly teachers = signal<TimetableTeacherRef[]>([]);
  protected readonly rooms = signal<TimetableRoom[]>([]);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly form = this.fb.nonNullable.group({
    subjectId: ['', Validators.required],
    teacherId: ['', Validators.required],
    roomId: [''],
  });

  // Version modal
  protected readonly versionModalOpen = signal(false);
  protected readonly versionForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    academicYear: ['', [Validators.required, Validators.maxLength(20)]],
    copyFromId: [''],
  });

  private readonly cellValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  private readonly copyFromValue = toSignal(this.versionForm.controls.copyFromId.valueChanges, {
    initialValue: '',
  });

  protected readonly versionText = computed(() =>
    optionLabel(
      this.versions(),
      this.timetableId(),
      (v) => `${v.name} (${v.academicYear}, ${v.status})`,
      'Choose a version',
    ),
  );
  protected readonly sectionText = computed(() =>
    optionLabel(this.options()?.sections, this.sectionId(), (s) => s.label, 'Choose a class'),
  );
  protected readonly cellSubjectText = computed(() => {
    const id = this.cellValue().subjectId ?? '';
    const row = this.load().find((r) => String(r.subjectId) === id);
    return row ? `${row.subject} (${row.scheduled}/${row.allocated})` : 'Choose a subject';
  });
  protected readonly cellTeacherText = computed(() => {
    const id = this.cellValue().teacherId ?? '';
    const current = this.cell()?.entry?.teacher;
    return (
      optionLabel(this.teachers(), id, (t) => t.name) ||
      (current && String(current.id) === id ? current.name : 'Choose a teacher')
    );
  });
  protected readonly cellRoomText = computed(() =>
    optionLabel(this.rooms(), this.cellValue().roomId ?? '', (r) => r.name, 'No room'),
  );
  protected readonly copyFromText = computed(() =>
    optionLabel(
      this.versions(),
      this.copyFromValue(),
      (v) => `${v.name} (${v.academicYear})`,
      'Start empty',
    ),
  );

  constructor() {
    this.api.options().subscribe({
      next: (options) => {
        this.options.set(options);
        this.versions.set(options.timetables);
        this.sectionId.set(options.sections[0] ? String(options.sections[0].id) : '');
        const preferred =
          options.timetables.find((t) => t.status === 'draft') ??
          options.timetables.find((t) => t.status === 'published') ??
          options.timetables[0];
        this.timetableId.set(preferred ? String(preferred.id) : '');
        this.refresh();
      },
      error: (err) => this.error.set(apiErrorMessage(err, 'Could not load the editor.')),
    });
  }

  protected setTimetable(value: unknown): void {
    this.timetableId.set(String(value ?? ''));
    this.refresh();
  }

  protected setSection(value: unknown): void {
    this.sectionId.set(String(value ?? ''));
    this.refresh();
  }

  protected refresh(): void {
    const timetableId = +this.timetableId();
    const sectionId = +this.sectionId();
    if (!timetableId || !sectionId) {
      this.data.set(null);
      this.load.set([]);
      return;
    }
    this.api.view({ timetableId, sectionId }).subscribe({
      next: (data) => {
        this.data.set(data);
        this.error.set(null);
      },
      error: (err) => this.error.set(apiErrorMessage(err, 'Could not load the timetable.')),
    });
    this.refreshLoad();
  }

  private refreshLoad(): void {
    this.api.load(+this.timetableId(), +this.sectionId()).subscribe({
      next: (res) => this.load.set(res.load),
      error: () => this.load.set([]),
    });
  }

  // ---- Cells ---------------------------------------------------------------

  protected openCell(click: TimetableCellClick): void {
    this.cell.set(click);
    this.formError.set(null);
    this.form.reset({
      subjectId: click.entry ? String(click.entry.subject.id) : '',
      teacherId: click.entry ? String(click.entry.teacher.id) : '',
      roomId: click.entry?.room ? String(click.entry.room.id) : '',
    });
    this.teachers.set([]);
    this.loadAvailability();
  }

  /**
   * The select emits valueChange before it updates the form control, so use the emitted value
   * instead of reading the control (which would still hold the previous subject).
   */
  protected onSubjectChange(value: unknown): void {
    this.form.controls.teacherId.setValue('');
    this.loadAvailability(typeof value === 'string' ? value : String(value ?? ''));
  }

  private loadAvailability(subjectId = this.form.controls.subjectId.value): void {
    const cell = this.cell();
    if (!cell) {
      return;
    }
    this.api
      .available(+this.timetableId(), {
        sectionId: +this.sectionId(),
        subjectId: subjectId ? +subjectId : null,
        dayOfWeek: cell.day.value,
        periodId: cell.period.id,
        entryId: cell.entry?.id ?? null,
      })
      .subscribe({
        next: (res) => {
          this.teachers.set(res.teachers);
          this.rooms.set(res.rooms);
          const current = this.form.controls.teacherId.value;
          if (!current && res.teachers.length === 1) {
            this.form.controls.teacherId.setValue(String(res.teachers[0].id));
          }
        },
        error: (err) => this.formError.set(apiErrorMessage(err, 'Could not check availability.')),
      });
  }

  protected saveCell(): void {
    const cell = this.cell();
    if (!cell || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const payload = {
      timetableId: +this.timetableId(),
      sectionId: +this.sectionId(),
      dayOfWeek: cell.day.value,
      periodId: cell.period.id,
      subjectId: +value.subjectId,
      teacherId: +value.teacherId,
      roomId: value.roomId ? +value.roomId : null,
    };
    this.saving.set(true);
    this.formError.set(null);
    const request = cell.entry
      ? this.api.updateEntry(cell.entry.id, payload)
      : this.api.createEntry(payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.cell.set(null);
        this.flash.success(cell.entry ? 'Lesson updated.' : 'Lesson added.');
        this.refresh();
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(err, 'Could not save the lesson.'));
      },
    });
  }

  protected async removeCell(): Promise<void> {
    const entry = this.cell()?.entry;
    if (!entry) {
      return;
    }
    const ok = await this.confirm.ask({
      title: 'Remove lesson',
      message: `Remove ${entry.subject.name} (${entry.teacher.shortName}) from this slot?`,
      confirmText: 'Remove',
      destructive: true,
    });
    if (!ok) {
      return;
    }
    this.api.deleteEntry(entry.id).subscribe({
      next: () => {
        this.cell.set(null);
        this.flash.success('Lesson removed.');
        this.refresh();
      },
      error: (err) => this.formError.set(apiErrorMessage(err, 'Could not remove the lesson.')),
    });
  }

  // ---- Versions ------------------------------------------------------------

  protected openVersionModal(): void {
    this.versionForm.reset({
      name: '',
      academicYear: this.options()?.academicYear ?? '',
      copyFromId: this.timetableId(),
    });
    this.versionModalOpen.set(true);
  }

  protected createVersion(): void {
    if (this.versionForm.invalid) {
      this.versionForm.markAllAsTouched();
      return;
    }
    const value = this.versionForm.getRawValue();
    this.busy.set(true);
    this.api
      .createVersion({
        name: value.name,
        academicYear: value.academicYear,
        copyFromId: value.copyFromId ? +value.copyFromId : null,
      })
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.versionModalOpen.set(false);
          this.versions.update((list) => [res.timetable, ...list]);
          this.timetableId.set(String(res.timetable.id));
          this.flash.success('Draft created.');
          this.refresh();
        },
        error: (err) => {
          this.busy.set(false);
          this.flash.error(apiErrorMessage(err, 'Could not create the timetable.'));
        },
      });
  }

  protected async changeStatus(action: 'publish' | 'archive' | 'restore'): Promise<void> {
    const version = this.version();
    if (!version) {
      return;
    }
    if (action === 'publish') {
      const ok = await this.confirm.ask({
        title: 'Publish timetable',
        message: `Publish "${version.name}"? Students and teachers will see it immediately, and any other published timetable for ${version.academicYear} will be archived.`,
        confirmText: 'Publish',
      });
      if (!ok) {
        return;
      }
    }
    this.busy.set(true);
    this.api.setVersionStatus(version.id, action).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.reloadVersions();
        this.flash.success(res.message ?? `Timetable ${res.timetable.status}.`);
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(apiErrorMessage(err, 'Could not change the timetable status.'));
      },
    });
  }

  protected async deleteVersion(): Promise<void> {
    const version = this.version();
    if (!version) {
      return;
    }
    const ok = await this.confirm.ask({
      title: 'Delete timetable',
      message: `Delete "${version.name}" and all its lessons? This cannot be undone.`,
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) {
      return;
    }
    this.api.deleteVersion(version.id).subscribe({
      next: () => {
        this.flash.success('Timetable deleted.');
        this.timetableId.set('');
        this.reloadVersions();
      },
      error: (err) => this.flash.error(apiErrorMessage(err, 'Could not delete the timetable.')),
    });
  }

  private reloadVersions(): void {
    this.api.versions().subscribe((res) => {
      this.versions.set(res.timetables);
      if (!res.timetables.some((v) => String(v.id) === this.timetableId())) {
        this.timetableId.set(res.timetables[0] ? String(res.timetables[0].id) : '');
      }
      this.refresh();
    });
  }

  protected closeModals(): void {
    this.cell.set(null);
    this.versionModalOpen.set(false);
  }

  protected loadTone(row: SubjectLoad): string {
    if (row.status === 'ok') {
      return 'text-foreground';
    }
    return row.status === 'over' ? 'text-destructive' : 'text-muted-foreground';
  }
}
