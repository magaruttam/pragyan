import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowRight } from '@lucide/angular';
import { LanguageService } from '../../core/services/language.service';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';
import { PageIntroComponent } from '../../shared/components/page-intro/page-intro.component';
import type { PublicTeacher, PublicTeachersResponse } from './teachers.models';

const DEFAULT_SUBJECTS = [
  'Science',
  'Mathematics',
  'English',
  'Computer',
  'Social Studies',
];

@Component({
  selector: 'app-teachers',
  standalone: true,
  imports: [RouterLink, PageIntroComponent, EyebrowComponent, LucideArrowRight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './teachers.component.html',
})
export class TeachersComponent {
  private readonly http = inject(HttpClient);
  protected readonly lang = inject(LanguageService);

  protected readonly loading = signal(true);
  protected readonly teachers = signal<PublicTeacher[]>([]);
  protected readonly activeSubject = signal('All Teachers');

  protected readonly subjectFilters = computed(() => {
    const fromTeachers = this.teachers()
      .map((t) => t.specialization.trim())
      .filter((s) => s.length > 0);

    const seen = new Set<string>();
    const combined: string[] = [];

    for (const subject of [...DEFAULT_SUBJECTS, ...fromTeachers]) {
      const key = subject.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(subject);
      }
    }

    return ['All Teachers', ...combined];
  });

  protected readonly visibleTeachers = computed(() => {
    const active = this.activeSubject();
    if (active === 'All Teachers') {
      return this.teachers();
    }
    const target = active.toLowerCase();
    return this.teachers().filter((t) =>
      t.specialization.toLowerCase().includes(target),
    );
  });

  constructor() {
    this.http.get<PublicTeachersResponse>('/api/public/teachers').subscribe({
      next: (res) => {
        this.teachers.set(res.teachers ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.teachers.set([]);
        this.loading.set(false);
      },
    });
  }

  protected selectSubject(subject: string): void {
    this.activeSubject.set(subject);
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }
}
