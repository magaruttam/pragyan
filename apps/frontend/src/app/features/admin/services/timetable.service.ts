import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type {
  SubjectAllocation,
  SubjectLoad,
  TimetableEntry,
  TimetableEntryPayload,
  TimetableFilter,
  TimetableOptions,
  TimetablePeriod,
  TimetableRoom,
  TimetableTeacherRef,
  TimetableTodayData,
  TimetableVersion,
  TimetableViewData,
} from '../models/timetable.models';

/**
 * HTTP access for the timetable module. Read endpoints work for every role (the server decides
 * what each role may see); the /api/admin/* endpoints are admin-only.
 */
@Injectable({ providedIn: 'root' })
export class TimetableService {
  private readonly http = inject(HttpClient);

  options(): Observable<TimetableOptions> {
    return this.http.get<TimetableOptions>('/api/timetable/options');
  }

  view(filter: TimetableFilter): Observable<TimetableViewData> {
    return this.http.get<TimetableViewData>('/api/timetable', { params: this.params(filter) });
  }

  today(filter: TimetableFilter = {}): Observable<TimetableTodayData> {
    return this.http.get<TimetableTodayData>('/api/timetable/today', {
      params: this.params(filter),
    });
  }

  // Versions
  versions(): Observable<{ timetables: TimetableVersion[]; academicYear: string }> {
    return this.http.get<{ timetables: TimetableVersion[]; academicYear: string }>(
      '/api/admin/timetables',
    );
  }

  createVersion(payload: {
    name: string;
    academicYear?: string;
    copyFromId?: number | null;
  }): Observable<{ timetable: TimetableVersion }> {
    return this.http.post<{ timetable: TimetableVersion }>('/api/admin/timetables', payload);
  }

  updateVersion(
    id: number,
    payload: { name: string; academicYear: string },
  ): Observable<{ timetable: TimetableVersion }> {
    return this.http.put<{ timetable: TimetableVersion }>(`/api/admin/timetables/${id}`, payload);
  }

  deleteVersion(id: number): Observable<unknown> {
    return this.http.delete(`/api/admin/timetables/${id}`);
  }

  setVersionStatus(
    id: number,
    action: 'publish' | 'archive' | 'restore',
  ): Observable<{ timetable: TimetableVersion; message?: string }> {
    return this.http.post<{ timetable: TimetableVersion; message?: string }>(
      `/api/admin/timetables/${id}/${action}`,
      {},
    );
  }

  available(
    timetableId: number,
    query: {
      sectionId: number;
      subjectId: number | null;
      dayOfWeek: number;
      periodId: number;
      entryId?: number | null;
    },
  ): Observable<{ teachers: TimetableTeacherRef[]; rooms: TimetableRoom[] }> {
    return this.http.get<{ teachers: TimetableTeacherRef[]; rooms: TimetableRoom[] }>(
      `/api/admin/timetables/${timetableId}/available`,
      { params: this.params(query) },
    );
  }

  load(
    timetableId: number,
    sectionId: number,
  ): Observable<{ load: SubjectLoad[]; lessonSlots: number }> {
    return this.http.get<{ load: SubjectLoad[]; lessonSlots: number }>(
      `/api/admin/timetables/${timetableId}/load`,
      { params: this.params({ sectionId }) },
    );
  }

  // Entries
  createEntry(payload: TimetableEntryPayload): Observable<{ entry: TimetableEntry }> {
    return this.http.post<{ entry: TimetableEntry }>('/api/admin/timetable-entries', payload);
  }

  updateEntry(id: number, payload: TimetableEntryPayload): Observable<{ entry: TimetableEntry }> {
    const { timetableId: _ignored, ...body } = payload;
    return this.http.put<{ entry: TimetableEntry }>(`/api/admin/timetable-entries/${id}`, body);
  }

  deleteEntry(id: number): Observable<unknown> {
    return this.http.delete(`/api/admin/timetable-entries/${id}`);
  }

  // Bell schedule
  periods(): Observable<{ periods: TimetablePeriod[] }> {
    return this.http.get<{ periods: TimetablePeriod[] }>('/api/admin/periods');
  }

  savePeriod(
    payload: Omit<TimetablePeriod, 'id'>,
    id?: number,
  ): Observable<{ period: TimetablePeriod }> {
    return id
      ? this.http.put<{ period: TimetablePeriod }>(`/api/admin/periods/${id}`, payload)
      : this.http.post<{ period: TimetablePeriod }>('/api/admin/periods', payload);
  }

  deletePeriod(id: number): Observable<unknown> {
    return this.http.delete(`/api/admin/periods/${id}`);
  }

  // Rooms
  rooms(): Observable<{ rooms: TimetableRoom[] }> {
    return this.http.get<{ rooms: TimetableRoom[] }>('/api/admin/rooms');
  }

  saveRoom(
    payload: { name: string; type: string | null },
    id?: number,
  ): Observable<{ room: TimetableRoom }> {
    return id
      ? this.http.put<{ room: TimetableRoom }>(`/api/admin/rooms/${id}`, payload)
      : this.http.post<{ room: TimetableRoom }>('/api/admin/rooms', payload);
  }

  deleteRoom(id: number): Observable<unknown> {
    return this.http.delete(`/api/admin/rooms/${id}`);
  }

  // Subject allocations
  allocations(sectionId?: number | null): Observable<{ allocations: SubjectAllocation[] }> {
    return this.http.get<{ allocations: SubjectAllocation[] }>('/api/admin/subject-allocations', {
      params: this.params({ sectionId }),
    });
  }

  createAllocation(payload: {
    sectionId: number;
    subjectId: number;
    teacherId: number;
    periodsPerWeek: number;
  }): Observable<{ allocation: SubjectAllocation }> {
    return this.http.post<{ allocation: SubjectAllocation }>(
      '/api/admin/subject-allocations',
      payload,
    );
  }

  updateAllocation(
    id: number,
    payload: { teacherId: number; periodsPerWeek: number },
  ): Observable<{ allocation: SubjectAllocation }> {
    return this.http.put<{ allocation: SubjectAllocation }>(
      `/api/admin/subject-allocations/${id}`,
      payload,
    );
  }

  deleteAllocation(id: number): Observable<unknown> {
    return this.http.delete(`/api/admin/subject-allocations/${id}`);
  }

  private params(values: object): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values) as [string, unknown][]) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}

/**
 * First readable message from a Laravel validation/abort response.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const body = (err as { error?: { message?: string; errors?: Record<string, string[]> } })?.error;
  const firstFieldError = body?.errors ? Object.values(body.errors)[0]?.[0] : undefined;
  return firstFieldError ?? body?.message ?? fallback;
}

/**
 * Text for a select trigger: the label of the option whose id matches the (string) value.
 */
export function optionLabel<T extends { id: number }>(
  items: readonly T[] | undefined,
  value: string,
  label: (item: T) => string,
  fallback = '',
): string {
  const item = items?.find((candidate) => String(candidate.id) === value);
  return item ? label(item) : fallback;
}
