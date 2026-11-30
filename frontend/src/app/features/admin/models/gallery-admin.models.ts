export interface AdminPaginated<T> {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  data: T[];
}

export interface AdminMediaAsset {
  id: number;
  original_filename: string;
  mime_type: string;
  file_size: number;
  width: number;
  height: number;
  title: string | null;
  description: string | null;
  default_alt_text: string | null;
  photographer_credit: string | null;
  is_decorative: boolean;
  category: string | null;
  status: 'draft' | 'review' | 'published';
  consent_state: 'not_required' | 'confirmed' | 'withdrawn';
  consent_withdrawn_at: string | null;
  archived_at: string | null;
  published_at: string | null;
  attachments_count?: number;
  updated_at: string;
}

export interface AdminMediaLibraryResponse {
  assets: AdminPaginated<AdminMediaAsset>;
  categories: string[];
  publishedUses: Record<number, unknown[]>;
  usageErrors: Record<number, string>;
  canView: boolean;
  canUpload: boolean;
  canReview: boolean;
  canPublish: boolean;
}

export interface AdminGalleryCategory {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
  albums_count?: number;
}

export interface AdminGalleryPhoto {
  id: number;
  album_id: number;
  alt: string;
  caption: string | null;
  image_path: string;
  url: string | null;
  sort_order: number;
}

export interface AdminGalleryAlbum {
  id: number;
  category_id: number | null;
  category?: AdminGalleryCategory | null;
  title: string;
  slug: string;
  description: string | null;
  cover_image_id: number | null;
  cover_url: string | null;
  event_date: string | null;
  is_active: boolean;
  photos_count: number;
  photos?: AdminGalleryPhoto[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AdminGalleryIndexResponse {
  albums: AdminPaginated<AdminGalleryAlbum>;
  categories: AdminGalleryCategory[];
  featuredAlbumId: number;
}

export interface AdminGalleryShowResponse {
  album: AdminGalleryAlbum;
  categories: AdminGalleryCategory[];
}
