import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideArrowRight } from '@lucide/angular';
import { LanguageService } from '../../core/services/language.service';
import { EyebrowComponent } from '../../shared/components/eyebrow/eyebrow.component';
import type { PublicTeacher, PublicTeacherDetailResponse } from './teachers.models';

@Component({
  selector: 'app-teacher-detail',
  standalone: true,
  imports: [RouterLink, EyebrowComponent, LucideArrowLeft, LucideArrowRight],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './teacher-detail.component.html',
})
export class TeacherDetailComponent {
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  protected readonly lang = inject(LanguageService);

  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly teacher = signal<PublicTeacher | null>(null);
  protected readonly otherTeachers = signal<PublicTeacher[]>([]);

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (!slug) {
        this.notFound.set(true);
        this.loading.set(false);
        return;
      }

      this.loading.set(true);
      this.notFound.set(false);

      this.http.get<PublicTeacherDetailResponse>(`/api/public/teachers/${slug}`).subscribe({
        next: (res) => {
          this.teacher.set(res.teacher);
          this.otherTeachers.set(res.otherTeachers ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.teacher.set(null);
          this.notFound.set(true);
          this.loading.set(false);
        },
      });
    });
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
