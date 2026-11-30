import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PublicGalleryDetailResponse,
  PublicGalleryListingResponse,
} from '../models/gallery.models';

@Injectable({
  providedIn: 'root',
})
export class GalleryService {
  private readonly http = inject(HttpClient);

  getAlbums(page = 1, category?: string | null): Observable<PublicGalleryListingResponse> {
    let params = new HttpParams().set('page', String(page));
    const trimmed = category?.trim();
    if (trimmed) {
      params = params.set('category', trimmed);
    }

    return this.http.get<PublicGalleryListingResponse>('/api/public/gallery', { params });
  }

  getAlbumBySlug(slug: string): Observable<PublicGalleryDetailResponse> {
    return this.http.get<PublicGalleryDetailResponse>(
      `/api/public/gallery/${encodeURIComponent(slug)}`,
    );
  }
}
