import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal, Type } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  LucideAward,
  LucideBadgeCheck,
  LucideBanknote,
  LucideBook,
  LucideBookCopy,
  LucideBookOpen,
  LucideBox,
  LucideBoxes,
  LucideBriefcase,
  LucideCalendar,
  LucideCalendarDays,
  LucideClipboardCheck,
  LucideFileText,
  LucideFolderOpen,
  LucideGauge,
  LucideGlobe,
  LucideGraduationCap,
  LucideHeadset,
  LucideImage,
  LucideImages,
  LucideInfo,
  LucideLandmark,
  LucideLayers,
  LucideMapPin,
  LucideMegaphone,
  LucideMessageSquare,
  LucideNewspaper,
  LucideNotebookPen,
  LucidePenSquare,
  LucideRepeat,
  LucideSettings,
  LucideShieldAlert,
  LucideShieldCheck,
  LucideSlidersHorizontal,
  LucideTicket,
  LucideTrophy,
  LucideUserCheck,
  LucideUserCircle,
  LucideUserPlus,
  LucideUsers,
  LucideWallet,
} from '@lucide/angular';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import type {
  AdminClassGroup,
  AdminMenuSection,
  AdminNewsStory,
  AdminNotice,
  AdminSchoolClass,
  AdminSchoolSettings,
  AdminStudent,
  AdminTeacher,
  DashboardStat,
  StatTone,
  StudentStatus,
} from '../models/admin.models';

interface DashboardApiStat {
  label: string;
  value: number | string;
  icon: string;
  tone: StatTone;
}

interface DashboardApiResponse {
  academicYear: string;
  stats: DashboardApiStat[];
  badges: { helpdesk: number; complaints: number };
}

