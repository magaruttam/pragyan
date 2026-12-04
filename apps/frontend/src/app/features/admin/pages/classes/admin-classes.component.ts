import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { type Observable, of, switchMap } from 'rxjs';
import {
  LucideBuilding2,
  LucideLayers,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
} from '@lucide/angular';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { AdminClassGroup, AdminSchoolClass } from '../../models/admin.models';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminDataService } from '../../services/admin-data.service';
import { AdminFlashService } from '../../services/admin-flash.service';

@Component({
  selector: 'app-admin-classes',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    HlmBadge,
    HlmButton,
    HlmCardImports,
    HlmInput,
    HlmLabel,
    HlmSelectImports,
    HlmTableImports,
    LucideBuilding2,
    LucideLayers,
    LucidePencil,
    LucidePlus,
    LucideTrash2,
  ],
  templateUrl: './admin-classes.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeModals()',
  },
})
export class AdminClassesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly data = inject(AdminDataService);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  protected readonly classModalOpen = signal(false);
  protected readonly editingClass = signal<AdminClassGroup | null>(null);
  protected readonly sectionModalOpen = signal(false);
  protected readonly editingSection = signal<AdminSchoolClass | null>(null);

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly searchQuery = signal('');
  protected readonly classFilter = signal('');
  protected readonly statusFilter = signal<'all' | 'active' | 'inactive'>('all');
  protected readonly pageSize = signal(10);

  protected readonly classGroups = this.data.classGroups;
  protected readonly teachers = this.data.teachers;

  // Selects store ids; these turn the selected id back into its label for the trigger.
  protected readonly classLabel = (value: unknown): string => {
    const id = String(value ?? '');
    if (!id) return 'All Classes';
    return this.classGroups().find((g) => String(g.id) === id)?.className ?? '';
  };

  protected readonly teacherLabel = (value: unknown): string => {
    const id = String(value ?? '');
    const t = id ? this.teachers().find((x) => String(x.id) === id) : undefined;
    return t ? `${t.firstName} ${t.lastName}` : 'Unassigned';
  };

  protected readonly statusLabel = (value: unknown): string =>
    String(value) === 'false' ? 'Inactive' : 'Active';

  protected readonly levelOptions = [
    'Early Childhood',
    'Basic',
    'Secondary',
  ];

  protected readonly filteredSections = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const clsFilter = this.classFilter();
    const stFilter = this.statusFilter();

    return this.data
      .classes()
      .filter((s) => {
        if (clsFilter && String(s.classId) !== clsFilter) {
          return false;
        }
        if (stFilter !== 'all' && s.status !== stFilter) {
          return false;
        }
        if (!q) {
          return true;
        }
        return (
          s.name.toLowerCase().includes(q) ||
          (s.level ?? '').toLowerCase().includes(q) ||
          s.section.toLowerCase().includes(q) ||
          s.room.toLowerCase().includes(q) ||
          s.classTeacher.toLowerCase().includes(q)
        );
      })
      .slice(0, this.pageSize());
  });

  protected readonly classForm = this.fb.nonNullable.group({
    className: ['', [Validators.required, Validators.maxLength(100)]],
    level: [''],
    isActive: ['true'],
    sectionName: ['A'],
    roomNumber: [''],
    classTeacherId: [''],
  });

  protected readonly sectionForm = this.fb.nonNullable.group({
    classId: ['', Validators.required],
    // Only used when editing: the section's own class is renamed in place.
    className: ['', Validators.maxLength(100)],
    sectionName: ['', [Validators.required, Validators.maxLength(50)]],
    roomNumber: [''],
    classTeacherId: [''],
    isActive: ['true'],
  });

  protected openAddClassModal(): void {
    this.formError.set(null);
    this.editingClass.set(null);
    this.classForm.reset({
      className: '',
      level: '',
      isActive: 'true',
      sectionName: 'A',
      roomNumber: '',
      classTeacherId: '',
    });
    this.classModalOpen.set(true);
  }

  protected openEditClassModal(group: AdminClassGroup): void {
    this.formError.set(null);
    this.editingClass.set(group);
    this.classForm.reset({
      className: group.className,
      level: group.level ?? '',
      isActive: group.isActive ? 'true' : 'false',
      sectionName: '',
      roomNumber: '',
      classTeacherId: '',
    });
    this.classModalOpen.set(true);
  }

  protected openAddSectionModal(preselectedClassId?: number): void {
    this.formError.set(null);
    this.editingSection.set(null);
    const defaultClassId =
      preselectedClassId ?? this.classGroups()[0]?.id ?? '';
    this.setClassNameRequired(false);
    this.sectionForm.reset({
      classId: defaultClassId ? String(defaultClassId) : '',
      className: '',
      sectionName: '',
      roomNumber: '',
      classTeacherId: '',
      isActive: 'true',
    });
    this.sectionModalOpen.set(true);
  }

  protected openEditSectionModal(item: AdminSchoolClass): void {
    this.formError.set(null);
    this.editingSection.set(item);
    this.setClassNameRequired(true);
    const group = this.classGroups().find((g) => g.id === item.classId);
    this.sectionForm.reset({
      classId: String(item.classId),
      className: group?.className ?? item.name,
      sectionName: item.section,
      roomNumber: item.roomNumber ?? '',
      classTeacherId: item.classTeacherId ? String(item.classTeacherId) : '',
      isActive: item.isActive ? 'true' : 'false',
    });
    this.sectionModalOpen.set(true);
  }

  private setClassNameRequired(required: boolean): void {
    const control = this.sectionForm.controls.className;
    control.setValidators(
      required ? [Validators.required, Validators.maxLength(100)] : Validators.maxLength(100),
    );
    control.updateValueAndValidity();
  }

  protected closeModals(): void {
    this.classModalOpen.set(false);
    this.sectionModalOpen.set(false);
    this.formError.set(null);
  }

  protected saveClass(): void {
    if (this.classForm.invalid || this.saving()) {
      this.classForm.markAllAsTouched();
      return;
    }

    const raw = this.classForm.getRawValue();
    const editing = this.editingClass();
    this.saving.set(true);
    this.formError.set(null);

    if (editing) {
      this.data
        .updateClass(editing.id, {
          className: raw.className.trim(),
          level: raw.level.trim() || null,
          isActive: raw.isActive === 'true',
        })
        .subscribe({
          next: () => {
            this.saving.set(false);
            this.closeModals();
            this.flash.success('Class updated successfully.');
          },
          error: (err) => {
            this.saving.set(false);
            this.formError.set(err?.error?.message ?? 'Failed to update class.');
          },
        });
      return;
    }

    this.data
      .addClass({
        className: raw.className.trim(),
        level: raw.level.trim() || null,
        isActive: raw.isActive === 'true',
        sectionName: raw.sectionName.trim() || null,
        roomNumber: raw.roomNumber.trim() || null,
        classTeacherId: raw.classTeacherId ? Number(raw.classTeacherId) : null,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModals();
          this.flash.success('Class created successfully.');
        },
        error: (err) => {
          this.saving.set(false);
          this.formError.set(err?.error?.message ?? 'Failed to create class.');
        },
      });
  }

  protected saveSection(): void {
    if (this.sectionForm.invalid || this.saving()) {
      this.sectionForm.markAllAsTouched();
      return;
    }

    const raw = this.sectionForm.getRawValue();
    const editing = this.editingSection();
    this.saving.set(true);
    this.formError.set(null);

    const payload = {
      classId: Number(raw.classId),
      sectionName: raw.sectionName.trim(),
      roomNumber: raw.roomNumber.trim() || null,
      classTeacherId: raw.classTeacherId ? Number(raw.classTeacherId) : null,
      isActive: raw.isActive === 'true',
    };

    if (editing) {
      const group = this.classGroups().find((g) => g.id === editing.classId);
      const newName = raw.className.trim();
      const rename$: Observable<unknown> =
        group && newName && newName !== group.className
          ? this.data.updateClass(group.id, {
              className: newName,
              level: group.level,
              isActive: group.isActive,
            })
          : of(null);

      rename$.pipe(switchMap(() => this.data.updateSection(editing.id, payload))).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModals();
          this.flash.success('Section updated successfully.');
        },
        error: (err) => {
          this.saving.set(false);
          this.formError.set(err?.error?.message ?? 'Failed to update section.');
        },
      });
      return;
    }

    this.data.addSection(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.closeModals();
        this.flash.success('Section added successfully.');
      },
      error: (err) => {
        this.saving.set(false);
        this.formError.set(err?.error?.message ?? 'Failed to add section.');
      },
    });
  }

  protected async deleteClassGroup(group: AdminClassGroup): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete Class',
      message: `Delete "${group.className}" and all of its ${group.sectionsCount} section(s)? This cannot be undone.`,
      confirmText: 'Delete Class',
    });
    if (!ok) {
      return;
    }

    this.data.deleteClass(group.id).subscribe({
      next: () => this.flash.success(`${group.className} deleted.`),
      error: () => this.flash.error('Failed to delete class.'),
    });
  }

  protected async deleteSection(item: AdminSchoolClass): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete Section',
      message: `Delete section "${item.name} - ${item.section}"? This cannot be undone.`,
      confirmText: 'Delete Section',
    });
    if (!ok) {
      return;
    }

    this.data.deleteSection(item.id).subscribe({
      next: () => this.flash.success(`${item.name} - ${item.section} deleted.`),
      error: () => this.flash.error('Failed to delete section.'),
    });
  }

  protected exportCsv(): void {
    const rows = [
      ['Class', 'Level', 'Section', 'Room Number', 'Class Teacher', 'Status'],
      ...this.filteredSections().map((c) => [
        c.name,
        c.level ?? '',
        c.section,
        c.roomNumber ?? '',
        c.classTeacher,
        c.status,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'classes-sections.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  protected printPage(): void {
    if (typeof window !== 'undefined') window.print();
  }
}
