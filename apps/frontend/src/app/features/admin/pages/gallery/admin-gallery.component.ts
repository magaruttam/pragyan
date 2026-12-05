import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideFolderPlus,
  LucideImage,
  LucideImages,
  LucidePencil,
  LucidePlus,
  LucideStar,
  LucideTrash2,
  LucideX,
} from '@lucide/angular';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { AdminGalleryAlbum, AdminGalleryCategory } from '../../models/gallery-admin.models';
import { AdminFlashService } from '../../services/admin-flash.service';
import { AdminGalleryService } from '../../services/admin-gallery.service';
import { AdminBadgeComponent } from '../../shared/admin-badge.component';
import { AdminEmptyStateComponent } from '../../shared/admin-empty-state.component';
import { AdminPageHeaderComponent } from '../../shared/admin-page-header.component';

@Component({
  selector: 'app-admin-gallery',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    AdminPageHeaderComponent,
    AdminBadgeComponent,
    AdminEmptyStateComponent,
    HlmSelectImports,
    HlmTableImports,
    LucidePlus,
    LucideFolderPlus,
    LucideImage,
    LucidePencil,
    LucideStar,
    LucideArrowLeft,
    LucideTrash2,
    LucideX,
  ],
  templateUrl: './admin-gallery.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminGalleryComponent {
  private readonly api = inject(AdminGalleryService);
  private readonly flash = inject(AdminFlashService);
  private readonly router = inject(Router);

  protected readonly emptyIcon = LucideImages;
  protected readonly loading = signal(true);
  protected readonly albums = signal<AdminGalleryAlbum[]>([]);
  protected readonly categories = signal<AdminGalleryCategory[]>([]);
  protected readonly featuredAlbumId = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly lastPage = signal(1);

  // Create/edit album form
  protected readonly createOpen = signal(false);
  protected readonly savingAlbum = signal(false);
  protected readonly formTitle = signal('');
  protected readonly formSlug = signal('');
  protected readonly formDescription = signal('');
  protected readonly formCategoryId = signal<number | null>(null);
  protected readonly formEventDate = signal(new Date().toISOString().slice(0, 10));
  protected readonly formIsActive = signal(true);

  // Selected album editor
  protected readonly selectedAlbum = signal<AdminGalleryAlbum | null>(null);
  protected readonly editorMode = signal<'details'>('details');
  protected readonly busy = signal(false);

  // Category modal
  protected readonly categoriesOpen = signal(false);
  protected readonly newCategoryName = signal('');

  constructor() {
    this.loadAlbums(1);
  }

  protected loadAlbums(page = this.currentPage()): void {
    this.loading.set(true);
    this.api.getAlbums(page).subscribe({
      next: (res) => {
        this.albums.set(res.albums.data);
        this.categories.set(res.categories ?? []);
        this.featuredAlbumId.set(res.featuredAlbumId ?? 0);
        this.currentPage.set(res.albums.current_page);
        this.lastPage.set(res.albums.last_page);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.flash.error(this.extractError(err, 'Could not load Gallery albums.'));
      },
    });
  }

  protected openCreate(): void {
    this.formTitle.set('');
    this.formSlug.set('');
    this.formDescription.set('');
    this.formCategoryId.set(null);
    this.formEventDate.set(new Date().toISOString().slice(0, 10));
    this.formIsActive.set(true);
    this.createOpen.set(true);
  }

  protected submitCreate(): void {
    if (!this.formTitle().trim()) {
      this.flash.error('Album title is required.');
      return;
    }

    const fd = this.buildAlbumFormData();
    this.savingAlbum.set(true);
    this.api.createAlbum(fd).subscribe({
      next: (res) => {
        this.savingAlbum.set(false);
        this.createOpen.set(false);
        this.flash.success(res.message);
        void this.router.navigate(['/admin/gallery', res.album.id]);
      },
      error: (err) => {
        this.savingAlbum.set(false);
        this.flash.error(this.extractError(err, 'Could not create album.'));
      },
    });
  }

  protected openEditor(albumId: number, mode: 'details' = 'details'): void {
    this.editorMode.set(mode);
    this.busy.set(true);
    this.api.getAlbum(albumId).subscribe({
      next: (res) => {
        this.selectedAlbum.set(res.album);
        this.categories.set(res.categories ?? []);
        this.formTitle.set(res.album.title);
        this.formSlug.set(res.album.slug);
        this.formDescription.set(res.album.description ?? '');
        this.formCategoryId.set(res.album.category_id);
        this.formEventDate.set(res.album.event_date ?? '');
        this.formIsActive.set(res.album.is_active);
        this.busy.set(false);
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not open album.'));
      },
    });
  }

  protected closeEditor(): void {
    this.selectedAlbum.set(null);
    this.loadAlbums();
  }

  protected saveAlbum(): void {
    const album = this.selectedAlbum();
    if (!album) return;
    if (!this.formTitle().trim()) {
      this.flash.error('Album title is required.');
      return;
    }

    const fd = this.buildAlbumFormData();
    this.savingAlbum.set(true);
    this.api.updateAlbum(album.id, fd).subscribe({
      next: (res) => {
        this.savingAlbum.set(false);
        this.selectedAlbum.set(res.album);
        this.flash.success(res.message);
      },
      error: (err) => {
        this.savingAlbum.set(false);
        this.flash.error(this.extractError(err, 'Could not update album.'));
      },
    });
  }

  protected deleteAlbum(albumId: number): void {
    this.busy.set(true);
    this.api.deleteAlbum(albumId).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.flash.success(res.message);
        if (this.selectedAlbum()?.id === albumId) {
          this.selectedAlbum.set(null);
        }
        this.loadAlbums();
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not delete album.'));
      },
    });
  }

  protected toggleFeature(album: AdminGalleryAlbum): void {
    this.busy.set(true);
    const req$ =
      this.featuredAlbumId() === album.id
        ? this.api.unfeatureAlbum(album.id)
        : this.api.featureAlbum(album.id);

    req$.subscribe({
      next: (res) => {
        this.busy.set(false);
        this.flash.success(res.message);
        this.loadAlbums();
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not update featured album.'));
      },
    });
  }

  protected createCategory(): void {
    const name = this.newCategoryName().trim();
    if (!name) return;
    this.busy.set(true);
    this.api.createCategory({ name }).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.newCategoryName.set('');
        this.flash.success(res.message);
        this.loadAlbums();
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not create category.'));
      },
    });
  }

  protected deleteCategory(categoryId: number): void {
    this.busy.set(true);
    this.api.deleteCategory(categoryId).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.flash.success(res.message);
        this.loadAlbums();
      },
      error: (err) => {
        this.busy.set(false);
        this.flash.error(this.extractError(err, 'Could not delete category.'));
      },
    });
  }

  private buildAlbumFormData(): FormData {
    const fd = new FormData();
    fd.append('title', this.formTitle().trim());
    if (this.formSlug().trim()) fd.append('slug', this.formSlug().trim());
    if (this.formDescription().trim()) fd.append('description', this.formDescription().trim());
    if (this.formCategoryId() !== null) fd.append('category_id', String(this.formCategoryId()));
    if (this.formEventDate()) fd.append('event_date', this.formEventDate());
    fd.append('is_active', this.formIsActive() ? '1' : '0');
    return fd;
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
