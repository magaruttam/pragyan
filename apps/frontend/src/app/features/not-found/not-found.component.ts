import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';
import { ActionLinkComponent } from '../../shared/components/action-link/action-link.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [PageIntroComponent, ActionLinkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './not-found.component.html',
})
export class NotFoundComponent {
  protected readonly lang = inject(LanguageService);
}
