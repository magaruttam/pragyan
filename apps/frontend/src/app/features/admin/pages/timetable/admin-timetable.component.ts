import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCalendarClock, LucidePrinter } from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import type {
  TimetableFilter,
  TimetableOptions,
  TimetableViewData,
} from '../../models/timetable.models';
import { apiErrorMessage, optionLabel, TimetableService } from '../../services/timetable.service';
import { TimetableGridComponent } from '../../shared/timetable-grid/timetable-grid.component';

type ViewBy = 'section' | 'teacher';

/**
 * Read-only weekly timetable for every role.
 * - admin: Class | Teacher switch, any class/teacher, any version
 * - teacher: own timetable, or browse any class
 * - student: own class only, no controls
 */
@Component({
  selector: 'app-admin-timetable',
  standalone: true,
  imports: [
    RouterLink,
    HlmAlertImports,
    HlmBadge,
    HlmButton,
    HlmSelectImports,
    TimetableGridComponent,
    LucideCalendarClock,
    LucidePrinter,
  ],
  templateUrl: './admin-timetable.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminTimetableComponent {
  private readonly api = inject(TimetableService);

  protected readonly options = signal<TimetableOptions | null>(null);
  protected readonly data = signal<TimetableViewData | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly viewBy = signal<ViewBy>('section');
  protected readonly sectionId = signal('');
  protected readonly teacherId = signal('');
  protected readonly timetableId = signal('');

  protected readonly today = new Date().getDay();

  protected readonly role = computed(() => this.options()?.role ?? null);
  protected readonly isAdmin = computed(() => this.role() === 'admin');
  protected readonly isTeacher = computed(() => this.role() === 'teacher');

  protected readonly sectionText = computed(() =>
    optionLabel(this.options()?.sections, this.sectionId(), (s) => s.label, 'Choose a class'),
  );
  protected readonly teacherText = computed(() =>
    optionLabel(this.options()?.teachers, this.teacherId(), (t) => t.name, 'Choose a teacher'),
  );
  protected readonly versionText = computed(() =>
    optionLabel(
      this.options()?.timetables,
      this.timetableId(),
      (v) => `${v.name} (${v.academicYear}, ${v.status})`,
      'Version',
    ),
  );

  protected readonly heading = computed(() => {
    const view = this.data()?.view;
    if (!view) {
      return 'Timetable';
    }
    return view.type === 'section' ? view.section.label : view.teacher.name;
  });

  constructor() {
    this.api.options().subscribe({
      next: (options) => {
        this.options.set(options);
        if (options.role === 'admin') {
          this.sectionId.set(options.sections[0] ? String(options.sections[0].id) : '');
          this.teacherId.set(options.teachers[0] ? String(options.teachers[0].id) : '');
          const published = options.timetables.find((t) => t.status === 'published');
          this.timetableId.set(String((published ?? options.timetables[0])?.id ?? ''));
        }
        if (options.role === 'teacher') {
          this.viewBy.set('teacher');
          this.sectionId.set(options.sections[0] ? String(options.sections[0].id) : '');
        }
        this.load();
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, 'Could not load timetable options.'));
      },
    });
  }

  protected setViewBy(value: ViewBy): void {
    this.viewBy.set(value);
    this.load();
  }

  protected setSection(value: unknown): void {
    this.sectionId.set(String(value ?? ''));
    this.load();
  }

  protected setTeacher(value: unknown): void {
    this.teacherId.set(String(value ?? ''));
    this.load();
  }

  protected setTimetable(value: unknown): void {
    this.timetableId.set(String(value ?? ''));
    this.load();
  }

  protected print(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  protected load(): void {
    const filter = this.filter();
    if (filter === null) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.api.view(filter).subscribe({
      next: (data) => {
        this.data.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.data.set(null);
        this.loading.set(false);
        this.error.set(apiErrorMessage(err, 'Could not load the timetable.'));
      },
    });
  }

  /** Students send no filter: the server always answers with their own class. */
  private filter(): TimetableFilter | null {
    const role = this.role();
    if (role === 'student') {
      return {};
    }
    if (role === 'teacher') {
      return this.viewBy() === 'section' && this.sectionId()
        ? { sectionId: +this.sectionId() }
        : {};
    }
    const timetableId = this.timetableId() ? +this.timetableId() : null;
    if (this.viewBy() === 'section') {
      return this.sectionId() ? { sectionId: +this.sectionId(), timetableId } : null;
    }
    return this.teacherId() ? { teacherId: +this.teacherId(), timetableId } : null;
  }
}
