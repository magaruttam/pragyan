export interface PublicGalleryPhoto {
  id: number;
  url: string | null;
  alt: string;
  caption: string | null;
  sort_order: number;
}

export interface PublicGalleryCover {
  url: string;
  alt: string;
}

export interface PublicGalleryAlbum {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  event_date: string | null;
  category: string | null;
  category_slug: string | null;
  photos_count: number;
  cover: PublicGalleryCover | null;
  photos?: PublicGalleryPhoto[];
  created_at?: string | null;
}

export interface PaginatedGalleryAlbums {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  data: PublicGalleryAlbum[];
}

export interface PublicGalleryListingResponse {
  albums: PaginatedGalleryAlbums;
  categories: string[];
  activeCategory: string | null;
  isArchive: boolean;
}

export interface PublicGalleryDetailResponse {
  album?: PublicGalleryAlbum;
}
