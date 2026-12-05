import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import type {
  PublicNotice,
  PublicNoticeDetailResponse,
  PublicNoticeListResponse,
} from '../models/notice.models';
import type { SchoolUpdate } from '../models/school.models';

export interface NoticePage {
  items: SchoolUpdate[];
  page: number;
  hasMore: boolean;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** Official notices published from the admin panel. */
@Injectable({ providedIn: 'root' })
export class NoticeService {
  private readonly http = inject(HttpClient);

  /** One page of notices, newest first (12 per page). */
  getNotices(page = 1): Observable<NoticePage> {
    const params = new HttpParams().set('page', String(page));
    return this.http.get<PublicNoticeListResponse>('/api/public/notices', { params }).pipe(
      map(({ notices }) => ({
        items: notices.data.map(toUpdate),
        page: notices.current_page,
        hasMore: notices.current_page < notices.last_page,
      })),
    );
  }

  getNotice(id: string): Observable<SchoolUpdate> {
    return this.http
      .get<PublicNoticeDetailResponse>(`/api/public/notices/${encodeURIComponent(id)}`)
      .pipe(map(({ notice }) => toUpdate(notice)));
  }
}

function toUpdate(notice: PublicNotice): SchoolUpdate {
  const body = (notice.content ?? '').trim();
  const summary = body.length > 160 ? body.slice(0, 157).trimEnd() + '…' : body;
  const posted = new Date(notice.created_at);

  return {
    kind: 'notices',
    slug: String(notice.id),
    category: 'Notice',
    title: notice.title,
    image: '',
    summary,
    body,
    date: Number.isNaN(posted.getTime()) ? undefined : { gregorian: dateFormat.format(posted) },
    sample: false,
    attachments: (notice.attachments ?? []).map((file) => ({
      name: file.file_name,
      url: file.url,
      size: file.file_size,
    })),
  };
}
