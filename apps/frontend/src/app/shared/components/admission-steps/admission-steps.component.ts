import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../../../core/services/language.service';

@Component({
  selector: 'app-admission-steps',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admission-steps.component.html',
})
export class AdmissionStepsComponent {
  protected readonly lang = inject(LanguageService);
}
