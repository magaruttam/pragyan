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
import { LanguageService } from '../../core/services/language.service';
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
  protected readonly lang = inject(LanguageService);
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
      this.lang.pick(
        'Students enjoying active games and school life at Pragyan Paathshala',
        'प्रज्ञान पाठशालामा सक्रिय खेल र विद्यालय जीवनको आनन्द लिँदै विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly overviewPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['student-life', 'student life', 'life', 'classroom'],
      1,
      '/assets/images/learning-together.webp',
      this.lang.pick(
        'Students working together happily in a classroom',
        'कक्षाकोठामा खुशीसाथ सँगै काम गरिरहेका विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly sportsMainPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['sports', 'games', 'student-life', 'student life'],
      0,
      '/assets/images/sports.webp',
      this.lang.pick(
        'Students running together with a ball outdoors',
        'बाहिर बल लिएर सँगै दौडिरहेका विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly sportsSecondaryPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['sports', 'outdoor', 'student-life', 'student life'],
      1,
      '/assets/images/outdoor.webp',
      this.lang.pick(
        'Students enjoying outdoor physical activity',
        'बाहिरी शारीरिक गतिविधिमा रमाइरहेका विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly artsMainPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['art', 'arts', 'creativity', 'student-life', 'student life'],
      0,
      '/assets/images/art.webp',
      this.lang.pick('Child painting with bright colors', 'चम्किला रङहरूले चित्र बनाउँदै बालबालिका'),
    ),
  );

  protected readonly artsSecondaryPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['art', 'arts', 'early', 'student-life', 'student life'],
      1,
      '/assets/images/early-learning.webp',
      this.lang.pick(
        'Children creating and exploring together',
        'सँगै सिर्जना र अन्वेषण गरिरहेका बालबालिकाहरू',
      ),
    ),
  );

  protected readonly outdoorPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['outdoor', 'activities', 'student-life', 'student life'],
      2,
      '/assets/images/outdoor.webp',
      this.lang.pick(
        'Students observing plants and learning outdoors',
        'बाहिर बोटबिरुवा अवलोकन गर्दै र सिक्दै गरेका विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly eventsMainPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['events', 'celebration', 'student-life', 'student life'],
      0,
      '/assets/images/classroom.webp',
      this.lang.pick(
        'Students participating together in school programs',
        'विद्यालय कार्यक्रममा सँगै सहभागी विद्यार्थीहरू',
      ),
    ),
  );

  protected readonly eventsArtPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['events', 'celebration', 'art', 'student-life', 'student life'],
      1,
      '/assets/images/art.webp',
      this.lang.pick('Creative cultural expression', 'सिर्जनात्मक सांस्कृतिक अभिव्यक्ति'),
    ),
  );

  protected readonly eventsMemoryPhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['events', 'celebration', 'student-life', 'student life'],
      2,
      '/assets/images/learning-together.webp',
      this.lang.pick('Students sharing happy school memories', 'खुसीका विद्यालय सम्झनाहरू साट्दै विद्यार्थीहरू'),
    ),
  );

  protected readonly guidancePhoto = computed(() =>
    this.pickStudentLifePhoto(
      ['student-life', 'student life', 'early', 'learning'],
      3,
      '/assets/images/early-learning.webp',
      this.lang.pick(
        'Warm interaction between teacher and students',
        'शिक्षक र विद्यार्थीहरूबीचको न्यानो अन्तरक्रिया',
      ),
    ),
  );

  protected readonly galleryPhotos = computed<StudentLifePhoto[]>(() => [
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'sports', 'events'],
        0,
        '/assets/images/sports.webp',
        this.lang.pick(
          'Children playing and running together outdoors',
          'बाहिर सँगै खेल्दै र दौडँदै गरेका बालबालिकाहरू',
        ),
      ),
      caption: this.lang.pick('Sports & Active Play', 'खेलकुद र सक्रिय खेल'),
      spanClass: 'md:col-span-2 md:row-span-2 min-h-[260px] md:min-h-[410px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'art', 'events'],
        1,
        '/assets/images/art.webp',
        this.lang.pick('Student painting with bright colors', 'चम्किला रङहरूले चित्र बनाउँदै विद्यार्थी'),
      ),
      caption: this.lang.pick('Creative Arts & Expression', 'सिर्जनात्मक कला र अभिव्यक्ति'),
      spanClass: 'min-h-[195px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'activities', 'events'],
        2,
        '/assets/images/learning-together.webp',
        this.lang.pick(
          'Students collaborating on a hands-on project',
          'व्यावहारिक परियोजनामा सहकार्य गरिरहेका विद्यार्थीहरू',
        ),
      ),
      caption: this.lang.pick('Working Together', 'सँगै काम गर्ने बानी'),
      spanClass: 'min-h-[195px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'early', 'events'],
        3,
        '/assets/images/early-learning.webp',
        this.lang.pick(
          'Teacher guiding young learners with wooden blocks',
          'काठका ब्लकहरू प्रयोग गरी साना सिकारुहरूलाई मार्गदर्शन गर्दै शिक्षक',
        ),
      ),
      caption: this.lang.pick('Caring Guidance', 'हेरचाहपूर्ण मार्गदर्शन'),
      spanClass: 'min-h-[195px]',
    },
    {
      ...this.pickStudentLifePhoto(
        ['student-life', 'student life', 'outdoor', 'events'],
        4,
        '/assets/images/outdoor.webp',
        this.lang.pick('Students exploring nature outdoors', 'बाहिर प्रकृति अन्वेषण गरिरहेका विद्यार्थीहरू'),
      ),
      caption: this.lang.pick('Outdoor Discovery', 'बाहिरी खोज'),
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
