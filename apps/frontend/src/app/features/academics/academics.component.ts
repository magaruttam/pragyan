import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideCheckCircle2,
  LucideGraduationCap,
} from '@lucide/angular';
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

  protected readonly learningPrinciples = TEACHING_PRINCIPLES;
  protected readonly learningAreas = LEARNING_AREAS;

  protected readonly heroPhoto = computed(() =>
    this.pickAcademicPhoto(
      ['academic', 'academics', 'learning', 'classroom', 'school'],
      0,
      '/assets/images/classroom.webp',
      'Students learning together in a Pragyan Paathshala classroom',
    ),
  );

  protected readonly approachPhoto = computed(() =>
    this.pickAcademicPhoto(
      ['academic', 'academics', 'learning', 'early', 'teaching'],
      1,
      '/assets/images/early-learning.webp',
      'Students exploring hands-on materials with a teacher',
    ),
  );

  protected readonly secondaryPhoto = computed(() =>
    this.pickAcademicPhoto(
      ['academic', 'academics', 'secondary', 'science', 'classroom'],
      2,
      '/assets/images/classroom.webp',
      'Students focused on learning in a Pragyan Paathshala classroom',
    ),
  );

  protected readonly academicLevels = computed(() =>
    ACADEMIC_LEVELS.map((level, idx) => {
      const picked = this.pickAcademicPhoto(
        ['academic', 'academics', 'learning', 'classroom', level.id],
        idx,
        level.image,
        level.alt,
      );
      return { ...level, image: picked.src, alt: picked.alt };
    }),
  );

  protected readonly beyondClassroom = computed(() =>
    STUDENT_ACTIVITIES.map((act, idx) => {
      if (!act.image) return act;
      const picked = this.pickAcademicPhoto(
        ['academic', 'academics', 'activities', 'sports', 'art', 'events'],
        idx,
        act.image,
        act.alt || act.title,
      );
      return { ...act, image: picked.src, alt: picked.alt };
    }),
  );

  protected readonly environmentShowcase = computed(() => {
    const categories = this.content.homeGalleryCategories();
    const academicCat = categories.find((c) => {
      const hay = `${c.slug} ${c.name}`.toLowerCase();
      return (hay.includes('academic') || hay.includes('learning') || hay.includes('classroom')) && c.photos.length > 0;
    });

    return ENVIRONMENT_GALLERY.map((photo, idx) => {
      if (academicCat) {
        const p = academicCat.photos[idx % academicCat.photos.length];
        return { ...photo, src: p.url, alt: p.alt || photo.alt };
      }

      const allDynamic = this.content.homeGalleryPhotos();
      if (allDynamic.length > 0) {
        const p = allDynamic[idx % allDynamic.length];
        return { ...photo, src: p.url, alt: p.alt || photo.alt };
      }

      return photo;
    });
  });

  protected readonly secondaryHighlights: string[] = [
    'Grades 9 and 10 continuous academic pathway',
    'Strengthening subject understanding and study discipline',
    'Critical thinking and independent problem-solving',
    'Focused preparation for the Secondary Education Examination (SEE)',
  ];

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
