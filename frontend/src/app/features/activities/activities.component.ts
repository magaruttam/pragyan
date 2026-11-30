import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideAward,
  LucideCheckCircle2,
  LucideCompass,
  LucideHeartHandshake,
  LucidePalette,
  LucideShieldCheck,
  LucideSparkles,
  LucideUsers,
  LucideX,
} from '@lucide/angular';
import { SchoolContentService } from '../../core/services/school-content.service';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';

interface StudentLifePhoto {
  src: string;
  alt: string;
  caption: string;
  spanClass: string;
}

@Component({
  selector: 'app-activities',
  standalone: true,
  imports: [
    RouterLink,
    NgComponentOutlet,
    EyebrowComponent,
    LucideArrowRight,
    LucideAward,
    LucideCheckCircle2,
    LucideCompass,
    LucideHeartHandshake,
    LucidePalette,
    LucideShieldCheck,
    LucideSparkles,
    LucideUsers,
    LucideX,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeLightbox()',
  },
  templateUrl: './activities.component.html',
})
export class ActivitiesComponent {
  private readonly content = inject(SchoolContentService);
  protected readonly activePhoto = signal<StudentLifePhoto | null>(null);

  protected readonly activities = computed(() =>
    this.content.activities().map((item, idx) => {
      if (!item.image) return item;
      const picked = this.pickStudentLifePhoto(
        ['student-life', 'student life', 'activities', 'sports', 'art', 'events'],
        idx,
        item.image,
        this.altFor(item.image) || item.title,
      );
      return { ...item, image: picked.src };
    }),
  );

  protected readonly heroPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['student-life', 'student life', 'life', 'activities', 'sports'],
      0,
      '/assets/images/sports.webp',
      'Students enjoying active games and school life at Pragyan Paathshala',
    ),
  );

  protected readonly overviewPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['student-life', 'student life', 'life', 'classroom'],
      1,
      '/assets/images/learning-together.webp',
      'Students working together happily in a classroom',
    ),
  );

  protected readonly sportsMainPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['sports', 'games', 'student-life', 'student life'],
      0,
      '/assets/images/sports.webp',
      'Students running together with a ball outdoors',
    ),
  );

  protected readonly sportsSecondaryPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['sports', 'outdoor', 'student-life', 'student life'],
      1,
      '/assets/images/outdoor.webp',
      'Students enjoying outdoor physical activity',
    ),
  );

  protected readonly artsMainPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['art', 'arts', 'creativity', 'student-life', 'student life'],
      0,
      '/assets/images/art.webp',
      'Child painting with bright colors',
    ),
  );

  protected readonly artsSecondaryPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['art', 'arts', 'early', 'student-life', 'student life'],
      1,
      '/assets/images/early-learning.webp',
      'Children creating and exploring together',
    ),
  );

  protected readonly outdoorPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['outdoor', 'activities', 'student-life', 'student life'],
      2,
      '/assets/images/outdoor.webp',
      'Students observing plants and learning outdoors',
    ),
  );

  protected readonly eventsMainPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['events', 'celebration', 'student-life', 'student life'],
      0,
      '/assets/images/classroom.webp',
      'Students participating together in school programs',
    ),
  );

  protected readonly eventsArtPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['events', 'celebration', 'art', 'student-life', 'student life'],
      1,
      '/assets/images/art.webp',
      'Creative cultural expression',
    ),
  );

  protected readonly eventsMemoryPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['events', 'celebration', 'student-life', 'student life'],
      2,
      '/assets/images/learning-together.webp',
      'Students sharing happy school memories',
    ),
  );

  protected readonly guidancePhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['student-life', 'student life', 'early', 'learning'],
      3,
      '/assets/images/early-learning.webp',
      'Warm interaction between teacher and students',
    ),
  );

  protected readonly galleryPhotos = computed<StudentLifePhoto[]>(() => [
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'sports', 'events'],
        0,
        '/assets/images/sports.webp',
        'Children playing and running together outdoors',
      ),
      caption: 'Sports & Active Play',
      spanClass: 'md:col-span-2 md:row-span-2 min-h-[260px] md:min-h-[410px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'art', 'events'],
        1,
        '/assets/images/art.webp',
        'Student painting with bright colors',
      ),
      caption: 'Creative Arts & Expression',
      spanClass: 'min-h-[195px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'activities', 'events'],
        2,
        '/assets/images/learning-together.webp',
        'Students collaborating on a hands-on project',
      ),
      caption: 'Working Together',
      spanClass: 'min-h-[195px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'early', 'events'],
        3,
        '/assets/images/early-learning.webp',
        'Teacher guiding young learners with wooden blocks',
      ),
      caption: 'Caring Guidance',
      spanClass: 'min-h-[195px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'outdoor', 'events'],
        4,
        '/assets/images/outdoor.webp',
        'Students exploring nature outdoors',
      ),
      caption: 'Outdoor Discovery',
      spanClass: 'min-h-[195px]',
    },
  ]);

  constructor() {
    this.content.loadHomepage();
  }

  protected altFor(src: string): string {
    return this.content.photos().find((p) => p.src === src)?.alt ?? '';
  }

  protected openLightbox(photo: StudentLifePhoto): void {
    this.activePhoto.set(photo);
  }

  protected closeLightbox(): void {
    this.activePhoto.set(null);
  }

  private pickStudentLifePhoto(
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
