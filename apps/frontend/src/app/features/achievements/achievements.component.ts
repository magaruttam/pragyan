import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LanguageService } from '../../core/services/language.service';
import { AchievementShowcaseComponent } from '../../shared/components/achievement-showcase/achievement-showcase.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';

@Component({
  selector: 'app-achievements',
  standalone: true,
  imports: [PageIntroComponent, AchievementShowcaseComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-intro
      [label]="lang.pick('Achievements', 'उपलब्धिहरू')"
      [title]="lang.pick('Student Achievements', 'विद्यार्थी उपलब्धिहरू')"
      [description]="
        lang.pick(
          'Milestones across academics, sports, arts, and co-curricular life.',
          'शिक्षा, खेलकुद, कला र सह-क्रियाकलापमा विद्यार्थीका उपलब्धिहरू।'
        )
      "
    />
    <app-achievement-showcase [showViewAll]="false" [compactIntro]="false" />
  `,
})
export class AchievementsComponent {
  protected readonly lang = inject(LanguageService);
}
