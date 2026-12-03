import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  input,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import {
  LucideAward,
  LucideCalendar,
  LucideChevronLeft,
  LucideChevronRight,
  LucideGraduationCap,
  LucideUser,
  LucideX,
} from '@lucide/angular';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LanguageService } from '../../../core/services/language.service';
import { SchoolContentService } from '../../../core/services/school-content.service';
import {
  STUDENT_ACHIEVEMENTS,
  type StudentAchievement,
} from '../../data/achievements.data';
import { ActionLinkComponent } from '../action-link/action-link.component';
import { EyebrowComponent } from '../eyebrow/eyebrow.component';
import { FiltersComponent } from '../filters/filters.component';

@Component({
  selector: 'app-achievement-showcase',
  standalone: true,
  imports: [
    EyebrowComponent,
    ActionLinkComponent,
    FiltersComponent,
    LucideAward,
    LucideCalendar,
    LucideChevronLeft,
    LucideChevronRight,
    LucideGraduationCap,
    LucideUser,
    LucideX,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './achievement-showcase.component.html',
})
export class AchievementShowcaseComponent {
  protected readonly lang = inject(LanguageService);
  private readonly http = inject(HttpClient);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly content = inject(SchoolContentService);
  private gsapCtx: gsap.Context | null = null;

  readonly limit = input<number | null>(null);
  readonly showViewAll = input<boolean>(true);
  readonly compactIntro = input<boolean>(false);

  protected readonly selectedAchievement = signal<StudentAchievement | null>(null);
  protected readonly activeImageIndex = signal<number>(0);
  protected readonly activeCategory = signal<string>('All');
  private readonly apiAchievements = signal<StudentAchievement[]>([]);
  private imagePointerStartX: number | null = null;

  protected readonly achievements = computed<StudentAchievement[]>(() => {
    const live = this.apiAchievements();
    if (live.length > 0) {
      return live;
    }
    const galleryCats = this.content.homeGalleryCategories();
    const achievementCat = galleryCats.find((c) =>
      `${c.slug} ${c.name}`.toLowerCase().includes('achiev'),
    );

    return STUDENT_ACHIEVEMENTS.map((item, idx) => {
      if (achievementCat && achievementCat.photos.length > 0) {
        const photo = achievementCat.photos[idx % achievementCat.photos.length];
        return {
          ...item,
          image: photo.url,
          alt: photo.alt || item.alt,
          isDemo: false,
        };
      }

      const categoryKeywords = item.category.toLowerCase().split(/\s+|&/).filter((w) => w.length > 2);
      const matchedCat = galleryCats.find((c) => {
        const hay = `${c.slug} ${c.name}`.toLowerCase();
        return categoryKeywords.some((kw) => hay.includes(kw)) && c.photos.length > 0;
      });

      if (matchedCat) {
        const photo = matchedCat.photos[idx % matchedCat.photos.length];
        return {
          ...item,
          image: photo.url,
          alt: photo.alt || item.alt,
          isDemo: false,
        };
      }

      return item;
    });
  });

  protected readonly categories = computed<string[]>(() => {
    const seen = new Set<string>();
    for (const item of this.achievements()) {
      const cat = item.category?.trim();
      if (cat) seen.add(cat);
    }
    return Array.from(seen);
  });

  protected readonly filteredAchievements = computed(() => {
    const selected = this.activeCategory();
    const list =
      selected === 'All'
        ? this.achievements()
        : this.achievements().filter((item) => item.category === selected);
    const max = this.limit();
    return max !== null ? list.slice(0, max) : list;
  });

  protected readonly selectedIndex = computed(() => {
    const current = this.selectedAchievement();
    if (!current) return -1;
    return this.filteredAchievements().findIndex((item) => item.id === current.id);
  });

  protected readonly activeImages = computed(() => {
    const current = this.selectedAchievement();
    if (!current) return [];
    if (current.images && current.images.length > 0) {
      return current.images;
    }
    return [{ url: current.image, alt: current.alt }];
  });

  constructor() {
    this.content.loadHomepage();

    if (isPlatformBrowser(this.platformId)) {
      this.http
        .get<{
          achievements: {
            id: number;
            title: string;
            category: string;
            description: string;
            competitionName: string;
            achievementDate: string;
            images: { id: number; url: string; alt: string }[];
          }[];
        }>('/api/achievements')
        .subscribe({
          next: (res) => {
            const rows = (res.achievements ?? []).map((item) => {
              const mappedImages = (item.images ?? []).map((img) => ({
                url: img.url,
                alt: img.alt || item.title,
              }));
              return {
                id: String(item.id),
                title: item.title,
                category: (item.category || 'Academic Excellence') as StudentAchievement['category'],
                description: item.description || '',
                details: item.description || '',
                image: mappedImages[0]?.url || '/assets/images/learning-together.webp',
                alt: mappedImages[0]?.alt || item.title,
                images: mappedImages,
                date: item.achievementDate || item.competitionName || undefined,
                studentName: item.competitionName || undefined,
                isDemo: false,
              };
            });
            this.apiAchievements.set(rows);
          },
          error: () => undefined,
        });
    }

    afterNextRender(() => {
      this.initEntranceAnimation();
    });

    this.destroyRef.onDestroy(() => {
      this.gsapCtx?.revert();
    });
  }

  protected onCategoryChange(category: string): void {
    this.activeCategory.set(category);
  }

  protected openModal(item: StudentAchievement): void {
    this.activeImageIndex.set(0);
    this.selectedAchievement.set(item);
  }

  protected closeModal(): void {
    this.selectedAchievement.set(null);
    this.activeImageIndex.set(0);
  }

  protected stepModal(delta: number): void {
    const list = this.filteredAchievements();
    const idx = this.selectedIndex();
    if (list.length <= 1 || idx === -1) return;
    const nextIdx = (idx + delta + list.length) % list.length;
    this.activeImageIndex.set(0);
    this.selectedAchievement.set(list[nextIdx]);
  }

  protected stepImage(delta: number): void {
    const total = this.activeImages().length;
    if (total <= 1) return;
    this.activeImageIndex.update((idx) => (idx + delta + total) % total);
  }

  protected selectImage(index: number): void {
    const total = this.activeImages().length;
    if (index < 0 || index >= total) return;
    this.activeImageIndex.set(index);
  }

  protected onImagePointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) return;
    this.imagePointerStartX = event.clientX;
  }

  protected onImagePointerUp(event: PointerEvent): void {
    if (this.imagePointerStartX === null) return;
    const dx = event.clientX - this.imagePointerStartX;
    this.imagePointerStartX = null;
    if (Math.abs(dx) > 40) {
      this.stepImage(dx < 0 ? 1 : -1);
    }
  }

  protected onImagePointerCancel(): void {
    this.imagePointerStartX = null;
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.selectedAchievement()) {
      this.closeModal();
    }
  }

  private prefersReducedMotion(): boolean {
    return (
      !isPlatformBrowser(this.platformId) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  private initEntranceAnimation(): void {
    if (this.prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const root = this.hostRef.nativeElement as HTMLElement;

    this.gsapCtx = gsap.context(() => {
      const header = root.querySelector('[data-ach-header]');
      if (header) {
        gsap.from(header, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: header,
            start: 'top 86%',
            once: true,
          },
        });
      }

      const cards = root.querySelectorAll('[data-ach-card]');
      if (cards.length) {
        gsap.from(cards, {
          y: 22,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: cards[0],
            start: 'top 88%',
            once: true,
          },
        });
      }
    }, root);
  }
}
