import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight, LucideCheckCircle2 } from '@lucide/angular';
import { LanguageService } from '../../../../core/services/language.service';
import { EyebrowComponent } from '../../../../shared/components/eyebrow/eyebrow.component';
import { LEARNING_AREAS } from '../../academics.data';

@Component({
  selector: 'app-curriculum',
  standalone: true,
  imports: [RouterLink, NgComponentOutlet, EyebrowComponent, LucideArrowRight, LucideCheckCircle2],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './curriculum.component.html',
})
export class CurriculumComponent {
  protected readonly lang = inject(LanguageService);

  private readonly areaTranslations: Record<string, { title: string; description: string }> = {
    'Language and Communication': {
      title: 'भाषा र सञ्चार',
      description: 'पढ्ने, लेख्ने, सुन्ने र आत्मविश्वासका साथ अभिव्यक्त गर्ने सीपको विकास।',
    },
    'Mathematics and Logical Thinking': {
      title: 'गणित र तार्किक सोच',
      description: 'गणनात्मक सीप, तर्कशक्ति र दैनिक समस्या समाधान क्षमताको विकास।',
    },
    'Science and Exploration': {
      title: 'विज्ञान र खोज',
      description: 'प्राकृतिक संसारप्रति अवलोकन, जिज्ञासा र खोज गर्ने बानीलाई प्रोत्साहन।',
    },
    'Social Studies and General Knowledge': {
      title: 'सामाजिक अध्ययन र सामान्य ज्ञान',
      description: 'समुदाय, संस्कृति, नागरिकता र व्यापक संसारको बुझाइ।',
    },
    'Information and Technology': {
      title: 'सूचना तथा प्रविधि',
      description: 'डिजिटल साक्षरता र जिम्मेवार प्रविधि सीपको परिचय।',
    },
    'Creative Arts and Expression': {
      title: 'सिर्जनात्मक कला र अभिव्यक्ति',
      description: 'कला, हस्तकला, संगीत र सिर्जनात्मक अभिव्यक्तिमार्फत कल्पनाशक्तिको विकास।',
    },
    'Physical Education and Health': {
      title: 'शारीरिक शिक्षा र स्वास्थ्य',
      description: 'सक्रिय बानी, सामूहिक कार्य, समन्वय र समग्र स्वास्थ्यमा सहयोग।',
    },
  };

  protected readonly learningAreas = computed(() =>
    LEARNING_AREAS.map((area) => {
      const tr = this.areaTranslations[area.title];
      return {
        ...area,
        title: this.lang.pick(area.title, tr?.title ?? area.title),
        description: this.lang.pick(area.description, tr?.description ?? area.description),
      };
    }),
  );

  protected readonly understandingPoints = computed(() => [
    this.lang.pick('Conceptual understanding', 'अवधारणात्मक बुझाइ'),
    this.lang.pick('Problem-solving', 'समस्या समाधान'),
    this.lang.pick('Practical learning', 'व्यावहारिक सिकाइ'),
    this.lang.pick('Critical thinking', 'समालोचनात्मक सोच'),
    this.lang.pick('Knowledge application', 'ज्ञानको प्रयोग'),
  ]);
}
