import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-filters',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './filters.component.html',
})
export class FiltersComponent {
  protected readonly lang = inject(LanguageService);
  readonly categories = input.required<string[]>();
  readonly active = input.required<string>();
  readonly label = input.required<string>();
  readonly categoryChange = output<string>();

  protected readonly allCategories = computed(() => ['All', ...this.categories()]);
}
