import type { BadgeTone } from '../../models/admin.models';
import type { AssignmentStatus, SubmissionStatus } from '../../models/assignment.models';

/** Labels and badge colours shared by the assignment pages. */

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  draft: 'Draft',
  published: 'Open',
  closed: 'Closed',
};

export function assignmentStatusTone(status: AssignmentStatus): BadgeTone {
  return status === 'published' ? 'success' : status === 'closed' ? 'neutral' : 'warning';
}

export function submissionLabel(status: SubmissionStatus, late: boolean): string {
  if (status === 'graded') return 'Graded';
  if (status === 'submitted') return late ? 'Submitted late' : 'Submitted';
  return 'Not submitted';
}

export function submissionTone(status: SubmissionStatus, late: boolean): BadgeTone {
  if (status === 'graded') return 'info';
  if (status === 'submitted') return late ? 'warning' : 'success';
  return 'neutral';
}

const DUE_FORMAT = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

export function formatDateTime(iso: string | null): string {
  return iso ? DUE_FORMAT.format(new Date(iso)) : '';
}

export function formatMarks(marks: number | null, total: number | null): string {
  if (marks === null) return '';
  return total !== null ? `${marks} / ${total}` : `${marks}`;
}

export function fileSize(bytes: number | null): string {
  if (!bytes) return '';
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
