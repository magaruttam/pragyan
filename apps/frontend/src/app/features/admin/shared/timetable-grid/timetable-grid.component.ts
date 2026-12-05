import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { LucidePlus } from '@lucide/angular';
import type {
  TimetableCellClick,
  TimetableDay,
  TimetableEntry,
  TimetablePeriod,
  TimetableViewData,
} from '../../models/timetable.models';

/**
 * Weekly timetable grid: days across, periods down, break/assembly rows span every day.
 * Works for both the class view (subject + teacher) and the teacher view (subject + class).
 */
@Component({
  selector: 'app-timetable-grid',
  standalone: true,
  imports: [NgTemplateOutlet, LucidePlus],
  templateUrl: './timetable-grid.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimetableGridComponent {
  readonly data = input.required<TimetableViewData>();
  readonly editable = input(false);
  /** day_of_week to highlight (e.g. today), or null. */
  readonly highlightDay = input<number | null>(null);

  readonly cellClick = output<TimetableCellClick>();

  protected readonly mode = computed(() => this.data().view.type);
  protected readonly days = computed(() => this.data().days);
  protected readonly periods = computed(() => this.data().periods);

  private readonly cells = computed(() => {
    const map = new Map<string, TimetableEntry>();
    for (const entry of this.data().entries) {
      map.set(this.key(entry.day, entry.period.id), entry);
    }
    return map;
  });

  protected entryAt(day: TimetableDay, period: TimetablePeriod): TimetableEntry | null {
    return this.cells().get(this.key(day.value, period.id)) ?? null;
  }

  protected isLesson(period: TimetablePeriod): boolean {
    return period.type === 'lesson';
  }

  protected subjectClass(entry: TimetableEntry): string {
    return `tt-subject tt-subject-${entry.subject.colorIndex}`;
  }

  protected onCell(day: TimetableDay, period: TimetablePeriod, entry: TimetableEntry | null): void {
    if (this.editable()) {
      this.cellClick.emit({ day, period, entry });
    }
  }

  private key(day: number, periodId: number): string {
    return `${day}-${periodId}`;
  }
}
