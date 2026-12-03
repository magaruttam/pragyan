import { HttpClient, HttpParams } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideImagePlus,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
  LucideTrophy,
  LucideX,
} from '@lucide/angular';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmDatePickerImports } from '@spartan-ng/helm/date-picker';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminFlashService } from '../../services/admin-flash.service';

export interface AchievementCategoryRow {
  id: number;
  name: string;
  is_active: boolean;
}

export interface AchievementImageRow {
  id: number;
  imageKey: string;
  url: string;
  alt: string;
}

export interface AdminAchievementRow {
  id: number;
  title: string;
  categoryId: number;
  category: string;
  description: string;
  competitionName: string;
  achievementDate: string;
  images: AchievementImageRow[];
}

interface PendingImageUpload {
  file: File;
  previewUrl: string;
  alt: string;
}

@Component({
  selector: 'app-admin-achievements',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmBadge,
    HlmButton,
    HlmCardImports,
    HlmDatePickerImports,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmTableImports,
    HlmTextarea,
    LucideTrophy,
    LucidePlus,
    LucidePencil,
    LucideTrash2,
    LucideImagePlus,
    LucideX,
  ],
  templateUrl: './admin-achievements.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeModal()',
  },
})
export class AdminAchievementsComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly achievements = signal<AdminAchievementRow[]>([]);
  protected readonly categories = signal<AchievementCategoryRow[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly categoryFilter = signal('All');

  protected readonly modalOpen = signal(false);
  protected readonly editingItem = signal<AdminAchievementRow | null>(null);
  protected readonly formError = signal('');

  protected readonly existingImages = signal<AchievementImageRow[]>([]);
  protected readonly removedImageIds = signal<number[]>([]);
  protected readonly pendingUploads = signal<PendingImageUpload[]>([]);

  protected readonly newCategoryOpen = signal(false);
  protected readonly newCategoryName = signal('');
  protected readonly addingCategory = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(200)]],
    categoryId: ['', [Validators.required]],
    competitionName: ['', [Validators.maxLength(150)]],
    achievementDate: [''],
    description: [''],
  });

  ngOnInit(): void {
    this.loadAchievements();
  }

  protected loadAchievements(): void {
    this.loading.set(true);
    let params = new HttpParams();

    const search = this.searchQuery().trim();
    if (search) {
      params = params.set('search', search);
    }

    const cat = this.categoryFilter();
    if (cat && cat !== 'All') {
      params = params.set('category_id', cat);
    }

    this.http
      .get<{ achievements: AdminAchievementRow[]; categories: AchievementCategoryRow[] }>(
        '/api/admin/achievements',
        { params },
      )
      .subscribe({
        next: (res) => {
          this.achievements.set(res.achievements ?? []);
          this.categories.set(res.categories ?? []);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.flash.error('Failed to load achievements.');
        },
      });
  }

  protected onSearch(value: string): void {
    this.searchQuery.set(value);
    this.loadAchievements();
  }

  protected onCategoryFilterChange(val: string | null | undefined): void {
    this.categoryFilter.set(val || 'All');
    this.loadAchievements();
  }

  protected openCreateModal(): void {
    this.editingItem.set(null);
    this.formError.set('');
    this.existingImages.set([]);
    this.removedImageIds.set([]);
    this.pendingUploads.set([]);
    this.newCategoryOpen.set(false);
    this.form.reset({
      title: '',
      categoryId: this.categories()[0] ? String(this.categories()[0].id) : '',
      competitionName: '',
      achievementDate: '',
      description: '',
    });
    this.modalOpen.set(true);
  }

  protected openEditModal(item: AdminAchievementRow): void {
    this.editingItem.set(item);
    this.formError.set('');
    this.existingImages.set(item.images ?? []);
    this.removedImageIds.set([]);
    this.pendingUploads.set([]);
    this.newCategoryOpen.set(false);
    this.form.reset({
      title: item.title,
      categoryId: String(item.categoryId),
      competitionName: item.competitionName ?? '',
      achievementDate: item.achievementDate ?? '',
      description: item.description ?? '',
    });
    this.modalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editingItem.set(null);
    this.formError.set('');
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;

    for (const file of files) {
      const reader = new FileReader();
      reader.onload = () => {
        this.pendingUploads.update((list) => [
          ...list,
          {
            file,
            previewUrl: String(reader.result ?? ''),
            alt: '',
          },
        ]);
      };
      reader.readAsDataURL(file);
    }

    input.value = '';
  }

  protected updatePendingAlt(index: number, alt: string): void {
    this.pendingUploads.update((list) =>
      list.map((item, idx) => (idx === index ? { ...item, alt } : item)),
    );
  }

  protected removePendingUpload(index: number): void {
    this.pendingUploads.update((list) => list.filter((_, idx) => idx !== index));
  }

  protected removeExistingImage(imageId: number): void {
    this.removedImageIds.update((ids) => [...ids, imageId]);
    this.existingImages.update((list) => list.filter((img) => img.id !== imageId));
  }

  protected addCategory(): void {
    const name = this.newCategoryName().trim();
    if (!name || this.addingCategory()) return;

    this.addingCategory.set(true);
    this.http
      .post<{ category: AchievementCategoryRow }>('/api/admin/achievements/categories', { name })
      .subscribe({
        next: (res) => {
          this.addingCategory.set(false);
          this.categories.update((list) => [...list, res.category]);
          this.form.controls.categoryId.setValue(String(res.category.id));
          this.newCategoryName.set('');
          this.newCategoryOpen.set(false);
          this.flash.success(`Category "${res.category.name}" added.`);
        },
        error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
          this.addingCategory.set(false);
          const firstErr = err?.error?.errors
            ? Object.values(err.error.errors).flat()[0]
            : undefined;
          this.formError.set(firstErr ?? err?.error?.message ?? 'Unable to add category.');
        },
      });
  }

  protected saveAchievement(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.formError.set('Please enter a title and select a category.');
      return;
    }

    const raw = this.form.getRawValue();
    const editing = this.editingItem();
    const formData = new FormData();

    if (editing) {
      formData.append('_method', 'PUT');
    }

    formData.append('title', raw.title.trim());
    formData.append('category_id', raw.categoryId);
    if (raw.description.trim()) {
      formData.append('description', raw.description.trim());
    }
    if (raw.competitionName.trim()) {
      formData.append('competition_name', raw.competitionName.trim());
    }
    if (raw.achievementDate) {
      formData.append('achievement_date', raw.achievementDate);
    }

    for (const id of this.removedImageIds()) {
      formData.append('removed_image_ids[]', String(id));
    }

    this.pendingUploads().forEach((item, index) => {
      formData.append(`images[${index}]`, item.file);
      formData.append(`image_alts[${index}]`, item.alt.trim());
    });

    this.saving.set(true);
    this.formError.set('');

    const url = editing
      ? `/api/admin/achievements/${editing.id}`
      : '/api/admin/achievements';

    this.http.post<{ achievement: AdminAchievementRow }>(url, formData).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModal();
        this.flash.success(editing ? 'Achievement updated.' : 'Achievement added.');
        this.loadAchievements();
      },
      error: (err: { error?: { message?: string; errors?: Record<string, string[]> } }) => {
        this.saving.set(false);
        const firstErr = err?.error?.errors
          ? Object.values(err.error.errors).flat()[0]
          : undefined;
        this.formError.set(firstErr ?? err?.error?.message ?? 'Unable to save achievement.');
      },
    });
  }

  protected async deleteAchievement(item: AdminAchievementRow): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete Achievement',
      message: `Delete "${item.title}"? This will also remove its images and cannot be undone.`,
      confirmText: 'Delete Achievement',
    });
    if (!ok) return;

    this.http.delete(`/api/admin/achievements/${item.id}`).subscribe({
      next: () => {
        this.flash.success(`"${item.title}" deleted.`);
        this.loadAchievements();
      },
      error: () => {
        this.flash.error('Failed to delete achievement.');
      },
    });
  }

  protected parseIsoDate(value: string | null | undefined): Date | undefined {
    if (!value) return undefined;
    const parts = value.slice(0, 10).split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return undefined;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  protected onDateChange(date: Date | null): void {
    if (!date) {
      this.form.controls.achievementDate.setValue('');
      return;
    }
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    this.form.controls.achievementDate.setValue(`${y}-${m}-${d}`);
  }
}
