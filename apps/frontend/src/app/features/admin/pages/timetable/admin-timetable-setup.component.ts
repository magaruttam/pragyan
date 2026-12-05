import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  LucideCalendarRange,
  LucideChevronLeft,
  LucideChevronRight,
  LucidePencil,
  LucidePlus,
  LucideSearch,
  LucideTrash2,
} from '@lucide/angular';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type {
  PeriodType,
  SubjectAllocation,
  TimetableOptions,
  TimetablePeriod,
  TimetableRoom,
} from '../../models/timetable.models';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminFlashService } from '../../services/admin-flash.service';
import { apiErrorMessage, optionLabel, TimetableService } from '../../services/timetable.service';

type SetupTab = 'periods' | 'allocations' | 'rooms';
type AllocationView = 'class' | 'teacher';
type PlanStatus = 'under' | 'ok' | 'over';

/** With this many sections or fewer the grid starts on "All classes"; above it, on one grade. */
const ALL_CLASSES_LIMIT = 4;

interface SectionPlan {
  id: number;
  label: string;
  classId: number;
  planned: number;
  status: PlanStatus;
}

interface GradeOption {
  classId: number;
  name: string;
  sectionCount: number;
  complete: boolean;
}

/** One subject a teacher teaches, with the classes they teach it to. */
interface TeacherSubject {
  subjectId: number;
  subject: string;
  colorIndex: number;
  periods: number;
  allocations: SubjectAllocation[];
}

interface TeacherPlan {
  id: number;
  name: string;
  total: number;
  classCount: number;
  subjects: TeacherSubject[];
}

/**
 * Timetable setup: periods and breaks (school day timings), who teaches what (subject allocations) and rooms.
 *
 * "Who teaches what" shows the whole school at once: a subjects × classes grid (click a cell to
 * assign or change the teacher) and a per-teacher list with weekly totals.
 */
@Component({
  selector: 'app-admin-timetable-setup',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmTableImports,
    LucideCalendarRange,
    LucideChevronLeft,
    LucideChevronRight,
    LucidePencil,
    LucidePlus,
    LucideSearch,
    LucideTrash2,
  ],
  templateUrl: './admin-timetable-setup.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closeModal()' },
})
export class AdminTimetableSetupComponent {
  private readonly api = inject(TimetableService);
  private readonly fb = inject(FormBuilder);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly tab = signal<SetupTab>('periods');
  protected readonly options = signal<TimetableOptions | null>(null);
  protected readonly periods = signal<TimetablePeriod[]>([]);
  protected readonly rooms = signal<TimetableRoom[]>([]);
  protected readonly allocations = signal<SubjectAllocation[]>([]);
  protected readonly allocationView = signal<AllocationView>('class');
  protected readonly showAllSubjects = signal(false);
  /** Grade shown in the grid: a class id, or 'all'. */
  protected readonly gradeId = signal<string>('all');
  protected readonly teacherSearch = signal('');
  /** Class and subject are fixed when the form is opened from a grid cell or for editing. */
  protected readonly allocationLocked = signal(false);
  protected readonly modal = signal<SetupTab | null>(null);
  protected readonly editingId = signal<number | null>(null);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly periodTypes: PeriodType[] = ['lesson', 'break', 'assembly'];

  protected readonly lessonPeriodsPerDay = computed(
    () => this.periods().filter((p) => p.type === 'lesson').length,
  );
  protected readonly lessonSlots = computed(
    () => this.lessonPeriodsPerDay() * (this.options()?.days.length ?? 0),
  );

