import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideCheck,
  LucideImages,
  LucidePlus,
  LucideTrash2,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { map } from 'rxjs';
import { AdminGalleryAlbum, AdminGalleryPhoto } from '../../models/gallery-admin.models';
import { AdminFlashService } from '../../services/admin-flash.service';
import { AdminGalleryService } from '../../services/admin-gallery.service';
import { AdminBadgeComponent } from '../../shared/admin-badge.component';

@Component({
  selector: 'app-admin-gallery-album-photos',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    AdminBadgeComponent,
    LucideArrowLeft,
    LucideUpload,
    LucidePlus,
    LucideX,
    LucideImages,
    LucideCheck,
    LucideTrash2,
  ],
  templateUrl: './admin-gallery-album-photos.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminGalleryAlbumPhotosComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(AdminGalleryService);
  private readonly flash = inject(AdminFlashService);

  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly uploadOpen = signal(false);
  protected readonly uploading = signal(false);
  protected readonly album = signal<AdminGalleryAlbum | null>(null);

  protected readonly selectedFiles = signal<File[]>([]);
  protected readonly photoAlt = signal('');
  protected readonly photoCaption = signal('');

  constructor() {
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        takeUntilDestroyed(),
      )
      .subscribe((albumId) => {
        if (Number.isInteger(albumId) && albumId > 0) {
          this.loadAlbum(albumId);
        } else {
          this.loading.set(false);
        }
      });
  }

  protected loadAlbum(albumId: number): void {
    this.loading.set(true);
    this.api.getAlbum(albumId).subscribe({
      next: (res) => {
        this.album.set(res.album);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.flash.error(this.extractError(err, 'Could not load album photos.'));
      },
    });
  }

  protected isCover(photo: AdminGalleryPhoto, index: number): boolean {
    const current = this.album();
    if (!current) return false;
    if (current.cover_image_id !== null) {
      return current.cover_image_id === photo.id;
    }
    return index === 0;
  }

  protected openUpload(): void {
    this.selectedFiles.set([]);
    this.photoAlt.set('');
    this.photoCaption.set('');
    this.uploadOpen.set(true);
  }

  protected onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles.set(input.files ? Array.from(input.files) : []);
  }

  protected uploadPhotos(): void {
    const current = this.album();
    const files = this.selectedFiles();
    if (!current || files.length === 0) {
      this.flash.error('Please select one or more image files.');
      return;
    }

    const fd = new FormData();
    for (const file of files) {
      fd.append('images[]', file);
    }
    if (this.photoAlt().trim()) fd.append('alt', this.photoAlt().trim());
    if (this.photoCaption().trim()) fd.append('caption', this.photoCaption().trim());

    this.uploading.set(true);
    this.api.addPhotos(current.id, fd).subscribe({
      next: (res) => {
        this.uploading.set(false);
        this.uploadOpen.set(false);
        this.selectedFiles.set([]);
        this.photoAlt.set('');
        this.photoCaption.set('');
        this.flash.success(res.message);
        this.loadAlbum(current.id);
      },
      error: (err) => {
        this.uploading.set(false);
        this.flash.error(this.extractError(err, 'Could not upload photos.'));
      },
    });
  }

  protected setAsCover(photo: AdminGalleryPhoto): void {
    const current = this.album();
    if (!current) return;

    this.busy.set(true);
    this.api.setCover(current.id, photo.id).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.album.set(res.album);
        this.flash.success(res.message);
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not set cover image.'));
      },
    });
  }

  protected movePhoto(index: number, direction: -1 | 1): void {
    const current = this.album();
    const photos = current?.photos ?? [];
    const target = index + direction;
    if (!current || target < 0 || target >= photos.length) return;

    const reordered = [...photos];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);

    this.busy.set(true);
    this.api.reorderPhotos(current.id, reordered.map((p) => p.id)).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.flash.success(res.message);
        this.loadAlbum(current.id);
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not reorder photos.'));
      },
    });
  }

  protected removePhoto(photo: AdminGalleryPhoto): void {
    const current = this.album();
    if (!current) return;

    this.busy.set(true);
    this.api.removePhoto(current.id, photo.id).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.flash.success(res.message);
        this.loadAlbum(current.id);
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not remove photo.'));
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
