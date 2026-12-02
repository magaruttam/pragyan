import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight, LucideX } from '@lucide/angular';
import { LanguageService } from '../../../../core/services/language.service';
import { EyebrowComponent } from '../../../../shared/components/eyebrow/eyebrow.component';
import {
  AcademicGalleryPhoto,
  ENVIRONMENT_GALLERY,
  STUDENT_ACTIVITIES,
} from '../../academics.data';

@Component({
  selector: 'app-student-activities',
  standalone: true,
  imports: [RouterLink, NgComponentOutlet, EyebrowComponent, LucideArrowRight, LucideX],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeLightbox()',
  },
  templateUrl: './student-activities.component.html',
})
export class StudentActivitiesComponent {
  protected readonly lang = inject(LanguageService);

  private readonly activityTranslations: Record<
    string,
    { title: string; description: string; alt?: string }
  > = {
    'Project-Based Learning': {
      title: 'परियोजना-आधारित सिकाइ',
      description: 'विद्यार्थीहरूलाई विचार अन्वेषण गर्न, परियोजनामा काम गर्न, सिर्जनशीलता विकास गर्न र ज्ञान प्रयोग गर्न प्रोत्साहन गर्ने।',
      alt: 'हस्तनिर्मित सिकाइ परियोजनामा सहकार्य गरिरहेका विद्यार्थीहरू',
    },
    'Student Presentations': {
      title: 'विद्यार्थी प्रस्तुतीकरण',
      description: 'विद्यार्थीहरूलाई सञ्चार सीप, आत्मविश्वास, अभिव्यक्ति र प्रस्तुतीकरण क्षमता विकास गर्न मद्दत गर्ने।',
    },
    'Creative Learning': {
      title: 'सिर्जनात्मक सिकाइ',
      description: 'कल्पनाशक्ति, सिर्जनशीलता, खोज र अभिव्यक्तिलाई प्रोत्साहन गर्ने।',
      alt: 'सिर्जनात्मक सत्रमा चम्किला रङहरूले चित्र बनाउँदै बालबालिका',
    },
    'Academic Competitions': {
      title: 'शैक्षिक प्रतियोगिताहरू',
      description: 'विद्यार्थीहरूलाई आफूलाई चुनौती दिन, ज्ञान प्रदर्शन गर्न र आत्मविश्वास विकास गर्न अवसर प्रदान गर्ने।',
    },
    'Collaborative Activities': {
      title: 'सहकार्यात्मक गतिविधिहरू',
      description: 'सामूहिक कार्य, सहकार्य, सञ्चार र साझा सिकाइ अनुभवहरूलाई प्रोत्साहन गर्ने।',
      alt: 'बाहिरी समूह गतिविधिमा सहभागी बालबालिकाहरू',
    },
    'Educational Experiences': {
      title: 'शैक्षिक अनुभवहरू',
      description: 'विद्यार्थीहरूलाई संसारका विभिन्न पक्षहरू अन्वेषण गर्न, पत्ता लगाउन र बुझ्न मद्दत गर्ने सिकाइ अनुभवहरू।',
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

  protected readonly activities = computed(() =>
    STUDENT_ACTIVITIES.map((act) => {
      const tr = this.activityTranslations[act.title];
      return {
        ...act,
        title: this.lang.pick(act.title, tr?.title ?? act.title),
        description: this.lang.pick(act.description, tr?.description ?? act.description),
        alt: act.alt ? this.lang.pick(act.alt, tr?.alt ?? act.alt) : undefined,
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

  protected readonly activePhoto = signal<AcademicGalleryPhoto | null>(null);

  protected openLightbox(photo: AcademicGalleryPhoto): void {
    this.activePhoto.set(photo);
  }

  protected closeLightbox(): void {
    this.activePhoto.set(null);
  }
}
