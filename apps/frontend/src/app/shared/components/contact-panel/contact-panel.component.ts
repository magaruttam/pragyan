import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  LucideArrowUpRight,
  LucideBuilding2,
  LucideClock,
  LucideMail,
  LucideMapPin,
  LucidePhone,
} from '@lucide/angular';
import { LanguageService } from '../../../core/services/language.service';
import { SchoolContentService } from '../../../core/services/school-content.service';
import { EyebrowComponent } from '../eyebrow/eyebrow.component';
import { InquiryFormComponent } from '../inquiry-form/inquiry-form.component';

@Component({
  selector: 'app-contact-panel',
  standalone: true,
  imports: [
    EyebrowComponent,
    InquiryFormComponent,
    LucideMapPin,
    LucideArrowUpRight,
    LucidePhone,
    LucideMail,
    LucideClock,
    LucideBuilding2,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contact-panel.component.html',
})
export class ContactPanelComponent {
  protected readonly lang = inject(LanguageService);
  private readonly content = inject(SchoolContentService);
  protected readonly school = this.content.school;
  protected readonly mapsUrl = this.content.mapsUrl;
}
