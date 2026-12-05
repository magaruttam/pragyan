import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideAlertCircle,
  LucideArrowLeft,
  LucideFileText,
  LucidePaperclip,
  LucideSave,
  LucideTrash2,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { HlmTextarea } from '@spartan-ng/helm/textarea';
import { map } from 'rxjs';
import { AdminConfirmService } from '../../services/admin-confirm.service';
import { AdminDataService } from '../../services/admin-data.service';
import { AdminFlashService } from '../../services/admin-flash.service';

@Component({
  selector: 'app-admin-notice-form',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    HlmCardImports,
    HlmButton,
    HlmInput,
    HlmTextarea,
    HlmLabel,
    HlmSeparator,
    HlmAlertImports,
    LucideAlertCircle,
    LucideArrowLeft,
    LucideFileText,
    LucidePaperclip,
    LucideSave,
    LucideTrash2,
    LucideUpload,
    LucideX,
  ],
  templateUrl: './admin-notice-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminNoticeFormComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly data = inject(AdminDataService);
  private readonly flash = inject(AdminFlashService);
  private readonly confirm = inject(AdminConfirmService);

  private readonly noticeIdParam = toSignal(
    this.route.paramMap.pipe(map((p) => (p.get('id') ? Number(p.get('id')) : null))),
    { initialValue: null },
  );

  protected readonly notice = computed(() => {
    const id = this.noticeIdParam();
    if (id === null) return null;
    return this.data.notices().find((n) => n.id === id) ?? null;
  });

  protected readonly isEditing = computed(() => this.noticeIdParam() !== null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedFiles = signal<File[]>([]);
  protected readonly removedAttachmentIds = signal<number[]>([]);

  protected readonly visibleExistingAttachments = computed(() => {
    const removed = new Set(this.removedAttachmentIds());
    return (this.notice()?.attachments ?? []).filter((att) => !removed.has(att.id));
  });

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(180)]],
    content: ['', [Validators.maxLength(30000)]],
  });

  private initializedForId: number | null = null;

  constructor() {
    effect(() => {
      const current = this.notice();
      if (current && this.initializedForId !== current.id) {
        this.initializedForId = current.id;
        this.form.patchValue({
          title: current.title,
          content: current.content ?? '',
        });
      }
    });
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length > 0) {
      this.selectedFiles.update((prev) => [...prev, ...files]);
    }
    input.value = '';
  }

  protected removeSelectedFile(index: number): void {
    this.selectedFiles.update((prev) => prev.filter((_, i) => i !== index));
  }

  protected markExistingRemoved(id: number): void {
    this.removedAttachmentIds.update((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    const raw = this.form.getRawValue();

    this.data
      .saveNotice(this.noticeIdParam(), {
        title: raw.title.trim(),
        content: raw.content.trim(),
        attachments: this.selectedFiles(),
        removeAttachmentIds: this.removedAttachmentIds(),
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.flash.success(this.isEditing() ? 'Notice updated.' : 'Notice created.');
          void this.router.navigate(['/admin/notices']);
        },
        error: (err) => {
          this.saving.set(false);
          const msg =
            err?.error?.message ??
            (err?.error?.errors ? Object.values(err.error.errors).flat().join(' ') : null) ??
            'Failed to save notice.';
          this.error.set(msg);
        },
      });
  }

  protected async remove(): Promise<void> {
    const current = this.notice();
    if (!current || this.saving()) return;

    const ok = await this.confirm.ask({
      title: 'Delete Notice',
      message: `Delete "${current.title}"? This cannot be undone.`,
      confirmText: 'Delete Notice',
    });
    if (!ok) return;

    this.saving.set(true);
    this.data.deleteNotice(current.id).subscribe({
      next: () => {
        this.flash.success('Notice deleted.');
        void this.router.navigate(['/admin/notices']);
      },
      error: () => {
        this.saving.set(false);
        this.error.set('Failed to delete notice.');
      },
    });
  }
}