const ICON_MAP: Record<string, Type<unknown>> = {
  'graduation-cap': LucideGraduationCap,
  'user-plus': LucideUserPlus,
  'shield-alert': LucideShieldAlert,
  wallet: LucideWallet,
  users: LucideUsers,
  layers: LucideLayers,
};

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private readonly http = inject(HttpClient);

  readonly menuSections: AdminMenuSection[] = [
    {
      section: 'Overview',
      items: [{ label: 'Dashboard', icon: LucideGauge, route: '/admin/dashboard' }],
    },
    {
      section: 'Records',
      items: [
        { label: 'Students', icon: LucideGraduationCap, route: '/admin/students' },
        { label: 'Admission Inquiries', icon: LucideUserPlus, route: '/admin/admission-inquiries' },
        { label: 'Classes & Sections', icon: LucideLayers, route: '/admin/classes' },
        { label: 'Assets', icon: LucideBox, route: '/admin/assets' },
        { label: 'Stock / Inventory', icon: LucideBoxes, route: '/admin/inventory' },
        { label: 'Subjects', icon: LucideBook, route: '/admin/subjects' },
        { label: 'Teachers', icon: LucideBriefcase, route: '/admin/teachers' },
        { label: 'Substitutes', icon: LucideRepeat, route: '/admin/substitutes' },
      ],
    },
    {
      section: 'Library',
      items: [
        { label: 'Books Catalog', icon: LucideBookCopy, route: '/admin/library/books' },
        { label: 'Issue / Return', icon: LucideBookOpen, route: '/admin/library/circulation' },
      ],
    },
    {
      section: 'Daily',
      items: [
        { label: 'Timetable', icon: LucideCalendar, route: '/admin/timetable' },
        { label: 'Attendance', icon: LucideUserCheck, route: '/admin/attendance' },
        { label: 'School Notices', icon: LucideMegaphone, route: '/admin/notices' },
        { label: 'PTM', icon: LucideUsers, route: '/admin/ptm' },
        { label: 'Calendar', icon: LucideCalendarDays, route: '/admin/calendar' },
        { label: 'Lesson Planning', icon: LucidePenSquare, route: '/admin/lesson-plans' },
        { label: 'Teaching Logbook', icon: LucideNotebookPen, route: '/admin/teaching-logs' },
      ],
    },
    {
      section: 'Academic',
      items: [
        { label: 'Exams', icon: LucideClipboardCheck, route: '/admin/exams' },
        { label: 'Results / Marks', icon: LucideAward, route: '/admin/results' },
        { label: 'Hall Tickets', icon: LucideTicket, route: '/admin/hall-tickets' },
        { label: 'Discipline', icon: LucideShieldCheck, route: '/admin/discipline' },
        { label: 'Conduct', icon: LucideBadgeCheck, route: '/admin/conduct' },
        { label: 'Activities', icon: LucideTrophy, route: '/admin/activities' },
      ],
    },
    {
      section: 'Finance',
      items: [
        { label: 'Fees Collection', icon: LucideWallet, route: '/admin/fees' },
        { label: 'Fee Structure', icon: LucideSlidersHorizontal, route: '/admin/fee-structure' },
        { label: 'Payroll / Salary', icon: LucideBanknote, route: '/admin/payroll' },
        { label: 'Daily Accounts', icon: LucideLandmark, route: '/admin/accounts' },
      ],
    },
    {
      section: 'Support',
      items: [
        {
          label: 'Helpdesk',
          icon: LucideHeadset,
          route: '/admin/helpdesk',
          badgeKey: 'helpdesk',
        },
        {
          label: 'Complaints',
          icon: LucideMessageSquare,
          route: '/admin/complaints',
          badgeKey: 'complaints',
        },
        { label: 'Documents', icon: LucideFolderOpen, route: '/admin/documents' },
        { label: 'Notice Board', icon: LucideNewspaper, route: '/notices' },
      ],
    },
    {
      section: 'Administration',
      items: [
        { label: 'Users / Staff', icon: LucideUsers, route: '/admin/users' },
        { label: 'School Settings', icon: LucideSettings, route: '/admin/settings' },
        { label: 'Website Content', icon: LucideGlobe, route: '/admin/settings/website' },
        { label: 'Hero Slides', icon: LucideImage, route: '/admin/hero-slides' },
        { label: 'Admissions', icon: LucideMegaphone, route: '/admin/public-admissions' },
        { label: 'Media Library', icon: LucideImages, route: '/admin/media' },
        { label: 'News', icon: LucideNewspaper, route: '/admin/news' },
        { label: 'Gallery', icon: LucideImages, route: '/admin/gallery' },
        { label: 'Pages', icon: LucideFileText, route: '/admin/public-pages' },
      ],
    },
    {
      section: 'Account',
      items: [
        { label: 'My Account', icon: LucideUserCircle, route: '/admin/profile' },
        { label: 'About App', icon: LucideInfo, route: '/admin/about' },
      ],
    },
  ];

  readonly sidebarBadges = signal<{ helpdesk: number; complaints: number }>({
    helpdesk: 0,
    complaints: 0,
  });

  readonly classOptions = signal<string[]>([
    'Nursery',
    'LKG',
    'UKG',
    'Class 1',
    'Class 2',
    'Class 3',
    'Class 4',
    'Class 5',
    'Class 6',
    'Class 7',
    'Class 8',
  ]);

  readonly academicYears = signal<string[]>(['2082-2083', '2081-2082', '2080-2081']);

  private readonly studentsSubject = new BehaviorSubject<AdminStudent[]>([]);
  readonly students = toSignal(this.studentsSubject.asObservable(), { initialValue: [] });

  private readonly classGroupsSubject = new BehaviorSubject<AdminClassGroup[]>([]);
  readonly classGroups = toSignal(this.classGroupsSubject.asObservable(), { initialValue: [] });

  private readonly classesSubject = new BehaviorSubject<AdminSchoolClass[]>([]);
  readonly classes = toSignal(this.classesSubject.asObservable(), { initialValue: [] });

  private readonly teachersSubject = new BehaviorSubject<AdminTeacher[]>([]);
  readonly teachers = toSignal(this.teachersSubject.asObservable(), { initialValue: [] });
  readonly teacherPositions = signal<{ id: number; name: string }[]>([]);

  private readonly noticesSubject = new BehaviorSubject<AdminNotice[]>([]);
  readonly notices = toSignal(this.noticesSubject.asObservable(), { initialValue: [] });

  private readonly newsSubject = new BehaviorSubject<AdminNewsStory[]>([]);
  readonly newsStories = toSignal(this.newsSubject.asObservable(), { initialValue: [] });

  readonly settings = signal<AdminSchoolSettings>({
    schoolName: 'Pragyan Pathashala',
    tagline: 'Learn. Grow. Succeed.',
    address: 'Latikoili, Birendranagar-9, Surkhet, Karnali Province, Nepal',
    phone: '+977 83-520100',
    email: 'info@pragyanpathashala.edu.np',
    website: 'https://www.pragyanpathashala.edu.np',
    logoUrl: '',
    timeZone: 'Asia/Kathmandu',
    currencySymbol: 'रू',
    academicYear: '2082-2083',
    primaryColor: '#0f2248',
    accentColor: '#16a34a',
  });

  private readonly apiStatsSignal = signal<DashboardStat[] | null>(null);

  readonly dashboardStats = computed<DashboardStat[]>(() => {
    const apiStats = this.apiStatsSignal();
    if (apiStats) return apiStats;
    return [
      {
        label: 'Total students',
        value: this.students().length,
        icon: LucideGraduationCap,
        tone: 'emerald',
      },
      {
        label: 'System users',
        value: this.teachers().length,
        icon: LucideUsers,
        tone: 'indigo',
      },
      {
        label: 'Classes & sections',
        value: this.classes().length,
        icon: LucideLayers,
        tone: 'slate',
      },
    ];
  });

  loadAll(): void {
    this.loadDashboard();
    this.loadStudents();
    this.loadClasses();
    this.loadTeachers();
    this.loadNotices();
    this.loadNews();
    this.loadSettings();
  }

  loadDashboard(): void {
    this.http.get<DashboardApiResponse>('/api/admin/dashboard').subscribe({
      next: (res) => {
        this.sidebarBadges.set(res.badges);
        this.apiStatsSignal.set(
          res.stats.map((s) => ({
            label: s.label,
            value: s.value,
            icon: ICON_MAP[s.icon] ?? LucideLayers,
            tone: s.tone,
          })),
        );
      },
    });
  }

  readonly studentsLoading = signal(false);

  loadStudents(academicYear?: string): void {
    this.studentsLoading.set(true);
    const params = academicYear ? { academic_year: academicYear } : undefined;
    this.http
      .get<{
        students: AdminStudent[];
        classes: string[];
        academicYears: string[];
      }>('/api/admin/students', { params })
      .subscribe({
        next: (res) => {
          this.studentsSubject.next(res.students);
          if (res.classes.length) this.classOptions.set(res.classes);
          if (res.academicYears.length) this.academicYears.set(res.academicYears);
          this.studentsLoading.set(false);
        },
        error: () => {
          this.studentsLoading.set(false);
        },
      });
  }

  loadClasses(): void {
    this.http
      .get<{ classGroups?: AdminClassGroup[]; classes: AdminSchoolClass[] }>('/api/admin/classes')
      .subscribe({
        next: (res) => {
          this.classGroupsSubject.next(res.classGroups ?? []);
          this.classesSubject.next(res.classes ?? []);
        },
      });
  }

  loadTeachers(): void {
    this.http
      .get<{ teachers: AdminTeacher[]; positions?: { id: number; name: string }[] }>(
        '/api/admin/teachers',
      )
      .subscribe({
        next: (res) => {
          this.teachersSubject.next(res.teachers);
          if (res.positions) {
            this.teacherPositions.set(res.positions);
          }
        },
      });
  }

  getTeacher(id: number): Observable<{ teacher: AdminTeacher }> {
    return this.http.get<{ teacher: AdminTeacher }>(`/api/admin/teachers/${id}`);
  }

  deleteTeacher(id: number): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`/api/admin/teachers/${id}`).pipe(
      tap(() => {
        this.teachersSubject.next(this.teachersSubject.value.filter((t) => t.id !== id));
        this.loadDashboard();
      }),
    );
  }

  loadNotices(): void {
    this.http.get<{ notices: AdminNotice[] }>('/api/admin/notices').subscribe({
      next: (res) => this.noticesSubject.next(res.notices),
    });
  }

  loadNews(): void {
    this.http.get<{ stories: AdminNewsStory[] }>('/api/admin/news').subscribe({
      next: (res) => this.newsSubject.next(res.stories),
    });
  }

  loadSettings(): void {
    this.http.get<{ settings: AdminSchoolSettings }>('/api/admin/settings').subscribe({
      next: (res) => this.settings.set(res.settings),
    });
  }

  getStudent(id: number): Observable<{ student: AdminStudent }> {
    return this.http.get<{ student: AdminStudent }>(`/api/admin/students/${id}`);
  }

  // --- Student Mutations ---
  addStudent(
    payload: Omit<AdminStudent, 'id' | 'admNumber'> & { photoFile?: File | null },
  ): Observable<{ student: AdminStudent }> {
    const body = payload.photoFile
      ? this.toStudentFormData(payload)
      : this.toSnakeStudent(payload);

    return this.http
      .post<{ student: AdminStudent }>('/api/admin/students', body)
      .pipe(
        tap((res) => {
          this.studentsSubject.next([res.student, ...this.studentsSubject.value]);
          this.loadDashboard();
        }),
      );
  }

  updateStudent(
    id: number,
    payload: Partial<AdminStudent> & { photoFile?: File | null; removePhoto?: boolean },
  ): Observable<{ student: AdminStudent }> {
    const useMultipart = Boolean(payload.photoFile || payload.removePhoto);
    const request$ = useMultipart
      ? this.http.post<{ student: AdminStudent }>(
          `/api/admin/students/${id}`,
          this.toStudentFormData(payload, true),
        )
      : this.http.put<{ student: AdminStudent }>(
          `/api/admin/students/${id}`,
          this.toSnakeStudent(payload),
        );

    return request$.pipe(
      tap((res) => {
        this.studentsSubject.next(
          this.studentsSubject.value.map((s) => (s.id === id ? res.student : s)),
        );
      }),
    );
  }

  updateStudentStatus(id: number, status: StudentStatus): Observable<{ student: AdminStudent }> {
    return this.http
      .patch<{ student: AdminStudent }>(`/api/admin/students/${id}/status`, { status })
      .pipe(
        tap((res) => {
          this.studentsSubject.next(
            this.studentsSubject.value.map((s) => (s.id === id ? res.student : s)),
          );
        }),
      );
  }

  deleteStudent(id: number): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`/api/admin/students/${id}`).pipe(
      tap(() => {
        this.studentsSubject.next(this.studentsSubject.value.filter((s) => s.id !== id));
        this.loadDashboard();
      }),
    );
  }

  // --- Class Mutations ---
  addClass(payload: {
    className: string;
    level?: string | null;
    isActive: boolean;
    sectionName?: string | null;
    roomNumber?: string | null;
    classTeacherId?: number | null;
  }): Observable<{ classGroup: AdminClassGroup; schoolClass: AdminSchoolClass | null }> {
    return this.http
      .post<{ classGroup: AdminClassGroup; schoolClass: AdminSchoolClass | null }>(
        '/api/admin/classes',
        payload,
      )
      .pipe(
        tap(() => {
          this.loadClasses();
          this.loadDashboard();
        }),
      );
  }

  updateClass(
    classId: number,
    payload: { className: string; level?: string | null; isActive: boolean },
  ): Observable<{ classGroup: AdminClassGroup }> {
    return this.http
      .put<{ classGroup: AdminClassGroup }>(`/api/admin/classes/${classId}`, payload)
      .pipe(
        tap(() => {
          this.loadClasses();
        }),
      );
  }

  deleteClass(classId: number): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`/api/admin/classes/${classId}`).pipe(
      tap(() => {
        this.loadClasses();
        this.loadDashboard();
      }),
    );
  }

  addSection(payload: {
    classId: number;
    sectionName: string;
    roomNumber?: string | null;
    classTeacherId?: number | null;
    isActive: boolean;
  }): Observable<{ section: AdminSchoolClass }> {
    return this.http.post<{ section: AdminSchoolClass }>('/api/admin/sections', payload).pipe(
      tap(() => {
        this.loadClasses();
      }),
    );
  }

  updateSection(
    sectionId: number,
    payload: {
      classId: number;
      sectionName: string;
      roomNumber?: string | null;
      classTeacherId?: number | null;
      isActive: boolean;
    },
  ): Observable<{ section: AdminSchoolClass }> {
    return this.http
      .put<{ section: AdminSchoolClass }>(`/api/admin/sections/${sectionId}`, payload)
      .pipe(
        tap(() => {
          this.loadClasses();
        }),
      );
  }

  deleteSection(sectionId: number): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`/api/admin/sections/${sectionId}`).pipe(
      tap(() => {
        this.loadClasses();
      }),
    );
  }

  // --- Teacher Mutations ---
  private toTeacherFormData(
    payload: Partial<AdminTeacher> & {
      profileImageFile?: File | null;
      removeProfileImage?: boolean;
    },
    isUpdate = false,
  ): FormData {
    const form = new FormData();
    if (isUpdate) {
      form.append('_method', 'PUT');
    }
    if (payload.slug) form.append('slug', payload.slug);
    if (payload.firstName !== undefined) form.append('first_name', payload.firstName);
    if (payload.middleName) form.append('middle_name', payload.middleName);
    if (payload.lastName !== undefined) form.append('last_name', payload.lastName);
    if (payload.gender) form.append('gender', payload.gender);
    if (payload.phone) form.append('phone', payload.phone);
    if (payload.email) form.append('email', payload.email);
    if (payload.address) form.append('address', payload.address);
    if (payload.qualification) form.append('qualification', payload.qualification);
    if (payload.specialization) form.append('specialization', payload.specialization);
    if (payload.teacherPositionId !== undefined) {
      form.append(
        'teacher_position_id',
        payload.teacherPositionId ? String(payload.teacherPositionId) : '',
      );
    }
    if (payload.joiningDate) form.append('joining_date', payload.joiningDate);
    if (payload.bio) form.append('bio', payload.bio);
    form.append('is_visible', payload.isVisible === false ? '0' : '1');
    if (payload.status !== undefined) form.append('status', payload.status);

    if (payload.profileImageFile) {
      form.append('profile_image', payload.profileImageFile);
    } else if (payload.removeProfileImage) {
      form.append('remove_profile_image', '1');
    }

    return form;
  }

  addTeacher(
    payload: Omit<AdminTeacher, 'id' | 'fullName'> & { profileImageFile?: File | null },
  ) {
    return this.http
      .post<{ teacher: AdminTeacher }>('/api/admin/teachers', this.toTeacherFormData(payload))
      .pipe(
        tap((res) => {
          this.teachersSubject.next([res.teacher, ...this.teachersSubject.value]);
          this.loadDashboard();
        }),
      );
  }

  updateTeacher(
    id: number,
    payload: Partial<AdminTeacher> & {
      profileImageFile?: File | null;
      removeProfileImage?: boolean;
    },
  ) {
    return this.http
      .post<{ teacher: AdminTeacher }>(
        `/api/admin/teachers/${id}`,
        this.toTeacherFormData(payload, true),
      )
      .pipe(
        tap((res) => {
          this.teachersSubject.next(
            this.teachersSubject.value.map((t) => (t.id === id ? res.teacher : t)),
          );
        }),
      );
  }

  // --- Notice Mutations ---
  saveNotice(
    id: number | null,
    payload: Pick<
      AdminNotice,
      'title' | 'slug' | 'content' | 'date' | 'audience' | 'priority' | 'isUrgent' | 'scheduledFor'
    >,
  ): AdminNotice {
    const body = {
      title: payload.title,
      slug: payload.slug,
      content: payload.content,
      date: payload.date,
      audience: payload.audience,
      priority: payload.priority,
      is_urgent: payload.isUrgent,
    };

    if (id === null) {
      this.http.post<{ notice: AdminNotice }>('/api/admin/notices', body).subscribe({
        next: (res) => this.noticesSubject.next([res.notice, ...this.noticesSubject.value]),
      });
      return {
        ...payload,
        id: 0,
        publicationState: 'draft',
        revisionNumber: 1,
        workflowState: 'draft',
        publishedAt: null,
        updatedAt: new Date().toISOString(),
      };
    }

    this.http.put<{ notice: AdminNotice }>(`/api/admin/notices/${id}`, body).subscribe({
      next: (res) => {
        this.noticesSubject.next(
          this.noticesSubject.value.map((n) => (n.id === id ? res.notice : n)),
        );
      },
    });
    return this.noticesSubject.value.find((n) => n.id === id)!;
  }

  transitionNotice(
    id: number,
    action: 'submit' | 'approve' | 'publish' | 'withdraw' | 'archive' | 'restore',
  ): void {
    this.http
      .patch<{ notice: AdminNotice }>(`/api/admin/notices/${id}/transition`, { action })
      .subscribe({
        next: (res) => {
          this.noticesSubject.next(
            this.noticesSubject.value.map((n) => (n.id === id ? res.notice : n)),
          );
        },
      });
  }

  // --- News Mutations ---
  saveNews(
    id: number | null,
    payload: Pick<AdminNewsStory, 'title' | 'slug' | 'category' | 'summary' | 'bodyMarkdown'>,
  ): AdminNewsStory {
    const body = {
      title: payload.title,
      slug: payload.slug,
      category: payload.category,
      summary: payload.summary,
      body_markdown: payload.bodyMarkdown,
    };

    if (id === null) {
      this.http.post<{ story: AdminNewsStory }>('/api/admin/news', body).subscribe({
        next: (res) => this.newsSubject.next([res.story, ...this.newsSubject.value]),
      });
      return {
        ...payload,
        id: 0,
        publicationState: 'draft',
        revisionNumber: 1,
        workflowState: 'draft',
        isFeatured: false,
        publishedAt: null,
        updatedAt: new Date().toISOString(),
      };
    }

    this.http.put<{ story: AdminNewsStory }>(`/api/admin/news/${id}`, body).subscribe({
      next: (res) => {
        this.newsSubject.next(
          this.newsSubject.value.map((s) => (s.id === id ? res.story : s)),
        );
      },
    });
    return this.newsSubject.value.find((s) => s.id === id)!;
  }

  transitionNews(
    id: number,
    action: 'submit' | 'approve' | 'publish' | 'withdraw' | 'archive' | 'restore',
  ): void {
    this.http
      .patch<{ story: AdminNewsStory }>(`/api/admin/news/${id}/transition`, { action })
      .subscribe({
        next: (res) => {
          this.newsSubject.next(
            this.newsSubject.value.map((s) => (s.id === id ? res.story : s)),
          );
        },
      });
  }

  setFeaturedNews(id: number | null): void {
    const req$ =
      id !== null
        ? this.http.patch(`/api/admin/news/${id}/feature`, {})
        : this.http.delete('/api/admin/news/feature');

    req$.subscribe({
      next: () => {
        this.newsSubject.next(
          this.newsSubject.value.map((s) => ({
            ...s,
            isFeatured: id !== null && s.id === id,
          })),
        );
      },
    });
  }

  // --- Settings ---
  updateSettings(next: AdminSchoolSettings): void {
    this.http.put<{ settings: AdminSchoolSettings }>('/api/admin/settings', next).subscribe({
      next: (res) => this.settings.set(res.settings),
    });
  }

  private toSnakeStudent(p: Partial<AdminStudent>): Record<string, unknown> {
    return {
      first_name: p.firstName,
      last_name: p.lastName,
      email: p.email?.trim() || null,
      gender: p.gender,
      dob: p.dob,
      dob_bs: p.dobBs || null,
      languages_spoken: p.languagesSpoken || null,
      address: p.address || null,
      class_applied: p.classApplied,
      roll_no: p.rollNo ?? 1,
      academic_year: p.academicYear,
      status: p.status ?? 'active',
      house: p.house,
      eal: p.eal,
      admission_date: p.admissionDate || null,
      previous_school: p.previousSchool || null,
      blood_group: p.bloodGroup || null,
      emergency_contact: p.emergencyContact || null,
      hobbies: p.hobbies || null,
      has_allergies: Boolean(p.hasAllergies),
    };
  }

  private toStudentFormData(
    p: Partial<AdminStudent> & { photoFile?: File | null; removePhoto?: boolean },
    isUpdate = false,
  ): FormData {
    const form = new FormData();
    if (isUpdate) {
      form.append('_method', 'PUT');
    }
    const snake = this.toSnakeStudent(p);
    for (const [key, val] of Object.entries(snake)) {
      if (val === null || val === undefined) continue;
      if (typeof val === 'boolean') {
        form.append(key, val ? '1' : '0');
      } else {
        form.append(key, String(val));
      }
    }
    if (p.photoFile) {
      form.append('photo', p.photoFile);
    }
    if (p.removePhoto) {
      form.append('remove_photo', '1');
    }
    return form;
  }
}
