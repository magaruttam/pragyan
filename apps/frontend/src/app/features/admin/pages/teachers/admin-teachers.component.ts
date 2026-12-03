import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  LucideBook,
  LucideBriefcase,
  LucideCheckCircle2,
  LucideFolderOpen,
  LucidePencil,
  LucidePrinter,
  LucideXCircle,
} from '@lucide/angular';
import { HlmAvatarImports } from '@spartan-ng/helm/avatar';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import type { AdminTeacher, TeacherStatus } from '../../models/admin.models';
import { AdminDataService } from '../../services/admin-data.service';
import { AdminFlashService } from '../../services/admin-flash.service';

@Component({
  selector: 'app-admin-teachers',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmAvatarImports,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmLabel,
    HlmTextarea,
    HlmSelectImports,
    HlmTableImports,
    LucideBriefcase,
    LucideCheckCircle2,
    LucideBook,
    LucideXCircle,
    LucideFolderOpen,
    LucidePrinter,
    LucidePencil,
  ],
  templateUrl: './admin-teachers.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class AdminTeachersComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly data = inject(AdminDataService);
  private readonly flash = inject(AdminFlashService);

  protected readonly hoveredPhoto = signal<{
    url: string;
    name: string;
    x: number;
    y: number;
  } | null>(null);

  protected openDetail(id: number): void {
    void this.router.navigate(['/admin/teachers', id]);
  }

  protected showPhotoPopover(event: MouseEvent, teacher: AdminTeacher): void {
    if (!teacher.profileImage) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.hoveredPhoto.set({
      url: teacher.profileImage,
      name: teacher.fullName || `${teacher.firstName} ${teacher.lastName}`,
      x: rect.right + 12,
      y: Math.max(16, Math.min(rect.top - 40, window.innerHeight - 230)),
    });
  }

  protected hidePhotoPopover(): void {
    this.hoveredPhoto.set(null);
  }

  protected initials(teacher: AdminTeacher): string {
    const f = teacher.firstName?.[0] ?? '';
    const l = teacher.lastName?.[0] ?? '';
    return `${f}${l}`.toUpperCase() || 'T';
  }

  private readonly statusDropdownRef = viewChild<ElementRef<HTMLElement>>('statusDropdown');

  protected readonly statusTab = signal<'all' | TeacherStatus>('all');
  protected readonly positions = this.data.teacherPositions;
  protected readonly statusMenuOpen = signal(false);
  protected readonly searchQuery = signal('');
  protected readonly addModalOpen = signal(false);
  protected readonly editModalOpen = signal(false);
  protected readonly editingTeacherId = signal<number | null>(null);
  protected readonly selectedImageFile = signal<File | null>(null);
  protected readonly imagePreviewUrl = signal<string>('');
  protected readonly removeExistingImage = signal(false);
  protected readonly formError = signal<string>('');
  protected readonly saving = signal(false);

  protected readonly subjectSuggestions = [
    'Science',
    'Mathematics',
    'English',
    'Computer',
    'Social Studies',
    'Nepali',
    'Arts & Sports',
  ];

  protected selectedImageMeta(): string {
    const file = this.selectedImageFile();
    if (!file) return '';
    const kb = file.size / 1024;
    return kb >= 1024
      ? `${file.name} (${(kb / 1024).toFixed(2)} MB)`
      : `${file.name} (${Math.round(kb)} KB)`;
  }

  protected slugPreview(): string {
    const raw = this.teacherForm.getRawValue();
    const source =
      raw.slug.trim() ||
      [raw.firstName, raw.middleName, raw.lastName].filter((p) => p.trim()).join(' ');
    const slug = source
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug || 'teacher-name';
  }

  protected readonly counts = computed(() => {
    const all = this.data.teachers();
    return {
      all: all.length,
      active: all.filter((t) => t.status === 'active').length,
      inactive: all.filter((t) => t.status === 'inactive').length,
      visible: all.filter((t) => t.isVisible).length,
    };
  });

  protected readonly statusOptions = computed(() => {
    const c = this.counts();
    return [
      { value: 'all' as const, label: 'All', count: c.all, dot: 'bg-[#123552]' },
      { value: 'active' as const, label: 'Active', count: c.active, dot: 'bg-emerald-500' },
      { value: 'inactive' as const, label: 'Inactive', count: c.inactive, dot: 'bg-slate-400' },
    ];
  });

  protected readonly selectedStatusOption = computed(
    () =>
      this.statusOptions().find((opt) => opt.value === this.statusTab()) ??
      this.statusOptions()[0],
  );

  protected toggleStatusMenu(): void {
    this.statusMenuOpen.update((prev) => !prev);
  }

  protected selectStatus(value: 'all' | TeacherStatus): void {
    this.statusTab.set(value);
    this.statusMenuOpen.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.statusMenuOpen()) return;
    const el = this.statusDropdownRef()?.nativeElement;
    if (el && !el.contains(event.target as Node)) {
      this.statusMenuOpen.set(false);
    }
  }

  protected onEscape(): void {
    this.statusMenuOpen.set(false);
    this.closeModals();
  }

  protected readonly filteredTeachers = computed(() => {
    const tab = this.statusTab();
    const q = this.searchQuery().trim().toLowerCase();
    return this.data.teachers().filter((t) => {
      if (tab !== 'all' && t.status !== tab) return false;
      if (q) {
        const hay =
          `${t.firstName} ${t.middleName} ${t.lastName} ${t.email} ${t.phone} ${t.qualification} ${t.specialization} ${t.slug}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  protected readonly teacherForm = this.fb.nonNullable.group({
    slug: [''],
    firstName: ['', Validators.required],
    middleName: [''],
    lastName: ['', Validators.required],
    gender: [''],
    phone: [''],
    email: ['', Validators.email],
    address: [''],
    qualification: [''],
    specialization: [''],
    teacherPositionId: [''],
    joiningDate: [''],
    profileImage: [''],
    bio: [''],
    isVisible: [true],
    status: ['active' as TeacherStatus, Validators.required],
  });

  protected openAddModal(): void {
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set('');
    this.removeExistingImage.set(false);
    this.formError.set('');
    this.saving.set(false);
    this.teacherForm.reset({
      slug: '',
      firstName: '',
      middleName: '',
      lastName: '',
      gender: '',
      phone: '',
      email: '',
      address: '',
      qualification: '',
      specialization: '',
      teacherPositionId: '',
      joiningDate: '',
      profileImage: '',
      bio: '',
      isVisible: true,
      status: 'active',
    });
    this.addModalOpen.set(true);
  }

  protected openEditModal(teacher: AdminTeacher): void {
    this.editingTeacherId.set(teacher.id);
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set(teacher.profileImage || '');
    this.removeExistingImage.set(false);
    this.formError.set('');
    this.saving.set(false);
    this.teacherForm.patchValue({
      slug: teacher.slug,
      firstName: teacher.firstName,
      middleName: teacher.middleName,
      lastName: teacher.lastName,
      gender: teacher.gender,
      phone: teacher.phone,
      email: teacher.email,
      address: teacher.address,
      qualification: teacher.qualification,
      specialization: teacher.specialization,
      teacherPositionId: teacher.teacherPositionId ? String(teacher.teacherPositionId) : '',
      joiningDate: teacher.joiningDate,
      profileImage: teacher.profileImage,
      bio: teacher.bio,
      isVisible: teacher.isVisible,
      status: teacher.status,
    });
    this.editModalOpen.set(true);
  }

  protected onProfileImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;

    this.formError.set('');

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.formError.set('Profile image must be a JPG, PNG, or WEBP file.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.formError.set('Profile image must be 5 MB or smaller.');
      input.value = '';
      return;
    }

    this.selectedImageFile.set(file);
    this.removeExistingImage.set(false);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.imagePreviewUrl.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  protected clearProfileImage(): void {
    this.selectedImageFile.set(null);
    this.imagePreviewUrl.set('');
    this.removeExistingImage.set(true);
    this.teacherForm.patchValue({ profileImage: '' });
  }

  private extractErrorMessage(err: unknown): string {
    const httpErr = err as {
      error?: { message?: string; errors?: Record<string, string[]> };
      status?: number;
    };
    const fieldErrors = httpErr?.error?.errors;
    if (fieldErrors) {
      if (fieldErrors['profile_image']?.[0]) {
        return fieldErrors['profile_image'][0];
      }
      const firstKey = Object.keys(fieldErrors)[0];
      if (firstKey && fieldErrors[firstKey]?.[0]) {
        return fieldErrors[firstKey][0];
      }
    }
    return httpErr?.error?.message || 'Failed to save teacher. Please check your input.';
  }

  protected saveNewTeacher(): void {
    if (this.teacherForm.invalid || this.saving()) {
      this.teacherForm.markAllAsTouched();
      return;
    }
    this.formError.set('');
    this.saving.set(true);
    const raw = this.teacherForm.getRawValue();
    this.data
      .addTeacher({
        ...raw,
        teacherPositionId: raw.teacherPositionId ? Number(raw.teacherPositionId) : null,
        profileImageFile: this.selectedImageFile(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.addModalOpen.set(false);
          this.flash.success('Teacher registered successfully.');
        },
        error: (err) => {
          this.saving.set(false);
          const msg = this.extractErrorMessage(err);
          this.formError.set(msg);
          this.flash.error(msg);
        },
      });
  }

  protected saveEditedTeacher(): void {
    const id = this.editingTeacherId();
    if (id === null || this.teacherForm.invalid || this.saving()) {
      this.teacherForm.markAllAsTouched();
      return;
    }
    this.formError.set('');
    this.saving.set(true);
    const raw = this.teacherForm.getRawValue();
    this.data
      .updateTeacher(id, {
        ...raw,
        teacherPositionId: raw.teacherPositionId ? Number(raw.teacherPositionId) : null,
        profileImageFile: this.selectedImageFile(),
        removeProfileImage: this.removeExistingImage(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editModalOpen.set(false);
          this.flash.success('Teacher details updated.');
        },
        error: (err) => {
          this.saving.set(false);
          const msg = this.extractErrorMessage(err);
          this.formError.set(msg);
          this.flash.error(msg);
        },
      });
  }

  protected closeModals(): void {
    this.addModalOpen.set(false);
    this.editModalOpen.set(false);
  }

  protected exportCsv(): void {
    this.flash.info('CSV export prepared for Teachers.');
  }

  protected printPage(): void {
    if (typeof window !== 'undefined') window.print();
  }
}
