import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';
import { ContactPanelComponent } from '../../shared/components/contact-panel/contact-panel.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [PageIntroComponent, ContactPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact.component.html',
})
export class ContactComponent {
  protected readonly lang = inject(LanguageService);
}
