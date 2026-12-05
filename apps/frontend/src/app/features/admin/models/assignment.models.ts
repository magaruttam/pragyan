export type AssignmentStatus = 'draft' | 'published' | 'closed';

export type SubmissionStatus = 'pending' | 'submitted' | 'graded';

export interface AssignmentFile {
  id: number;
  url: string;
  name: string;
  mimeType: string | null;
  size: number | null;
}

export interface AssignmentCounts {
  students: number;
  submitted: number;
  graded: number;
}

/** A student's own progress, as shown in their list. */
export interface MySubmissionSummary {
  status: SubmissionStatus;
  late: boolean;
  submittedAt: string | null;
  marksObtained: number | null;
}

export interface AssignmentSubmission {
  id: number;
  studentId: number;
  student: string;
  rollNo: string | null;
  status: SubmissionStatus;
  late: boolean;
  answerText: string;
  submittedAt: string | null;
  marksObtained: number | null;
  feedback: string;
  gradedAt: string | null;
  files: AssignmentFile[];
}

export interface Assignment {
  id: number;
  title: string;
  description: string;
  status: AssignmentStatus;
  dueAt: string;
  overdue: boolean;
  totalMarks: number | null;
  publishedAt: string | null;
  classId: number;
  sectionId: number;
  section: string;
  subjectId: number;
  subject: string;
  teacherId: number;
  teacher: string;
  attachments: AssignmentFile[];
  createdAt: string | null;
  /** Teachers and admins only. */
  counts?: AssignmentCounts;
}

export interface AssignmentListItem extends Assignment {
  /** Students only. */
  mySubmission?: MySubmissionSummary;
}

export interface AssignmentDetail extends Assignment {
  /** Students only; null if the account has no student record. */
  mySubmission?: AssignmentSubmission | null;
}

/** A section and subject the user may set work for. */
export interface AssignmentOption {
  sectionId: number;
  section: string;
  subjectId: number;
  subject: string;
  teacherId: number;
  teacher: string;
}

export interface AssignmentFilter {
  sectionId?: number | null;
  subjectId?: number | null;
  status?: AssignmentStatus | null;
}

export interface AssignmentPayload {
  sectionId: number;
  subjectId: number;
  title: string;
  description: string;
  dueAt: string;
  totalMarks: number | null;
  publish: boolean;
  attachments: File[];
  removeAttachmentIds: number[];
}

export interface SubmissionPayload {
  answerText: string;
  files: File[];
  removeFileIds: number[];
}

export interface GradePayload {
  marksObtained: number | null;
  feedback: string;
}
