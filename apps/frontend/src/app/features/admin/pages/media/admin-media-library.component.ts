import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideArchive,
  LucideCheck,
  LucideImage,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSend,
  LucideShieldCheck,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import type { BadgeTone } from '../../models/admin.models';
import { AdminMediaAsset } from '../../models/gallery-admin.models';
import { AdminFlashService } from '../../services/admin-flash.service';
import { AdminGalleryService } from '../../services/admin-gallery.service';
import { AdminBadgeComponent } from '../../shared/admin-badge.component';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';
import { AdminPageHeaderComponent } from '../../shared/admin-page-header.component';

@Component({
  selector: 'app-admin-media-library',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    AdminPageHeaderComponent,
    AdminBadgeComponent,
    AdminEmptyStateComponent,
    HlmSelectImports,
    HlmTableImports,
    LucidePlus,
    LucideUpload,
    LucideShieldCheck,
    LucideImage,
    LucideCheck,
    LucideSend,
    LucidePencil,
    LucideArchive,
    LucideRotateCcw,
    LucideX,
  ],
  templateUrl: './admin-media-library.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminMediaLibraryComponent {
  private readonly api = inject(AdminGalleryService);
  private readonly flash = inject(AdminFlashService);

  protected readonly emptyIcon = LucideImage;
  protected readonly loading = signal(true);
  protected readonly busyId = signal<number | null>(null);
  protected readonly assets = signal<AdminMediaAsset[]>([]);
  protected readonly categories = signal<string[]>([]);
  protected readonly currentPage = signal(1);
  protected readonly lastPage = signal(1);

  protected readonly canUpload = signal(false);
  protected readonly canReview = signal(false);
  protected readonly canPublish = signal(false);

  // Upload modal
  protected readonly uploadOpen = signal(false);
  protected readonly uploading = signal(false);
  protected readonly uploadFile = signal<File | null>(null);
  protected readonly uploadTitle = signal('');
  protected readonly uploadAlt = signal('');
  protected readonly uploadCategory = signal('gallery');
  protected readonly uploadCredit = signal('');
  protected readonly uploadDecorative = signal(false);

  // Edit metadata modal
  protected readonly editingAsset = signal<AdminMediaAsset | null>(null);
  protected readonly savingMeta = signal(false);
  protected readonly editTitle = signal('');
  protected readonly editAlt = signal('');
  protected readonly editCategory = signal('');
  protected readonly editCredit = signal('');
  protected readonly editDecorative = signal(false);

  constructor() {
    this.load(1);
  }

  protected load(page = this.currentPage()): void {
    this.loading.set(true);
    this.api.getMediaLibrary(page).subscribe({
      next: (res) => {
        this.assets.set(res.assets.data);
        this.categories.set(res.categories ?? []);
        this.currentPage.set(res.assets.current_page);
        this.lastPage.set(res.assets.last_page);
        this.canUpload.set(res.canUpload);
        this.canReview.set(res.canReview);
        this.canPublish.set(res.canPublish);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.flash.error(this.extractError(err, 'Could not load the Media Library.'));
      },
    });
  }

  protected previewUrl(asset: AdminMediaAsset): string | null {
    if (
      asset.status === 'published' &&
      !asset.archived_at &&
      asset.consent_state !== 'withdrawn' &&
      !asset.consent_withdrawn_at
    ) {
      return this.api.publishedAssetUrl(asset.id);
    }
    return null;
  }

  protected statusTone(asset: AdminMediaAsset): BadgeTone {
    if (asset.archived_at) return 'neutral';
    switch (asset.status) {
      case 'published':
        return 'success';
      case 'review':
        return 'warning';
      default:
        return 'neutral';
    }
  }

  protected consentTone(state: AdminMediaAsset['consent_state']): BadgeTone {
    switch (state) {
      case 'confirmed':
        return 'success';
      case 'withdrawn':
        return 'danger';
      default:
        return 'neutral';
    }
  }

  protected openUpload(): void {
    this.uploadFile.set(null);
    this.uploadTitle.set('');
    this.uploadAlt.set('');
    this.uploadCategory.set('gallery');
    this.uploadCredit.set('');
    this.uploadDecorative.set(false);
    this.uploadOpen.set(true);
  }

  protected onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.uploadFile.set(file);
  }

  protected submitUpload(): void {
    const file = this.uploadFile();
    if (!file) {
      this.flash.error('Please choose an image file first.');
      return;
    }

    const fd = new FormData();
    fd.append('image', file);
    if (this.uploadTitle().trim()) fd.append('title', this.uploadTitle().trim());
    if (this.uploadAlt().trim()) fd.append('default_alt_text', this.uploadAlt().trim());
    if (this.uploadCategory()) fd.append('category', this.uploadCategory());
    if (this.uploadCredit().trim()) fd.append('photographer_credit', this.uploadCredit().trim());
    fd.append('is_decorative', this.uploadDecorative() ? '1' : '0');

    this.uploading.set(true);
    this.api.uploadMedia(fd).subscribe({
      next: (res) => {
        this.uploading.set(false);
        this.uploadOpen.set(false);
        this.flash.success(res.message);
        this.load(1);
      },
      error: (err) => {
        this.uploading.set(false);
        this.flash.error(this.extractError(err, 'Image upload failed.'));
      },
    });
  }

  protected openEdit(asset: AdminMediaAsset): void {
    this.editingAsset.set(asset);
    this.editTitle.set(asset.title ?? '');
    this.editAlt.set(asset.default_alt_text ?? '');
    this.editCategory.set(asset.category ?? '');
    this.editCredit.set(asset.photographer_credit ?? '');
    this.editDecorative.set(asset.is_decorative);
  }

  protected saveEdit(): void {
    const asset = this.editingAsset();
    if (!asset) return;
    this.savingMeta.set(true);
    this.api
      .updateMediaMetadata(asset.id, {
        title: this.editTitle().trim() || null,
        default_alt_text: this.editAlt().trim() || null,
        category: this.editCategory() || null,
        photographer_credit: this.editCredit().trim() || null,
        is_decorative: this.editDecorative(),
      })
      .subscribe({
        next: (res) => {
          this.savingMeta.set(false);
          this.editingAsset.set(null);
          this.flash.success(res.message);
          this.load();
        },
        error: (err) => {
          this.savingMeta.set(false);
          this.flash.error(this.extractError(err, 'Could not update media details.'));
        },
      });
  }

  protected runAction(
    assetId: number,
    action: 'submit' | 'approve' | 'publish' | 'draft' | 'archive' | 'restore',
  ): void {
    this.busyId.set(assetId);
    const req$ = {
      submit: () => this.api.submitMedia(assetId),
      approve: () => this.api.approveMedia(assetId),
      publish: () => this.api.publishMedia(assetId),
      draft: () => this.api.draftMedia(assetId),
      archive: () => this.api.archiveMedia(assetId),
      restore: () => this.api.restoreMedia(assetId),
    }[action]();

    req$.subscribe({
      next: (res) => {
        this.busyId.set(null);
        this.flash.success(res.message);
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.flash.error(this.extractError(err, 'Action could not be completed.'));
      },
    });
  }

  protected setConsent(
    assetId: number,
    state: 'not_required' | 'confirmed' | 'withdrawn',
  ): void {
    this.busyId.set(assetId);
    this.api.setMediaConsent(assetId, state).subscribe({
      next: (res) => {
        this.busyId.set(null);
        this.flash.success(res.message);
        this.load();
      },
      error: (err) => {
        this.busyId.set(null);
        this.flash.error(this.extractError(err, 'Could not update consent state.'));
      },
    });
  }

  private extractError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      const errors = err.error?.errors;
      if (errors && typeof errors === 'object') {
        const flat = Object.values(errors).flat().join(' ');
        if (flat) return flat;
      }
      if (typeof err.error?.message === 'string' && err.error.message) {
        return err.error.message;
      }
    }
    return fallback;
  }
}
