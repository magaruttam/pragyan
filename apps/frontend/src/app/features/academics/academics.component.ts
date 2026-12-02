import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideCheckCircle2,
  LucideGraduationCap,
} from '@lucide/angular';
import { LanguageService } from '../../core/services/language.service';
import { SchoolContentService } from '../../core/services/school-content.service';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';
import {
  ACADEMIC_LEVELS,
  ENVIRONMENT_GALLERY,
  LEARNING_AREAS,
  STUDENT_ACTIVITIES,
  TEACHING_PRINCIPLES,
} from './academics.data';

@Component({
  selector: 'app-academics',
  standalone: true,
  imports: [
    RouterLink,
    NgComponentOutlet,
    EyebrowComponent,
    LucideArrowRight,
    LucideCheckCircle2,
    LucideGraduationCap,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './academics.component.html',
})
export class AcademicsComponent {
  private readonly content = inject(SchoolContentService);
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

  private readonly levelTranslations: Record<
    string,
    { title: string; badge?: string; shortDescription: string; alt: string }
  > = {
    'early-childhood': {
      title: 'प्रारम्भिक बाल्यकाल शिक्षा',
      shortDescription:
        'उमेर-उपयुक्त अनुभवहरूमार्फत जिज्ञासा, सिर्जनशीलता, सञ्चार, सामाजिक अन्तरक्रिया र आधारभूत सिकाइ सीपहरूको निर्माण।',
      alt: 'शिक्षकसँग काठका सिकाइ सामग्रीहरू अन्वेषण गर्दै साना बालबालिकाहरू',
    },
    'primary-level': {
      title: 'प्राथमिक तह',
      shortDescription:
        'साक्षरता, गणनात्मक सीप, सञ्चार, सिर्जनशीलता, समस्या समाधान र आवश्यक शैक्षिक ज्ञानमा बलियो आधार निर्माण।',
      alt: 'कक्षाकोठाको सिकाइ गतिविधिमा सँगै काम गरिरहेका बालबालिकाहरू',
    },
    'lower-secondary': {
      title: 'निम्न माध्यमिक तह',
      shortDescription:
        'गहिरो बुझाइ, स्वतन्त्र सोच, खोज, सहकार्य र शैक्षिक तथा व्यक्तिगत सीप विकासलाई प्रोत्साहन।',
      alt: 'बाहिर सँगै अन्वेषण गर्दै र सिक्दै गरेका विद्यार्थीहरू',
    },
    'secondary-level': {
      title: 'माध्यमिक तह',
      badge: 'कक्षा ९–१०',
      shortDescription:
        'उच्च शैक्षिक चुनौती, एसईई (SEE) तयारी, समालोचनात्मक सोच, स्वतन्त्र सिकाइ र आगामी अवसरहरूका लागि विद्यार्थीहरूलाई तयार पार्ने।',
      alt: 'प्रज्ञान पाठशालाको कक्षाकोठामा डेस्कमा सँगै काम गरिरहेका विद्यार्थीहरू',
    },
  };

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

  protected readonly learningPrinciples = computed(() =>
    TEACHING_PRINCIPLES.map((item) => {
      const tr = this.principleTranslations[item.title];
      return {
        ...item,
        title: this.lang.pick(item.title, tr?.title ?? item.title),
        description: this.lang.pick(item.description, tr?.description ?? item.description),
      };
    }),
  );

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

  protected readonly heroPhoto = computed(() =>
    this.pickAcademicPhoto(
      ['academic', 'academics', 'learning', 'classroom', 'school'],
      0,
      '/assets/images/classroom.webp',
      this.lang.pick(
        'Students learning together in a Pragyan Paathshala classroom',
        'प्रज्ञान पाठशालाको कक्षाकोठामा सँगै सिकिरहेका विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly approachPhoto = computed(() =>
    this.pickAcademicPhoto(
      ['academic', 'academics', 'learning', 'early', 'teaching'],
      1,
      '/assets/images/early-learning.webp',
      this.lang.pick(
        'Students exploring hands-on materials with a teacher',
        'शिक्षकसँग व्यावहारिक सामग्रीहरू अन्वेषण गर्दै विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly secondaryPhoto = computed(() =>
    this.pickAcademicPhoto(
      ['academic', 'academics', 'secondary', 'science', 'classroom'],
      2,
      '/assets/images/classroom.webp',
      this.lang.pick(
        'Students focused on learning in a Pragyan Paathshala classroom',
        'प्रज्ञान पाठशालाको कक्षाकोठामा सिकाइमा केन्द्रित विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly academicLevels = computed(() =>
    ACADEMIC_LEVELS.map((level, idx) => {
      const tr = this.levelTranslations[level.id];
      const localizedAlt = this.lang.pick(level.alt, tr?.alt ?? level.alt);
      const picked = this.pickAcademicPhoto(
        ['academic', 'academics', 'learning', 'classroom', level.id],
        idx,
        level.image,
        localizedAlt,
      );
      return {
        ...level,
        title: this.lang.pick(level.title, tr?.title ?? level.title),
        badge: level.badge ? this.lang.pick(level.badge, tr?.badge ?? level.badge) : undefined,
        shortDescription: this.lang.pick(
          level.shortDescription,
          tr?.shortDescription ?? level.shortDescription,
        ),
        image: picked.src,
        alt: picked.alt,
      };
    }),
  );

  protected readonly beyondClassroom = computed(() =>
    STUDENT_ACTIVITIES.map((act, idx) => {
      const tr = this.activityTranslations[act.title];
      const localizedTitle = this.lang.pick(act.title, tr?.title ?? act.title);
      const localizedDesc = this.lang.pick(act.description, tr?.description ?? act.description);
      const localizedAlt = this.lang.pick(act.alt || act.title, tr?.alt ?? act.alt ?? localizedTitle);
      if (!act.image) {
        return { ...act, title: localizedTitle, description: localizedDesc };
      }
      const picked = this.pickAcademicPhoto(
        ['academic', 'academics', 'activities', 'sports', 'art', 'events'],
        idx,
        act.image,
        localizedAlt,
      );
      return {
        ...act,
        title: localizedTitle,
        description: localizedDesc,
        image: picked.src,
        alt: picked.alt,
      };
    }),
  );

  protected readonly environmentShowcase = computed(() => {
    const categories = this.content.homeGalleryCategories();
    const academicCat = categories.find((c) => {
      const hay = `${c.slug} ${c.name}`.toLowerCase();
      return (hay.includes('academic') || hay.includes('learning') || hay.includes('classroom')) && c.photos.length > 0;
    });

    return ENVIRONMENT_GALLERY.map((photo, idx) => {
      const tr = this.galleryTranslations[photo.caption];
      const localizedCaption = this.lang.pick(photo.caption, tr?.caption ?? photo.caption);
      const localizedAlt = this.lang.pick(photo.alt, tr?.alt ?? photo.alt);
      if (academicCat) {
        const p = academicCat.photos[idx % academicCat.photos.length];
        return { ...photo, src: p.url, alt: p.alt || localizedAlt, caption: localizedCaption };
      }

      const allDynamic = this.content.homeGalleryPhotos();
      if (allDynamic.length > 0) {
        const p = allDynamic[idx % allDynamic.length];
        return { ...photo, src: p.url, alt: p.alt || localizedAlt, caption: localizedCaption };
      }

      return { ...photo, alt: localizedAlt, caption: localizedCaption };
    });
  });

  protected readonly secondaryHighlights = computed<string[]>(() => [
    this.lang.pick('Grades 9 and 10 continuous academic pathway', 'कक्षा ९ र १० को निरन्तर शैक्षिक मार्ग'),
    this.lang.pick(
      'Strengthening subject understanding and study discipline',
      'विषयगत बुझाइ र अध्ययन अनुशासनको सुदृढीकरण',
    ),
    this.lang.pick(
      'Critical thinking and independent problem-solving',
      'समालोचनात्मक सोच र स्वतन्त्र समस्या समाधान',
    ),
    this.lang.pick(
      'Focused preparation for the Secondary Education Examination (SEE)',
      'माध्यमिक शिक्षा परीक्षा (SEE) का लागि केन्द्रित तयारी',
    ),
  ]);

  constructor() {
    this.content.loadHomepage();
  }

  private pickAcademicPhoto(
    keywords: string[],
    index: number,
    fallbackSrc: string,
    fallbackAlt: string,
  ): { src: string; alt: string } {
    const categories = this.content.homeGalleryCategories();
    const matched = categories.find((cat) => {
      const hay = `${cat.slug} ${cat.name}`.toLowerCase();
      return keywords.some((kw) => hay.includes(kw)) && cat.photos.length > 0;
    });

    if (matched) {
      const photo = matched.photos[index % matched.photos.length];
      return { src: photo.url, alt: photo.alt || fallbackAlt };
    }

    const allDynamic = this.content.homeGalleryPhotos();
    if (allDynamic.length > 0) {
      const photo = allDynamic[index % allDynamic.length];
      return { src: photo.url, alt: photo.alt || fallbackAlt };
    }

    return { src: fallbackSrc, alt: fallbackAlt };
  }
}
