export type TimetableStatus = 'draft' | 'published' | 'archived';
export type PeriodType = 'lesson' | 'break' | 'assembly';
export type TimetableViewType = 'section' | 'teacher';

export interface TimetableDay {
  value: number;
  label: string;
  short: string;
}

export interface TimetablePeriod {
  id: number;
  name: string;
  start: string;
  end: string;
  type: PeriodType;
  sortOrder: number;
}

export interface TimetableVersion {
  id: number;
  name: string;
  academicYear: string;
  status: TimetableStatus;
  entriesCount?: number;
  updatedAt?: string | null;
}

export interface TimetableSubjectRef {
  id: number;
  name: string;
  code: string;
  colorIndex: number;
}

export interface TimetableTeacherRef {
  id: number;
  name: string;
  shortName: string;
}

export interface TimetableEntry {
  id: number;
  day: number;
  period: TimetablePeriod;
  subject: TimetableSubjectRef;
  teacher: TimetableTeacherRef;
  section: { id: number; label: string };
  room: { id: number; name: string } | null;
}

export interface TimetableViewData {
  timetable: TimetableVersion | null;
  days: TimetableDay[];
  periods: TimetablePeriod[];
  view:
    | { type: 'section'; section: { id: number; label: string } }
    | { type: 'teacher'; teacher: TimetableTeacherRef };
  entries: TimetableEntry[];
  summary?: { totalPeriods: number; lessonSlots: number; freePeriods: number };
}

export interface TimetableTodaySlot {
  period: TimetablePeriod;
  entry: TimetableEntry | null;
}

export interface TimetableTodayData {
  timetable: TimetableVersion | null;
  view: TimetableViewData['view'];
  date: string;
  now: string;
  day: { value: number; label: string };
  isSchoolDay: boolean;
  currentPeriodId: number | null;
  nextPeriodId: number | null;
  slots: TimetableTodaySlot[];
}

/** A class section; classId/className group sections by grade (e.g. Class 8 → 8-A, 8-B). */
export interface TimetableSectionOption {
  id: number;
  label: string;
  classId: number;
  className: string;
}

export interface TimetableOptions {
  role: 'admin' | 'teacher' | 'student' | null;
  teacherId: number | null;
  sectionId: number | null;
  days: TimetableDay[];
  sections: TimetableSectionOption[];
  teachers: TimetableTeacherRef[];
  timetables: TimetableVersion[];
  subjects: TimetableSubjectRef[];
  rooms: TimetableRoom[];
  academicYear: string;
}

export interface TimetableRoom {
  id: number;
  name: string;
  type: string | null;
}

export interface SubjectAllocation {
  id: number;
  sectionId: number;
  section: string;
  subjectId: number;
  subject: string;
  colorIndex: number;
  teacherId: number;
  teacher: string;
  periodsPerWeek: number;
}

export interface SubjectLoad {
  subjectId: number;
  subject: string;
  colorIndex: number;
  teacher: string;
  allocated: number;
  scheduled: number;
  status: 'under' | 'ok' | 'over';
}

export interface TimetableFilter {
  sectionId?: number | null;
  teacherId?: number | null;
  timetableId?: number | null;
}

export interface TimetableEntryPayload {
  timetableId?: number;
  sectionId: number;
  dayOfWeek: number;
  periodId: number;
  subjectId: number;
  teacherId: number;
  roomId: number | null;
}

export interface TimetableCellClick {
  day: TimetableDay;
  period: TimetablePeriod;
  entry: TimetableEntry | null;
}
