import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import type {
  Assignment,
  AssignmentDetail,
  AssignmentFilter,
  AssignmentListItem,
  AssignmentOption,
  AssignmentPayload,
  AssignmentSubmission,
  GradePayload,
  SubmissionPayload,
} from '../models/assignment.models';

/**
 * HTTP access for assignments. The server decides what each role may see:
 * admin everything, a teacher their own assignments, a student their section's published ones.
 */
@Injectable({ providedIn: 'root' })
export class AssignmentsService {
  private readonly http = inject(HttpClient);

  list(filter: AssignmentFilter = {}): Observable<{ assignments: AssignmentListItem[] }> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filter)) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<{ assignments: AssignmentListItem[] }>('/api/assignments', { params });
  }

  options(): Observable<{ options: AssignmentOption[] }> {
    return this.http.get<{ options: AssignmentOption[] }>('/api/assignments/options');
  }

  get(id: number): Observable<{ assignment: AssignmentDetail }> {
    return this.http.get<{ assignment: AssignmentDetail }>(`/api/assignments/${id}`);
  }

  /** Create (id null) or update. Sent as multipart; updates use POST + _method=PUT so files can travel. */
  save(id: number | null, payload: AssignmentPayload): Observable<{ assignment: Assignment }> {
    const body = new FormData();
    body.append('sectionId', String(payload.sectionId));
    body.append('subjectId', String(payload.subjectId));
    body.append('title', payload.title);
    body.append('description', payload.description);
    body.append('dueAt', payload.dueAt);
    if (payload.totalMarks !== null) {
      body.append('totalMarks', String(payload.totalMarks));
    }
    body.append('publish', payload.publish ? '1' : '0');
    payload.attachments.forEach((file) => body.append('attachments[]', file));
    payload.removeAttachmentIds.forEach((fileId) =>
      body.append('remove_attachment_ids[]', String(fileId)),
    );

    if (id === null) {
      return this.http.post<{ assignment: Assignment }>('/api/assignments', body);
    }
    body.append('_method', 'PUT');
    return this.http.post<{ assignment: Assignment }>(`/api/assignments/${id}`, body);
  }

  remove(id: number): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`/api/assignments/${id}`);
  }

  changeStatus(
    id: number,
    action: 'publish' | 'close' | 'reopen',
  ): Observable<{ assignment: Assignment }> {
    return this.http.post<{ assignment: Assignment }>(`/api/assignments/${id}/${action}`, {});
  }

  submissions(id: number): Observable<{ submissions: AssignmentSubmission[] }> {
    return this.http.get<{ submissions: AssignmentSubmission[] }>(
      `/api/assignments/${id}/submissions`,
    );
  }

  grade(
    id: number,
    submissionId: number,
    payload: GradePayload,
  ): Observable<{ submission: AssignmentSubmission }> {
    return this.http.put<{ submission: AssignmentSubmission }>(
      `/api/assignments/${id}/submissions/${submissionId}`,
      payload,
    );
  }

  /** The signed-in student's own work. */
  submit(id: number, payload: SubmissionPayload): Observable<{ submission: AssignmentSubmission }> {
    const body = new FormData();
    body.append('answerText', payload.answerText);
    payload.files.forEach((file) => body.append('files[]', file));
    payload.removeFileIds.forEach((fileId) => body.append('remove_file_ids[]', String(fileId)));
    return this.http.post<{ submission: AssignmentSubmission }>(
      `/api/assignments/${id}/submission`,
      body,
    );
  }
}
