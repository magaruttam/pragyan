import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { TimetableTodayData, TimetableTodaySlot } from '../../models/timetable.models';

/**
 * Today's periods as a mobile-friendly list, with "Now" and "Next" called out at the top.
 */
@Component({
  selector: 'app-timetable-today',
  standalone: true,
  templateUrl: './timetable-today.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimetableTodayComponent {
  readonly data = input.required<TimetableTodayData>();

  protected readonly mode = computed(() => this.data().view.type);

  protected readonly current = computed(() => this.slotFor(this.data().currentPeriodId));
  protected readonly next = computed(() => this.slotFor(this.data().nextPeriodId));

  protected isCurrent(slot: TimetableTodaySlot): boolean {
    return slot.period.id === this.data().currentPeriodId;
  }

  protected isPast(slot: TimetableTodaySlot): boolean {
    return this.data().isSchoolDay && slot.period.end <= this.data().now;
  }

  protected title(slot: TimetableTodaySlot | null): string {
    if (!slot) {
      return '';
    }
    if (slot.period.type !== 'lesson') {
      return slot.period.name;
    }
    if (slot.entry) {
      return slot.entry.subject.name;
    }
    return this.mode() === 'teacher' ? 'Free period' : 'Unassigned';
  }

  protected detail(slot: TimetableTodaySlot | null): string {
    const entry = slot?.entry;
    if (!entry) {
      return '';
    }
    const who = this.mode() === 'teacher' ? entry.section.label : entry.teacher.shortName;
    return entry.room ? `${who} · ${entry.room.name}` : who;
  }

  protected subjectClass(slot: TimetableTodaySlot): string {
    return slot.entry ? `tt-subject tt-subject-${slot.entry.subject.colorIndex}` : '';
  }

  private slotFor(periodId: number | null): TimetableTodaySlot | null {
    if (periodId === null) {
      return null;
    }
    return this.data().slots.find((slot) => slot.period.id === periodId) ?? null;
  }
}