  protected readonly periodForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(50)]],
    start: ['', Validators.required],
    end: ['', Validators.required],
    type: ['lesson' as PeriodType, Validators.required],
    sortOrder: [0, [Validators.min(0)]],
  });

  protected readonly allocationForm = this.fb.nonNullable.group({
    sectionId: ['', Validators.required],
    subjectId: ['', Validators.required],
    teacherId: ['', Validators.required],
    periodsPerWeek: [5, [Validators.required, Validators.min(1), Validators.max(60)]],
  });

  protected readonly roomForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    type: [''],
  });

  private readonly periodValue = toSignal(this.periodForm.valueChanges, {
    initialValue: this.periodForm.getRawValue(),
  });
  private readonly allocationValue = toSignal(this.allocationForm.valueChanges, {
    initialValue: this.allocationForm.getRawValue(),
  });

  /** "sectionId:subjectId" → allocation, for the grid cells. */
  protected readonly allocationMap = computed(
    () => new Map(this.allocations().map((a) => [`${a.sectionId}:${a.subjectId}`, a])),
  );

  private readonly usedSubjectIds = computed(
    () => new Set(this.allocations().map((a) => a.subjectId)),
  );

  /** Subjects taught in the classes currently shown in the grid. */
  private readonly visibleSubjectIds = computed(() => {
    const visible = new Set(this.visibleSections().map((s) => s.id));
    return new Set(
      this.allocations()
        .filter((a) => visible.has(a.sectionId))
        .map((a) => a.subjectId),
    );
  });

  /** Grid rows: subjects taught in the shown classes, or every subject when asked. */
  protected readonly gridSubjects = computed(() => {
    const subjects = this.options()?.subjects ?? [];
    if (this.showAllSubjects()) {
      return subjects;
    }
    const used = this.visibleSubjectIds();
    return subjects.filter((s) => used.has(s.id));
  });

  protected readonly unusedSubjectCount = computed(
    () => (this.options()?.subjects.length ?? 0) - this.visibleSubjectIds().size,
  );

  /** Grid columns with how many of each class's weekly lesson periods are planned. */
  protected readonly sectionPlans = computed<SectionPlan[]>(() => {
    const slots = this.lessonSlots();
    return (this.options()?.sections ?? []).map((section) => {
      const planned = this.allocations()
        .filter((a) => a.sectionId === section.id)
        .reduce((sum, a) => sum + a.periodsPerWeek, 0);
      const status: PlanStatus = planned > slots ? 'over' : planned < slots ? 'under' : 'ok';
      return { id: section.id, label: section.label, classId: section.classId, planned, status };
    });
  });

  /** One entry per grade (Class 1, Class 2…), in the order the sections come in. */
  protected readonly grades = computed<GradeOption[]>(() => {
    const grades = new Map<number, GradeOption>();
    for (const section of this.options()?.sections ?? []) {
      const plan = this.sectionPlans().find((p) => p.id === section.id);
      const grade = grades.get(section.classId) ?? {
        classId: section.classId,
        name: section.className || section.label,
        sectionCount: 0,
        complete: true,
      };
      grade.sectionCount++;
      grade.complete = grade.complete && plan?.status === 'ok';
      grades.set(section.classId, grade);
    }
    return [...grades.values()];
  });

  /** Grid columns: the sections of the chosen grade, or all of them. */
  protected readonly visibleSections = computed(() => {
    const grade = this.gradeId();
    return grade === 'all'
      ? this.sectionPlans()
      : this.sectionPlans().filter((p) => String(p.classId) === grade);
  });

  protected readonly gradeText = computed(
    () => this.grades().find((g) => String(g.classId) === this.gradeId())?.name ?? 'All classes',
  );

  private readonly gradeIndex = computed(() =>
    this.grades().findIndex((g) => String(g.classId) === this.gradeId()),
  );

  protected readonly canStepBack = computed(() => this.gradeIndex() > 0);
  protected readonly canStepForward = computed(
    () => this.gradeIndex() >= 0 && this.gradeIndex() < this.grades().length - 1,
  );

  /** Sections anywhere in the school whose week is not fully planned (shown as shortcuts). */
  protected readonly incompleteSections = computed(() =>
    this.sectionPlans().filter((p) => p.status !== 'ok'),
  );

  /** Every teacher with what they teach and their weekly total (busiest first). */
  protected readonly teacherPlans = computed<TeacherPlan[]>(() =>
    (this.options()?.teachers ?? [])
      .map((teacher) => {
        const allocations = this.allocations().filter((a) => a.teacherId === teacher.id);
        const subjects = new Map<number, TeacherSubject>();
        for (const a of allocations) {
          const entry = subjects.get(a.subjectId) ?? {
            subjectId: a.subjectId,
            subject: a.subject,
            colorIndex: a.colorIndex,
            periods: 0,
            allocations: [],
          };
          entry.periods += a.periodsPerWeek;
          entry.allocations.push(a);
          subjects.set(a.subjectId, entry);
        }
        return {
          id: teacher.id,
          name: teacher.name,
          total: allocations.reduce((sum, a) => sum + a.periodsPerWeek, 0),
          classCount: new Set(allocations.map((a) => a.sectionId)).size,
          subjects: [...subjects.values()].sort((a, b) => b.periods - a.periods),
        };
      })
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
  );

  protected readonly unassignedTeacherCount = computed(
    () => this.teacherPlans().filter((t) => t.total === 0).length,
  );

  /** Teachers matching the search by name, subject or class. */
  protected readonly visibleTeacherPlans = computed(() => {
    const query = this.teacherSearch().trim().toLowerCase();
    if (!query) {
      return this.teacherPlans();
    }
    return this.teacherPlans().filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        t.subjects.some(
          (subject) =>
            subject.subject.toLowerCase().includes(query) ||
            subject.allocations.some((a) => a.section.toLowerCase().includes(query)),
        ),
    );
  });

  protected readonly periodTypeValue = computed(() => this.periodValue().type ?? 'lesson');
  /** Reads the controls directly: valueChanges omits them while they are disabled (locked). */
  protected readonly allocationSectionText = computed(() => {
    this.allocationValue();
    return optionLabel(
      this.options()?.sections,
      this.allocationForm.controls.sectionId.value,
      (s) => s.label,
      'Choose a class',
    );
  });
  protected readonly allocationSubjectText = computed(() => {
    this.allocationValue();
    return optionLabel(
      this.options()?.subjects,
      this.allocationForm.controls.subjectId.value,
      (s) => s.name,
      'Choose a subject',
    );
  });
  /** "Class 8-A: 35 of 42 periods planned" for the class chosen in the form. */
  protected readonly allocationSectionPlan = computed(() => {
    this.allocationValue();
    const id = +this.allocationForm.controls.sectionId.value;
    return this.sectionPlans().find((p) => p.id === id) ?? null;
  });
  protected readonly allocationTeacherText = computed(() =>
    optionLabel(
      this.options()?.teachers,
      this.allocationValue().teacherId ?? '',
      (t) => t.name,
      'Choose a teacher',
    ),
  );

  constructor() {
    this.api.options().subscribe((options) => {
      this.options.set(options);
      const firstGrade = options.sections[0]?.classId;
      this.gradeId.set(
        options.sections.length > ALL_CLASSES_LIMIT && firstGrade ? String(firstGrade) : 'all',
      );
      this.loadAllocations();
    });
    this.loadPeriods();
    this.loadRooms();
  }

  private loadPeriods(): void {
    this.api.periods().subscribe((res) => this.periods.set(res.periods));
  }

  private loadRooms(): void {
    this.api.rooms().subscribe((res) => this.rooms.set(res.rooms));
  }

  private loadAllocations(): void {
    this.api.allocations().subscribe((res) => this.allocations.set(res.allocations));
  }

  protected setGrade(value: unknown): void {
    this.gradeId.set(String(value ?? 'all'));
  }

  protected stepGrade(delta: number): void {
    const grade = this.grades()[this.gradeIndex() + delta];
    if (grade) {
      this.gradeId.set(String(grade.classId));
    }
  }

  /** Jump the grid to the grade of a section that still needs planning. */
  protected showSection(plan: SectionPlan): void {
    this.allocationView.set('class');
    this.gradeId.set(String(plan.classId));
  }

  /** "Class 8-A" → "8-A", to keep long class lists short. */
  protected shortSection(label: string): string {
    return label.replace(/^Class\s+/i, '');
  }

  protected allocationFor(sectionId: number, subjectId: number): SubjectAllocation | undefined {
    return this.allocationMap().get(`${sectionId}:${subjectId}`);
  }

  protected planText(plan: SectionPlan): string {
    const slots = this.lessonSlots();
    if (plan.status === 'ok') {
      return `All ${slots} planned`;
    }
    return plan.status === 'under'
      ? `${slots - plan.planned} of ${slots} not planned`
      : `${plan.planned - slots} too many`;
  }

  protected planTone(status: PlanStatus): string {
    if (status === 'ok') {
      return 'text-foreground';
    }
    return status === 'over' ? 'text-destructive' : 'text-muted-foreground';
  }

  // ---- Modals ---------------------------------------------------------------

  protected openPeriod(period?: TimetablePeriod): void {
    const last = this.periods().at(-1);
    this.editingId.set(period?.id ?? null);
    this.periodForm.reset(
      period
        ? {
            name: period.name,
            start: period.start,
            end: period.end,
            type: period.type,
            sortOrder: period.sortOrder,
          }
        : {
            name: '',
            start: last?.end ?? '',
            end: '',
            type: 'lesson',
            sortOrder: (last?.sortOrder ?? 0) + 1,
          },
    );
    this.open('periods');
  }

  /** Edit an existing assignment. */
  protected openAllocation(allocation: SubjectAllocation): void {
    this.startAllocation(
      {
        sectionId: allocation.sectionId,
        subjectId: allocation.subjectId,
        teacherId: allocation.teacherId,
        periodsPerWeek: allocation.periodsPerWeek,
      },
      allocation.id,
    );
  }

  /** A grid cell: edit its assignment, or start a new one for that class and subject. */
  protected openCell(sectionId: number, subjectId: number): void {
    const existing = this.allocationFor(sectionId, subjectId);
    if (existing) {
      this.openAllocation(existing);
    } else {
      this.startAllocation({ sectionId, subjectId });
    }
  }

  /** Free-form "Assign" (optionally for a given teacher): class and subject are chosen in the form. */
  protected openNewAllocation(teacherId?: number): void {
    this.startAllocation({ teacherId });
  }

  private startAllocation(
    value: { sectionId?: number; subjectId?: number; teacherId?: number; periodsPerWeek?: number },
    id: number | null = null,
  ): void {
    const locked = value.sectionId !== undefined && value.subjectId !== undefined;
    this.editingId.set(id);
    this.allocationLocked.set(locked);
    this.allocationForm.reset({
      sectionId: value.sectionId ? String(value.sectionId) : '',
      subjectId: value.subjectId ? String(value.subjectId) : '',
      teacherId: value.teacherId ? String(value.teacherId) : '',
      periodsPerWeek: value.periodsPerWeek ?? this.suggestedPeriods(),
    });
    for (const control of [
      this.allocationForm.controls.sectionId,
      this.allocationForm.controls.subjectId,
    ]) {
      if (locked) {
        control.disable();
      } else {
        control.enable();
      }
    }
    this.open('allocations');
  }

  /** An even share of the week across the subjects in use, as a starting value. */
  private suggestedPeriods(): number {
    const subjects = Math.max(1, this.usedSubjectIds().size);
    return Math.max(1, Math.floor(this.lessonSlots() / subjects)) || 5;
  }

  protected async removeEditingAllocation(): Promise<void> {
    const allocation = this.allocations().find((a) => a.id === this.editingId());
    if (allocation) {
      this.modal.set(null);
      await this.removeAllocation(allocation);
    }
  }

  protected openRoom(room?: TimetableRoom): void {
    this.editingId.set(room?.id ?? null);
    this.roomForm.reset({ name: room?.name ?? '', type: room?.type ?? '' });
    this.open('rooms');
  }

  private open(kind: SetupTab): void {
    this.formError.set(null);
    this.modal.set(kind);
  }

  protected closeModal(): void {
    this.modal.set(null);
  }

  protected save(): void {
    const kind = this.modal();
    const id = this.editingId() ?? undefined;
    const form =
      kind === 'periods' ? this.periodForm : kind === 'rooms' ? this.roomForm : this.allocationForm;
    if (form.invalid) {
      form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set(null);

    const done = (message: string, reload: () => void) => ({
      next: () => {
        this.saving.set(false);
        this.modal.set(null);
        this.flash.success(message);
        reload();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(apiErrorMessage(err, 'Could not save.'));
      },
    });

    if (kind === 'periods') {
      this.api
        .savePeriod(this.periodForm.getRawValue(), id)
        .subscribe(done(id ? 'Period updated.' : 'Period added.', () => this.loadPeriods()));
    } else if (kind === 'rooms') {
      const value = this.roomForm.getRawValue();
      this.api
        .saveRoom({ name: value.name, type: value.type || null }, id)
        .subscribe(done(id ? 'Room updated.' : 'Room added.', () => this.loadRooms()));
    } else {
      const value = this.allocationForm.getRawValue();
      const request = id
        ? this.api.updateAllocation(id, {
            teacherId: +value.teacherId,
            periodsPerWeek: value.periodsPerWeek,
          })
        : this.api.createAllocation({
            sectionId: +value.sectionId,
            subjectId: +value.subjectId,
            teacherId: +value.teacherId,
            periodsPerWeek: value.periodsPerWeek,
          });
      request.subscribe(
        done(id ? 'Teacher updated.' : 'Teacher assigned.', () => this.loadAllocations()),
      );
    }
  }

  protected async removePeriod(period: TimetablePeriod): Promise<void> {
    if (await this.ask('Delete period', `Delete ${period.name} (${period.start}–${period.end})?`)) {
      this.api
        .deletePeriod(period.id)
        .subscribe(this.removed('Period deleted.', () => this.loadPeriods()));
    }
  }

  protected async removeAllocation(allocation: SubjectAllocation): Promise<void> {
    if (
      await this.ask(
        'Remove subject from class',
        `Stop teaching ${allocation.subject} in ${allocation.section}? Lessons already in the timetable stay until you change them in the editor.`,
        'Remove',
      )
    ) {
      this.api
        .deleteAllocation(allocation.id)
        .subscribe(this.removed('Subject removed from class.', () => this.loadAllocations()));
    }
  }

  protected async removeRoom(room: TimetableRoom): Promise<void> {
    if (
      await this.ask(
        'Delete room',
        `Delete ${room.name}? Lessons using it will keep their slot without a room.`,
      )
    ) {
      this.api.deleteRoom(room.id).subscribe(this.removed('Room deleted.', () => this.loadRooms()));
    }
  }

  private ask(title: string, message: string, confirmText = 'Delete'): Promise<boolean> {
    return this.confirm.ask({ title, message, confirmText, destructive: true });
  }

  private removed(message: string, reload: () => void) {
    return {
      next: () => {
        this.flash.success(message);
        reload();
      },
      error: (err: unknown) => this.flash.error(apiErrorMessage(err, 'Could not delete.')),
    };
  }
}
