import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  AdminGalleryAlbum,
  AdminGalleryCategory,
  AdminGalleryIndexResponse,
  AdminGalleryPhoto,
  AdminGalleryShowResponse,
  AdminMediaLibraryResponse,
} from '../models/gallery-admin.models';

@Injectable({
  providedIn: 'root',
})
export class AdminGalleryService {
  private readonly http = inject(HttpClient);

  publishedAssetUrl(assetId: number): string {
    return `${environment.apiUrl}/api/media/${assetId}`;
  }

  // ---------------------------------------------------------------------------
  // Media Library
  // ---------------------------------------------------------------------------

  getMediaLibrary(page = 1): Observable<AdminMediaLibraryResponse> {
    const params = new HttpParams().set('page', String(page));
    return this.http.get<AdminMediaLibraryResponse>('/api/admin/media/library', { params });
  }

  uploadMedia(formData: FormData): Observable<{ message: string }> {
    return this.http.post<{ message: string }>('/api/admin/media/library', formData);
  }

  updateMediaMetadata(
    assetId: number,
    payload: Record<string, unknown>,
  ): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(
      `/api/admin/media/library/${assetId}/metadata`,
      payload,
    );
  }

  submitMedia(assetId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/submit`, {});
  }

  approveMedia(assetId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/approve`, {});
  }

  publishMedia(assetId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/publish`, {});
  }

  draftMedia(assetId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/draft`, {});
  }

  archiveMedia(assetId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/archive`, {});
  }

  restoreMedia(assetId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/restore`, {});
  }

  setMediaConsent(
    assetId: number,
    consentState: 'not_required' | 'confirmed' | 'withdrawn',
  ): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/media/library/${assetId}/consent`, {
      consent_state: consentState,
    });
  }

  // ---------------------------------------------------------------------------
  // Gallery Categories
  // ---------------------------------------------------------------------------

  getCategories(): Observable<{ categories: AdminGalleryCategory[] }> {
    return this.http.get<{ categories: AdminGalleryCategory[] }>('/api/admin/gallery/categories');
  }

  createCategory(payload: {
    name: string;
    slug?: string | null;
    is_active?: boolean;
  }): Observable<{ message: string; category: AdminGalleryCategory }> {
    return this.http.post<{ message: string; category: AdminGalleryCategory }>(
      '/api/admin/gallery/categories',
      payload,
    );
  }

  updateCategory(
    categoryId: number,
    payload: { name: string; slug?: string | null; is_active?: boolean },
  ): Observable<{ message: string; category: AdminGalleryCategory }> {
    return this.http.put<{ message: string; category: AdminGalleryCategory }>(
      `/api/admin/gallery/categories/${categoryId}`,
      payload,
    );
  }

  deleteCategory(categoryId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`/api/admin/gallery/categories/${categoryId}`);
  }

  // ---------------------------------------------------------------------------
  // Gallery Albums & Photos
  // ---------------------------------------------------------------------------

  getAlbums(page = 1): Observable<AdminGalleryIndexResponse> {
    const params = new HttpParams().set('page', String(page));
    return this.http.get<AdminGalleryIndexResponse>('/api/admin/gallery', { params });
  }

  getAlbum(albumId: number): Observable<AdminGalleryShowResponse> {
    return this.http.get<AdminGalleryShowResponse>(`/api/admin/gallery/${albumId}`);
  }

  createAlbum(formData: FormData): Observable<{ message: string; album: AdminGalleryAlbum }> {
    return this.http.post<{ message: string; album: AdminGalleryAlbum }>(
      '/api/admin/gallery',
      formData,
    );
  }

  updateAlbum(
    albumId: number,
    formData: FormData,
  ): Observable<{ message: string; album: AdminGalleryAlbum }> {
    return this.http.post<{ message: string; album: AdminGalleryAlbum }>(
      `/api/admin/gallery/${albumId}`,
      formData,
    );
  }

  deleteAlbum(albumId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`/api/admin/gallery/${albumId}`);
  }

  addPhotos(
    albumId: number,
    formData: FormData,
  ): Observable<{ message: string; photos: AdminGalleryPhoto[] }> {
    return this.http.post<{ message: string; photos: AdminGalleryPhoto[] }>(
      `/api/admin/gallery/${albumId}/photos`,
      formData,
    );
  }

  updatePhoto(
    albumId: number,
    photoId: number,
    payload: { alt?: string; caption?: string | null },
  ): Observable<{ message: string; photo: AdminGalleryPhoto }> {
    return this.http.patch<{ message: string; photo: AdminGalleryPhoto }>(
      `/api/admin/gallery/${albumId}/photos/${photoId}`,
      payload,
    );
  }

  removePhoto(albumId: number, photoId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(
      `/api/admin/gallery/${albumId}/photos/${photoId}`,
    );
  }

  reorderPhotos(albumId: number, photoIds: number[]): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/gallery/${albumId}/photos/reorder`, {
      photo_ids: photoIds,
    });
  }

  setCover(albumId: number, photoId: number): Observable<{ message: string; album: AdminGalleryAlbum }> {
    return this.http.patch<{ message: string; album: AdminGalleryAlbum }>(
      `/api/admin/gallery/${albumId}/cover/${photoId}`,
      {},
    );
  }

  featureAlbum(albumId: number): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(`/api/admin/gallery/${albumId}/feature`, {});
  }

  unfeatureAlbum(albumId: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`/api/admin/gallery/${albumId}/feature`);
  }
}
