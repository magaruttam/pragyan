import {
  DestroyRef,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideCalendarDays } from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import type {
  TimetableFilter,
  TimetableOptions,
  TimetableTodayData,
} from '../../models/timetable.models';
import { apiErrorMessage, optionLabel, TimetableService } from '../../services/timetable.service';
import { TimetableTodayComponent } from '../../shared/timetable-today/timetable-today.component';

/**
 * "Today" view: the signed-in teacher's or student's periods for today, refreshed every minute.
 * Admins choose a class or teacher.
 */
@Component({
  selector: 'app-admin-timetable-today',
  standalone: true,
  imports: [
    RouterLink,
    HlmAlertImports,
    HlmButton,
    HlmSelectImports,
    TimetableTodayComponent,
    LucideCalendarDays,
  ],
  templateUrl: './admin-timetable-today.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminTimetableTodayComponent {
  private readonly api = inject(TimetableService);

  protected readonly options = signal<TimetableOptions | null>(null);
  protected readonly data = signal<TimetableTodayData | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly target = signal('');

  protected readonly isAdmin = computed(() => this.options()?.role === 'admin');

  protected readonly targetText = computed(() => {
    const [kind, id] = this.target().split(':');
    return kind === 'teacher'
      ? optionLabel(this.options()?.teachers, id ?? '', (t) => t.name)
      : optionLabel(this.options()?.sections, id ?? '', (s) => s.label, 'Class or teacher');
  });

  protected readonly heading = computed(() => {
    const view = this.data()?.view;
    if (!view) {
      return 'Today';
    }
    return view.type === 'section' ? view.section.label : view.teacher.name;
  });

  constructor() {
    this.api.options().subscribe({
      next: (options) => {
        this.options.set(options);
        if (options.role === 'admin' && options.sections[0]) {
          this.target.set(`section:${options.sections[0].id}`);
        }
        this.load();
      },
      error: (err) => this.error.set(apiErrorMessage(err, 'Could not load the timetable.')),
    });

    if (typeof window !== 'undefined') {
      const timer = window.setInterval(() => this.load(), 60_000);
      inject(DestroyRef).onDestroy(() => window.clearInterval(timer));
    }
  }

  protected setTarget(value: unknown): void {
    this.target.set(String(value ?? ''));
    this.load();
  }

  private load(): void {
    if (!this.options()) {
      return;
    }
    this.api.today(this.filter()).subscribe({
      next: (data) => {
        this.data.set(data);
        this.error.set(null);
      },
      error: (err) => this.error.set(apiErrorMessage(err, 'Could not load today’s timetable.')),
    });
  }

  private filter(): TimetableFilter {
    if (!this.isAdmin()) {
      return {};
    }
    const [kind, id] = this.target().split(':');
    return kind === 'teacher' ? { teacherId: +id } : { sectionId: +id };
  }
}
