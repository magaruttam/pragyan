import type { Type } from '@angular/core';

export type AdminRole = 'admin' | 'teacher' | 'student';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  roleLabel: string;
  avatarUrl: string | null;
  /** Machine-readable role; may be missing in sessions stored before it existed. */
  role?: AdminRole | null;
  teacherId?: number | null;
  sectionId?: number | null;
}

export interface AdminMenuItem {
  label: string;
  icon: Type<unknown>;
  route: string;
  badgeKey?: 'helpdesk' | 'complaints';
  /** Roles that see this item. Omitted = admin only. */
  roles?: AdminRole[];
}

export interface AdminMenuSection {
  section: string;
  items: AdminMenuItem[];
}

export type StatTone = 'blue' | 'emerald' | 'sky' | 'amber' | 'rose' | 'indigo' | 'slate';
export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

export interface DashboardStat {
  label: string;
  value: number | string;
  icon: Type<unknown>;
  tone: StatTone;
}

export type StudentStatus = 'active' | 'inactive' | 'transferred' | 'passed_out' | 'suspended';
export type StudentHouse = 'Red' | 'Blue' | 'Green' | 'Yellow';

export interface AdminStudent {
  id: number;
  admNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  dobBs: string;
  languagesSpoken: string;
  address: string;
  classApplied: string;
  rollNo: number;
  academicYear: string;
  status: StudentStatus;
  house: StudentHouse;
  eal: string;
  admissionDate: string;
  previousSchool: string;
  bloodGroup: string;
  emergencyContact: string;
  hobbies: string;
  hasAllergies: boolean;
  photo?: string;
}

export interface AdminClassGroup {
  id: number;
  className: string;
  level: string | null;
  isActive: boolean;
  sectionsCount: number;
}

export interface AdminSchoolClass {
  id: number;
  classId: number;
  name: string;
  level: string | null;
  section: string;
  room: string;
  roomNumber: string | null;
  classTeacher: string;
  classTeacherId: number | null;
  isActive: boolean;
  status: 'active' | 'inactive';
}

export type TeacherStatus = 'active' | 'inactive';

export interface AdminTeacher {
  id: number;
  slug: string;
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  qualification: string;
  specialization: string;
  teacherPositionId?: number | null;
  positionName?: string;
  joiningDate: string;
  profileImage: string;
  bio: string;
  isVisible: boolean;
  status: TeacherStatus;
}

export type PublicationState = 'draft' | 'review' | 'approved' | 'scheduled' | 'published' | 'withdrawn' | 'archived';

export interface AdminNoticeAttachment {
  id: number;
  url: string;
  name: string;
  mimeType?: string | null;
  size?: number | null;
}

export interface AdminNotice {
  id: number;
  title: string;
  content: string;
  attachments?: AdminNoticeAttachment[];
  attachmentUrl: string | null;
  attachmentName: string | null;
  createdAt?: string;
  updatedAt: string;
}

export interface AdminNewsStory {
  id: number;
  title: string;
  slug: string | null;
  category: string;
  summary: string;
  bodyMarkdown: string;
  publicationState: PublicationState;
  revisionNumber: number;
  workflowState: 'draft' | 'review' | 'approved' | 'published';
  isFeatured: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminSchoolSettings {
  schoolName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  logoUrl: string;
  timeZone: string;
  currencySymbol: string;
  academicYear: string;
  primaryColor: string;
  accentColor: string;
}

export interface FlashMessage {
  id: number;
  type: 'success' | 'error' | 'warning' | 'info';
  text: string;
}
