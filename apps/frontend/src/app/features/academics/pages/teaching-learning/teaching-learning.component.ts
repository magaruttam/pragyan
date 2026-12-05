import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight } from '@lucide/angular';
import { LanguageService } from '../../../../core/services/language.service';
import { EyebrowComponent } from '../../../../shared/components/eyebrow/eyebrow.component';
import { ENVIRONMENT_GALLERY, TEACHING_PRINCIPLES } from '../../academics.data';

@Component({
  selector: 'app-teaching-learning',
  standalone: true,
  imports: [RouterLink, NgComponentOutlet, EyebrowComponent, LucideArrowRight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './teaching-learning.component.html',
})
export class TeachingLearningComponent {
  protected readonly lang = inject(LanguageService);

  private readonly principleTranslations: Record<string, { title: string; description: string }> = {
    'Interactive Learning': {
      title: 'अन्तरक्रियात्मक सिकाइ',
      description: 'विद्यार्थीहरूलाई सक्रिय रूपमा सहभागी हुन, प्रश्न सोध्न, छलफलमा भाग लिन र कक्षाकोठाका गतिविधिमा योगदान दिन प्रोत्साहन गर्ने।',
    },
    'Learning Through Exploration': {
      title: 'खोजमार्फत सिकाइ',
      description: 'अर्थपूर्ण सिकाइ अनुभवहरू मार्फत जिज्ञासा, अन्वेषण, खोज र बुझाइलाई प्रोत्साहन गर्ने।',
    },
    'Critical Thinking': {
      title: 'समालोचनात्मक सोच',
      description: 'विद्यार्थीहरूलाई प्रश्न गर्न, विश्लेषण गर्न, समस्याहरू बुझ्न र स्वतन्त्र रूपमा सोच्ने क्षमता विकास गर्न मद्दत गर्ने।',
    },
    'Collaborative Learning': {
      title: 'सहकार्यात्मक सिकाइ',
      description: 'सामूहिक कार्य, सञ्चार, सहकार्य र सहपाठी सिकाइलाई प्रवर्द्धन गर्ने।',
    },
    'Practical Learning': {
      title: 'व्यावहारिक सिकाइ',
      description: 'ज्ञानलाई व्यावहारिक गतिविधि, परियोजना, प्रदर्शन र वास्तविक जीवनका सिकाइ अनुभवहरूसँग जोड्ने।',
    },
    'Personal Development': {
      title: 'व्यक्तिगत विकास',
      description: 'आत्मविश्वास, जिम्मेवारी, सिर्जनशीलता, अनुशासन, सम्मान र सकारात्मक सिकाइ बानीलाई प्रोत्साहन गर्ने।',
    },
  };

  private readonly galleryTranslations: Record<string, { caption: string; alt: string }> = {
    'Classroom Learning & Collaboration': {
      caption: 'कक्षाकोठा सिकाइ र सहकार्य',
      alt: 'कक्षाकोठा परियोजनामा सँगै काम गरिरहेका विद्यार्थीहरू',
    },
    'Teacher–Student Interaction': {
      caption: 'शिक्षक–विद्यार्थी अन्तरक्रिया',
      alt: 'साना सिकारुहरूसँग नजिकबाट अन्तरक्रिया गर्दै शिक्षक',
    },
    'Reading & Guided Study': {
      caption: 'पठन र निर्देशित अध्ययन',
      alt: 'डेस्कमा सँगै पढ्दै र छलफल गर्दै विद्यार्थीहरू',
    },
    'Practical & Creative Activities': {
      caption: 'व्यावहारिक र सिर्जनात्मक गतिविधि',
      alt: 'व्यावहारिक सिर्जनात्मक कार्यमा संलग्न विद्यार्थी',
    },
    'Active School Life': {
      caption: 'सक्रिय विद्यालय जीवन',
      alt: 'सँगै बाहिरी गतिविधिमा रमाइरहेका विद्यार्थीहरू',
    },
  };

  protected readonly principles = computed(() =>
    TEACHING_PRINCIPLES.map((item) => {
      const tr = this.principleTranslations[item.title];
      return {
        ...item,
        title: this.lang.pick(item.title, tr?.title ?? item.title),
        description: this.lang.pick(item.description, tr?.description ?? item.description),
      };
    }),
  );

  protected readonly gallery = computed(() =>
    ENVIRONMENT_GALLERY.map((photo) => {
      const tr = this.galleryTranslations[photo.caption];
      return {
        ...photo,
        caption: this.lang.pick(photo.caption, tr?.caption ?? photo.caption),
        alt: this.lang.pick(photo.alt, tr?.alt ?? photo.alt),
      };
    }),
  );
}
