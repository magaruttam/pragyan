/** Shapes returned by the public notice API (`/api/public/notices`). */

export interface PublicNoticeAttachment {
  id: number;
  file_name: string;
  mime_type: string | null;
  file_size: number | null;
  url: string;
}

export interface PublicNotice {
  id: number;
  title: string;
  content: string | null;
  created_at: string;
  attachments?: PublicNoticeAttachment[];
}

export interface PublicNoticePage {
  current_page: number;
  last_page: number;
  data: PublicNotice[];
}

export interface PublicNoticeListResponse {
  notices: PublicNoticePage;
}

export interface PublicNoticeDetailResponse {
  notice: PublicNotice;
}
