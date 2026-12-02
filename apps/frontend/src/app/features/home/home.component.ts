import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  PLATFORM_ID,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideCalendarDays,
  LucideChevronDown,
  LucideChevronLeft,
  LucideChevronRight,
} from '@lucide/angular';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animate } from 'motion';
import { LanguageService } from '../../core/services/language.service';
import { SchoolContentService } from '../../core/services/school-content.service';
import { AchievementShowcaseComponent } from '../../shared/components/achievement-showcase/achievement-showcase.component';
import { ActionLinkComponent } from '../../shared/components/action-link/action-link.component';
import { ContactPanelComponent } from '../../shared/components/contact-panel/contact-panel.component';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';
import { FilmGalleryReelComponent } from '../../shared/components/film-gallery-reel/film-gallery-reel.component';
import { NoticeListComponent } from '../../shared/components/notice-list/notice-list.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    AchievementShowcaseComponent,
    ActionLinkComponent,
    EyebrowComponent,
    FilmGalleryReelComponent,
    NoticeListComponent,
    ContactPanelComponent,
    LucideArrowLeft,
    LucideArrowRight,
    LucideChevronDown,
    LucideChevronLeft,
    LucideChevronRight,
    LucideCalendarDays,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
})
export class HomeComponent {
  protected readonly content = inject(SchoolContentService);
  protected readonly lang = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);
  private gsapCtx: gsap.Context | null = null;

  protected readonly school = this.content.school;
  private readonly testimonialCards = viewChildren<ElementRef<HTMLElement>>('testimonialCard');
  private testimonialInitialized = false;
  private testimonialPointerStartX: number | null = null;
  private testimonialTimer: number | null = null;
  protected readonly activeTestimonial = signal(0);
  protected readonly parentTestimonials = computed(() => [
    {
      id: 'parent-1',
      headline: this.lang.pick(
        'Choosing Pragyan Paathshala has been one of the best decisions for our child’s future.',
        'प्रज्ञा पाठशाला छनोट गर्नु हाम्रो नानीबाबुको भविष्यका लागि सबैभन्दा राम्रो निर्णयहरूमध्ये एक भएको छ।',
      ),
      quote: this.lang.pick(
        'We are delighted with the nurturing environment and quality education at Pragyan Paathshala. The dedicated teachers encourage our child to explore new ideas, develop confidence, enhance creativity, and grow with strong values. We truly appreciate the school’s commitment to shaping bright and confident individuals.',
        'प्रज्ञा पाठशालाको हेरचाहपूर्ण वातावरण र गुणस्तरीय शिक्षाबाट हामी अत्यन्तै खुसी छौं। समर्पित शिक्षकहरूले हाम्रो नानीबाबुलाई नयाँ विचार खोज्न, आत्मविश्वास विकास गर्न, सिर्जनशीलता बढाउन र असल मूल्यमान्यतासहित हुर्कन प्रोत्साहन गर्नुहुन्छ।',
      ),
      parentName: this.lang.pick('Dhurba Prasad Dahal', 'ध्रुव प्रसाद दाहाल'),
      parentRelation: this.lang.pick('Parent of Grade 4 & Grade 7 Students', 'कक्षा ४ र कक्षा ७ का विद्यार्थीका अभिभावक'),
      photo: '/assets/images/teacher-1.jpg',
      stars: [1, 2, 3, 4, 5],
    },
    {
      id: 'parent-2',
      headline: this.lang.pick(
        'A strong foundation in both academics and character.',
        'पढाइ र चरित्र निर्माण दुवैमा बलियो आधार।',
      ),
      quote: this.lang.pick(
        'What stands out most is how closely the teachers know every student. Beyond classroom lessons, our daughter has gained remarkable confidence through group projects, cultural programs, and daily reading habits.',
        'शिक्षकहरूले प्रत्येक विद्यार्थीलाई कति नजिकबाट चिन्नुहुन्छ भन्ने कुरा सबैभन्दा विशेष लाग्छ। कक्षाकोठाको पढाइबाहेक सामूहिक परियोजना, सांस्कृतिक कार्यक्रम र दैनिक पठन बानीबाट हाम्री छोरीमा उल्लेखनीय आत्मविश्वास बढेको छ।',
      ),
      parentName: this.lang.pick('Sita Kumari Sharma', 'सीता कुमारी शर्मा'),
      parentRelation: this.lang.pick('Parent of Grade 6 Student', 'कक्षा ६ का विद्यार्थीका अभिभावक'),
      photo: '/assets/images/teacher-2.jpg',
      stars: [1, 2, 3, 4, 5],
    },
    {
      id: 'parent-3',
      headline: this.lang.pick(
        'Warm, disciplined, and genuinely caring school community.',
        'आत्मीय, अनुशासित र साँच्चै हेरचाह गर्ने विद्यालय समुदाय।',
      ),
      quote: this.lang.pick(
        'From the early childhood years onward, the school has kept us closely involved in our son’s progress. Seeing him excited to go to school every morning gives us complete peace of mind.',
        'पूर्व-प्राथमिक तहदेखि नै विद्यालयले हाम्रो छोराको प्रगतिमा हामीलाई नजिकबाट सहभागी गराउँदै आएको छ। हरेक बिहान ऊ उत्साहित भएर विद्यालय गएको देख्दा हामीलाई पूर्ण सन्तोष मिल्छ।',
      ),
      parentName: this.lang.pick('Ramesh Bahadur Thapa', 'रमेश बहादुर थापा'),
      parentRelation: this.lang.pick('Parent of Grade 2 Student', 'कक्षा २ का विद्यार्थीका अभिभावक'),
      photo: '/assets/images/teacher-3.jpg',
      stars: [1, 2, 3, 4, 5],
    },
  ]);

  protected setTestimonial(index: number, resetAutoplay = true): void {
    const total = this.parentTestimonials().length;
    if (total === 0) return;
    this.activeTestimonial.set((index + total) % total);
    if (resetAutoplay) {
      this.startTestimonialAutoplay();
    }
  }

  private startTestimonialAutoplay(): void {
    this.stopTestimonialAutoplay();
    if (
      !isPlatformBrowser(this.platformId) ||
      this.parentTestimonials().length <= 1 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    this.testimonialTimer = window.setInterval(() => {
      this.setTestimonial(this.activeTestimonial() + 1, false);
    }, 6000);
  }

  private stopTestimonialAutoplay(): void {
    if (this.testimonialTimer !== null) {
      window.clearInterval(this.testimonialTimer);
      this.testimonialTimer = null;
    }
  }

  protected prevTestimonial(): void {
    this.setTestimonial(this.activeTestimonial() - 1);
  }

  protected nextTestimonial(): void {
    this.setTestimonial(this.activeTestimonial() + 1);
  }

  protected onTestimonialWheel(event: WheelEvent): void {
    const isHorizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    const delta = isHorizontal ? event.deltaX : event.shiftKey ? event.deltaY : 0;
    if (Math.abs(delta) < 6) return;

    event.preventDefault();
    const now = Date.now();
    if (now < this.testimonialWheelLockUntil) return;
    this.testimonialWheelLockUntil = now + 320;

    if (delta > 0) {
      this.nextTestimonial();
    } else {
      this.prevTestimonial();
    }
  }

  protected onTestimonialPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button')) return;
    this.testimonialPointerStartX = event.clientX;
  }

  protected onTestimonialPointerUp(event: PointerEvent): void {
    if (this.testimonialPointerStartX === null) return;
    const dx = event.clientX - this.testimonialPointerStartX;
    this.testimonialPointerStartX = null;
    if (Math.abs(dx) > 40) {
      if (dx < 0) {
        this.nextTestimonial();
      } else {
        this.prevTestimonial();
      }
    }
  }

  protected onTestimonialPointerCancel(): void {
    this.testimonialPointerStartX = null;
  }

  protected getTestimonialOffset(index: number): number {
    const total = this.parentTestimonials().length;
    if (total <= 1) return 0;
    let diff = index - this.activeTestimonial();
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  }

  protected readonly academicStages = computed(() => [
    {
      id: 'early-childhood',
      step: '01',
      title: this.lang.pick('Early Childhood Education', 'पूर्व-प्राथमिक शिक्षा'),
      grades: this.lang.pick('Nursery – UKG', 'नर्सरी – युकेजी'),
      focus: this.lang.pick('Play-based foundation', 'खेलमा आधारित आधार'),
      accentClass: 'from-[#3898e6] to-[var(--blue)]',
      badgeClass: 'border-sky-200/80 bg-sky-50 text-[var(--blue-deep)]',
      shortDescription: this.lang.pick(
        'A warm, play-based start where young learners build communication, curiosity, creativity, and social confidence.',
        'साना बालबालिकाले संवाद, जिज्ञासा, सिर्जनशीलता र सामाजिक आत्मविश्वास विकास गर्ने आत्मीय तथा खेलमा आधारित सुरुवात।',
      ),
    },
    {
      id: 'primary',
      step: '02',
      title: this.lang.pick('Primary Level', 'प्राथमिक तह'),
      grades: this.lang.pick('Grades 1–5', 'कक्षा १–५'),
      focus: this.lang.pick('Core literacy & numeracy', 'आधारभूत साक्षरता र गणित'),
      accentClass: 'from-[#3898e6] to-[var(--blue)]',
      badgeClass: 'border-sky-200/80 bg-sky-50 text-[var(--blue-deep)]',
      shortDescription: this.lang.pick(
        'Strong foundations in literacy, numeracy, core subjects, classroom discussions, and positive learning habits.',
        'साक्षरता, गणित, मुख्य विषयहरू, कक्षाकोठा छलफल र सकारात्मक सिकाइ बानीमा बलियो आधार।',
      ),
    },
    {
      id: 'lower-secondary',
      step: '03',
      title: this.lang.pick('Lower Secondary Level', 'निम्न माध्यमिक तह'),
      grades: this.lang.pick('Grades 6–8', 'कक्षा ६–८'),
      focus: this.lang.pick('Inquiry & collaboration', 'अन्वेषण र सहकार्य'),
      accentClass: 'from-[var(--blue)] to-[var(--blue-deep)]',
      badgeClass: 'border-blue-200/80 bg-[#eef5fc] text-[var(--blue-deep)]',
      shortDescription: this.lang.pick(
        'Deeper subject understanding, critical thinking, project-based collaboration, and personal responsibility.',
        'विषयगत गहिरो समझ, समालोचनात्मक सोच, परियोजनामा आधारित सहकार्य र व्यक्तिगत जिम्मेवारी।',
      ),
    },
    {
      id: 'secondary',
      step: '04',
      title: this.lang.pick('Secondary Level', 'माध्यमिक तह'),
      grades: this.lang.pick('Grades 9–10', 'कक्षा ९–१०'),
      focus: this.lang.pick('SEE readiness & mastery', 'एसईई तयारी र दक्षता'),
      accentClass: 'from-[var(--blue)] to-[var(--blue-deep)]',
      badgeClass: 'border-blue-200/80 bg-[#eef5fc] text-[var(--blue-deep)]',
      shortDescription: this.lang.pick(
        'Structured subject learning, regular assessments, and focused guidance for Secondary Education Examination (SEE) readiness.',
        'व्यवस्थित विषयगत सिकाइ, नियमित मूल्याङ्कन र माध्यमिक शिक्षा परीक्षा (SEE) तयारीका लागि विशेष मार्गदर्शन।',
      ),
    },
  ]);
  protected readonly photos = this.content.photos;
  protected readonly featuredAlbum = this.content.featuredAlbum;
  protected readonly homeGalleryCategories = this.content.homeGalleryCategories;
  protected readonly activeGalleryCategory = signal<string>('all');

  protected readonly displayedGalleryPhotos = computed(() => {
    const categories = this.homeGalleryCategories();
    const activeSlug = this.activeGalleryCategory();

    if (categories.length > 0) {
      if (activeSlug !== 'all') {
        const selected = categories.find((c) => c.slug === activeSlug);
        if (selected) {
          return selected.photos.map((p) => ({
            src: p.url,
            alt: p.alt,
            albumSlug: p.album_slug ?? null,
          }));
        }
      }

      return this.content.homeGalleryPhotos().map((p) => ({
        src: p.url,
        alt: p.alt,
        albumSlug: p.album_slug ?? null,
      }));
    }

    return this.photos().map((p) => ({
      src: p.src,
      alt: p.alt,
      albumSlug: null as string | null,
    }));
  });

  private readonly defaultHeroSlides = [
    {
      src: '/assets/images/learning-together.webp',
      alt: 'Pragyan Paathshala students collaborating and learning together in a supportive classroom',
    },
    {
      src: '/assets/images/classroom.webp',
      alt: 'Students engaged in interactive classroom learning at Pragyan Paathshala',
    },
    {
      src: '/assets/images/outdoor.webp',
      alt: 'Children exploring and discovering outdoors at Pragyan Paathshala',
    },
  ];

  protected readonly heroSlides = computed(() => {
    const dynamic = this.content.dynamicHeroSlides();
    return dynamic.length > 0 ? dynamic : this.defaultHeroSlides;
  });
  protected readonly activeHero = signal(0);
  private heroPointerStartX: number | null = null;
  private heroPaused = false;
  private testimonialWheelLockUntil = 0;

  constructor() {
    this.content.loadHomepage();
    effect(() => {
      const cards = this.testimonialCards();
      this.activeTestimonial();
      if (!isPlatformBrowser(this.platformId) || cards.length === 0) return;

      const immediate = !this.testimonialInitialized;
      this.testimonialInitialized = true;

      cards.forEach((ref, idx) => {
        const el = ref.nativeElement;
        const offset = this.getTestimonialOffset(idx);
        const abs = Math.abs(offset);
        const cardWidth = el.offsetWidth || 920;
        const targetX = offset * (cardWidth + 24);
        const targetScale = offset === 0 ? 1 : 0.94;
        const targetOpacity = abs === 0 ? 1 : abs === 1 ? 0.72 : 0;

        animate(
          el,
          { x: targetX, scale: targetScale, opacity: targetOpacity },
          immediate
            ? { duration: 0 }
            : { type: 'spring', stiffness: 280, damping: 28, mass: 0.9 },
        );
      });
    });
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const timer = window.setInterval(() => {
        if (this.heroSlides().length > 1 && !this.heroPaused) {
          this.setHeroSlide(this.activeHero() + 1);
        }
      }, 7500);
      this.destroyRef.onDestroy(() => window.clearInterval(timer));
    }

    this.startTestimonialAutoplay();
    this.destroyRef.onDestroy(() => this.stopTestimonialAutoplay());

    afterNextRender(() => {
      this.initAnimations();
    });

    this.destroyRef.onDestroy(() => {
      this.gsapCtx?.revert();
    });
  }

  private initAnimations(): void {
    if (
      !isPlatformBrowser(this.platformId) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const root = this.hostRef.nativeElement as HTMLElement;

    this.gsapCtx = gsap.context(() => {
      const heroItems = root.querySelectorAll('[data-hero-stagger]');
      if (heroItems.length) {
        gsap.from(heroItems, {
          y: 22,
          opacity: 0,
          duration: 0.72,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      }

      root.querySelectorAll('[data-gsap-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 18,
          opacity: 0,
          duration: 0.42,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        });
      });

      root.querySelectorAll('[data-gsap-media]').forEach((el) => {
        gsap.from(el, {
          scale: 0.97,
          y: 14,
          opacity: 0,
          duration: 0.45,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 92%',
            once: true,
          },
        });
      });

      root.querySelectorAll('[data-gsap-stagger-group]').forEach((group) => {
        const cards = group.querySelectorAll('[data-gsap-card]');
        if (!cards.length) return;
        gsap.from(cards, {
          y: 18,
          opacity: 0,
          duration: 0.38,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: group,
            start: 'top 92%',
            once: true,
          },
        });
      });
    }, root);
  }

  protected setHeroSlide(index: number): void {
    const total = this.heroSlides().length;
    if (total === 0) return;
    this.activeHero.set((index + total) % total);
  }

  protected onHeroPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, button')) return;
    this.heroPointerStartX = event.clientX;
    this.heroPaused = true;
  }

  protected onHeroPointerUp(event: PointerEvent): void {
    this.heroPaused = false;
    if (this.heroPointerStartX === null) return;
    const dx = event.clientX - this.heroPointerStartX;
    this.heroPointerStartX = null;
    if (Math.abs(dx) > 40) {
      this.setHeroSlide(this.activeHero() + (dx < 0 ? 1 : -1));
    }
  }

  protected onHeroPointerCancel(): void {
    this.heroPointerStartX = null;
    this.heroPaused = false;
  }

  protected setHeroPaused(paused: boolean): void {
    this.heroPaused = paused;
  }

  protected scrollToAbout(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    document.getElementById('home-about')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected readonly topNotices = computed(() => this.content.noticeUpdates().slice(0, 4));
  protected readonly upcomingEvents = computed(() =>
    this.content.eventUpdates().filter((item) => !item.sample).slice(0, 3),
  );
  protected readonly realAchievements = computed(() =>
    this.content.newsUpdates().filter((item) => !item.sample && item.category.toLowerCase().includes('achiev')),
  );

  protected readonly welcomePhoto = computed(() =>
    this.pickSectionPhoto(
      ['campus', 'welcome', 'school', 'classroom', 'academic'],
      0,
      '/assets/images/learning-together.webp',
      'Students learning and working together at Pragyan Paathshala',
    ),
  );

  protected readonly whyChoosePhoto = computed(() =>
    this.pickSectionPhoto(
      ['learning', 'early', 'teaching', 'classroom', 'academic'],
      1,
      '/assets/images/early-learning.webp',
      'Teacher guiding young learners at Pragyan Paathshala',
    ),
  );

  protected readonly dynamicBeyondClassroom = computed(() => [
    {
      title: this.lang.pick('Sports and Games', 'खेलकुद'),
      description: this.lang.pick(
        'Staying healthy, active, and learning teamwork and fair play.',
        'स्वस्थ र सक्रिय रहँदै सामूहिक भावना र खेल अनुशासन सिक्ने।',
      ),
      ...this.pickSectionPhoto(
        ['sports', 'games', 'athletics', 'physical'],
        0,
        '/assets/images/sports.webp',
        this.lang.pick('Students playing outdoor sports together', 'विद्यार्थीहरू सँगै बाहिरी खेल खेल्दै'),
      ),
    },
    {
      title: this.lang.pick('Arts and Creativity', 'कला र सिर्जनशीलता'),
      description: this.lang.pick(
        'Expressing ideas through drawing, painting, music, and creative work.',
        'चित्रकला, रङ, सङ्गीत र सिर्जनात्मक कार्यमार्फत विचार व्यक्त गर्ने।',
      ),
      ...this.pickSectionPhoto(
        ['art', 'arts', 'creativity', 'cultural', 'music'],
        1,
        '/assets/images/art.webp',
        this.lang.pick('Student painting with bright colors', 'चम्किला रङहरूले चित्र बनाउँदै विद्यार्थी'),
      ),
    },
    {
      title: this.lang.pick('Practical Learning', 'व्यावहारिक सिकाइ'),
      description: this.lang.pick(
        'Connecting classroom lessons with hands-on projects and real discovery.',
        'कक्षाकोठाको पाठलाई प्रयोगात्मक परियोजना र वास्तविक खोजसँग जोड्ने।',
      ),
      ...this.pickSectionPhoto(
        ['science', 'lab', 'academic', 'learning', 'practical'],
        2,
        '/assets/images/outdoor.webp',
        this.lang.pick('Students observing nature outdoors', 'बाहिर प्रकृतिको अवलोकन गर्दै विद्यार्थीहरू'),
      ),
    },
    {
      title: this.lang.pick('Extracurricular Activities', 'अतिरिक्त क्रियाकलाप'),
      description: this.lang.pick(
        'Exploring new interests, building confidence, and working together.',
        'नयाँ रुचिहरू पत्ता लगाउने, आत्मविश्वास बढाउने र सँगै काम गर्ने।',
      ),
      ...this.pickSectionPhoto(
        ['events', 'celebration', 'activities', 'extracurricular', 'clubs'],
        3,
        '/assets/images/learning-together.webp',
        this.lang.pick('Students collaborating on a group activity', 'सामूहिक क्रियाकलापमा सहकार्य गर्दै विद्यार्थीहरू'),
      ),
    },
  ]);

  protected readonly whyChoosePoints = computed(() => [
    this.lang.pick('Supportive Learning Environment', 'सहयोगी सिकाइ वातावरण'),
    this.lang.pick('Student-Centered Learning', 'विद्यार्थी-केन्द्रित सिकाइ'),
    this.lang.pick('Personal Growth and Development', 'व्यक्तिगत विकास र प्रगति'),
    this.lang.pick('Practical and Creative Learning', 'व्यावहारिक र सिर्जनशील सिकाइ'),
    this.lang.pick('Positive Values and Discipline', 'सकारात्मक मूल्यमान्यता र अनुशासन'),
    this.lang.pick('Supportive Teachers and School Community', 'सहयोगी शिक्षक र विद्यालय समुदाय'),
  ]);

  protected readonly dynamicLifePhotos = computed(() => [
    {
      ...this.pickSectionPhoto(
        ['classroom', 'campus', 'academic'],
        0,
        '/assets/images/classroom.webp',
        this.lang.pick('Students learning together in a classroom', 'कक्षाकोठामा सँगै सिक्दै विद्यार्थीहरू'),
      ),
      caption: this.lang.pick('Classroom Collaboration', 'कक्षाकोठा सहकार्य'),
      spanClass: 'md:col-span-2 md:row-span-2 min-h-[240px] md:min-h-[380px]',
    },
    {
      ...this.pickSectionPhoto(
        ['art', 'arts', 'creativity', 'cultural'],
        1,
        '/assets/images/art.webp',
        this.lang.pick('Creative arts activity', 'सिर्जनशील कला गतिविधि'),
      ),
      caption: this.lang.pick('Creative Expression', 'सिर्जनशील अभिव्यक्ति'),
      spanClass: 'min-h-[180px]',
    },
    {
      ...this.pickSectionPhoto(
        ['sports', 'games', 'athletics'],
        2,
        '/assets/images/sports.webp',
        this.lang.pick('Students playing outdoors', 'बाहिर खेल्दै विद्यार्थीहरू'),
      ),
      caption: this.lang.pick('Sports & Play', 'खेलकुद र मनोरञ्जन'),
      spanClass: 'min-h-[180px]',
    },
    {
      ...this.pickSectionPhoto(
        ['early', 'learning', 'teaching'],
        3,
        '/assets/images/early-learning.webp',
        this.lang.pick('Teacher guiding young learners', 'साना विद्यार्थीहरूलाई मार्गदर्शन गर्दै शिक्षक'),
      ),
      caption: this.lang.pick('Caring Guidance', 'स्नेहपूर्ण मार्गदर्शन'),
      spanClass: 'min-h-[180px]',
    },
    {
      ...this.pickSectionPhoto(
        ['events', 'celebration', 'outdoor', 'activities'],
        4,
        '/assets/images/outdoor.webp',
        this.lang.pick('Outdoor discovery', 'बाहिरी अन्वेषण'),
      ),
      caption: this.lang.pick('Outdoor Discovery', 'बाहिरी अन्वेषण'),
      spanClass: 'min-h-[180px]',
    },
  ]);

  private pickSectionPhoto(
    keywords: string[],
    fallbackIndex: number,
    fallbackSrc: string,
    fallbackAlt: string,
  ): { src: string; alt: string; image: string } {
    const categories = this.homeGalleryCategories();
    const matchedCategory = categories.find((cat) => {
      const hay = `${cat.slug} ${cat.name}`.toLowerCase();
      return keywords.some((kw) => hay.includes(kw)) && cat.photos.length > 0;
    });

    if (matchedCategory) {
      const photo = matchedCategory.photos[fallbackIndex % matchedCategory.photos.length];
      return { src: photo.url, alt: photo.alt || fallbackAlt, image: photo.url };
    }

    const allDynamic = this.content.homeGalleryPhotos();
    if (allDynamic.length > 0) {
      const photo = allDynamic[fallbackIndex % allDynamic.length];
      return { src: photo.url, alt: photo.alt || fallbackAlt, image: photo.url };
    }

    return { src: fallbackSrc, alt: fallbackAlt, image: fallbackSrc };
  }
}
