import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { SchoolUpdate } from '../../../core/models/school.models';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-update-meta',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './update-meta.component.html',
})
export class UpdateMetaComponent {
  private readonly lang = inject(LanguageService);
  readonly item = input.required<SchoolUpdate>();

  protected readonly metaLabel = computed(() => {
    const current = this.item();
    if (current.date) {
      return [current.date.gregorian, current.date.bikramSambat].filter(Boolean).join(' / ');
    }
    return current.sample ? '' : this.lang.pick('Official notice', 'आधिकारिक सूचना');
  });
}
