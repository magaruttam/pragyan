import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../core/services/language.service';
import { SchoolContentService } from '../../../core/services/school-content.service';

@Component({
  selector: 'app-brand',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './brand.component.html',
})
export class BrandComponent {
  private readonly content = inject(SchoolContentService);
  protected readonly lang = inject(LanguageService);
  protected readonly school = this.content.school;
}
