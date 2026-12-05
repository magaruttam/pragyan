import { Routes } from '@angular/router';
import {
  LucideAward,
  LucideBadgeCheck,
  LucideBanknote,
  LucideBook,
  LucideBookCopy,
  LucideBookOpen,
  LucideBox,
  LucideBoxes,
  LucideCalendar,
  LucideCalendarDays,
  LucideClipboardCheck,
  LucideFileText,
  LucideFolderOpen,
  LucideGlobe,
  LucideHeadset,
  LucideImage,
  LucideImages,
  LucideInfo,
  LucideLandmark,
  LucideMapPin,
  LucideMegaphone,
  LucideMessageSquare,
  LucideNotebookPen,
  LucidePenSquare,
  LucideLayoutTemplate,
  LucideRepeat,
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
import type { AdminRole } from './models/admin.models';
import { adminAuthGuard } from './guards/admin-auth.guard';
import { adminRoleGuard } from './guards/admin-role.guard';
import { AdminLayoutComponent } from './layout/admin-layout.component';

/** Pages teachers and students may open as well as admins. */
const ALL_ROLES: AdminRole[] = ['admin', 'teacher', 'student'];

const placeholder = () =>
  import('./pages/placeholder/admin-module-placeholder.component').then(
    (m) => m.AdminModulePlaceholderComponent,
  );

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/admin-login.component').then((m) => m.AdminLoginComponent),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./pages/forgot-password/admin-forgot-password.component').then(
        (m) => m.AdminForgotPasswordComponent,
      ),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/reset-password/admin-reset-password.component').then(
        (m) => m.AdminResetPasswordComponent,
      ),
  },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [adminAuthGuard],
    canActivateChild: [adminRoleGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent,
          ),
      },
      {
        path: 'students',
        loadComponent: () =>
          import('./pages/students/admin-students.component').then((m) => m.AdminStudentsComponent),
      },
      {
        path: 'students/:id',
        loadComponent: () =>
          import('./pages/students/admin-student-detail.component').then(
            (m) => m.AdminStudentDetailComponent,
          ),
      },
      {
        path: 'classes',
        loadComponent: () =>
          import('./pages/classes/admin-classes.component').then((m) => m.AdminClassesComponent),
      },
      {
        path: 'teachers',
        loadComponent: () =>
          import('./pages/teachers/admin-teachers.component').then((m) => m.AdminTeachersComponent),
      },
      {
        path: 'teachers/:id',
        loadComponent: () =>
          import('./pages/teachers/admin-teacher-detail.component').then(
            (m) => m.AdminTeacherDetailComponent,
          ),
      },
      {
        path: 'notices',
        loadComponent: () =>
          import('./pages/notices/admin-notices.component').then((m) => m.AdminNoticesComponent),
      },
      {
        path: 'notices/create',
        loadComponent: () =>
          import('./pages/notices/admin-notice-form.component').then(
            (m) => m.AdminNoticeFormComponent,
          ),
      },
      {
        path: 'notices/:id/edit',
        loadComponent: () =>
          import('./pages/notices/admin-notice-form.component').then(
            (m) => m.AdminNoticeFormComponent,
          ),
      },
      {
        path: 'news',
        loadComponent: () =>
          import('./pages/news/admin-news.component').then((m) => m.AdminNewsComponent),
      },
      {
        path: 'news/create',
        loadComponent: () =>
          import('./pages/news/admin-news-form.component').then((m) => m.AdminNewsFormComponent),
      },
      {
        path: 'news/:id/edit',
        loadComponent: () =>
          import('./pages/news/admin-news-form.component').then((m) => m.AdminNewsFormComponent),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/settings/admin-settings.component').then((m) => m.AdminSettingsComponent),
      },
      {
        path: 'subjects',
        loadComponent: () =>
          import('./pages/subjects/admin-subjects.component').then((m) => m.AdminSubjectsComponent),
      },
      {
        path: 'timetable',
        data: { roles: ALL_ROLES },
        loadComponent: () =>
          import('./pages/timetable/admin-timetable.component').then(
            (m) => m.AdminTimetableComponent,
          ),
      },
      {
        path: 'timetable-today',
        data: { roles: ALL_ROLES },
        loadComponent: () =>
          import('./pages/timetable/admin-timetable-today.component').then(
            (m) => m.AdminTimetableTodayComponent,
          ),
      },
      {
        path: 'assignments',
        data: { roles: ALL_ROLES },
        loadComponent: () =>
          import('./pages/assignments/admin-assignments.component').then(
            (m) => m.AdminAssignmentsComponent,
          ),
      },
      {
        path: 'assignments/new',
        data: { roles: ['teacher'] },
        loadComponent: () =>
          import('./pages/assignments/admin-assignment-form.component').then(
            (m) => m.AdminAssignmentFormComponent,
          ),
      },
      {
        path: 'assignments/:id',
        data: { roles: ALL_ROLES },
        loadComponent: () =>
          import('./pages/assignments/admin-assignment-detail.component').then(
            (m) => m.AdminAssignmentDetailComponent,
          ),
      },
      {
        path: 'assignments/:id/edit',
        data: { roles: ['teacher'] },
        loadComponent: () =>
          import('./pages/assignments/admin-assignment-form.component').then(
            (m) => m.AdminAssignmentFormComponent,
          ),
      },
      {
        path: 'timetable-editor',
        loadComponent: () =>
          import('./pages/timetable/admin-timetable-editor.component').then(
            (m) => m.AdminTimetableEditorComponent,
          ),
      },
      {
        path: 'timetable-setup',
        loadComponent: () =>
          import('./pages/timetable/admin-timetable-setup.component').then(
            (m) => m.AdminTimetableSetupComponent,
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/users/admin-users.component').then((m) => m.AdminUsersComponent),
      },
      { path: 'settings/marksheet', loadComponent: placeholder, data: { title: 'Marksheet Layout', section: 'Administration', icon: LucideLayoutTemplate } },
      {
        path: 'hero-slides',
        loadComponent: () =>
          import('./pages/public-photos/admin-public-photos.component').then(
            (m) => m.AdminPublicPhotosComponent,
          ),
      },
      {
        path: 'achievements',
        loadComponent: () =>
          import('./pages/achievements/admin-achievements.component').then(
            (m) => m.AdminAchievementsComponent,
          ),
      },
      { path: 'public-photos', redirectTo: 'hero-slides', pathMatch: 'full' },
      {
        path: 'admission-inquiries',
        loadComponent: () =>
          import('./pages/admission-inquiries/admin-admission-inquiries.component').then(
            (m) => m.AdminAdmissionInquiriesComponent,
          ),
      },
      {
        path: 'admission-inquiries/:id',
        loadComponent: () =>
          import('./pages/admission-inquiries/admin-admission-inquiry-detail.component').then(
            (m) => m.AdminAdmissionInquiryDetailComponent,
          ),
      },
      {
        path: 'contact-messages',
        loadComponent: () =>
          import('./pages/contact-messages/admin-contact-messages.component').then(
            (m) => m.AdminContactMessagesComponent,
          ),
      },
      {
        path: 'contact-messages/:id',
        loadComponent: () =>
          import('./pages/contact-messages/admin-contact-message-detail.component').then(
            (m) => m.AdminContactMessageDetailComponent,
          ),
      },
      {
        path: 'media',
        loadComponent: () =>
          import('./pages/media/admin-media-library.component').then(
            (m) => m.AdminMediaLibraryComponent,
          ),
      },
      {
        path: 'gallery',
        loadComponent: () =>
          import('./pages/gallery/admin-gallery.component').then(
            (m) => m.AdminGalleryComponent,
          ),
      },
      {
        path: 'gallery/:id',
        loadComponent: () =>
          import('./pages/gallery/admin-gallery-album-photos.component').then(
            (m) => m.AdminGalleryAlbumPhotosComponent,
          ),
      },
      { path: 'public-team', loadComponent: placeholder, data: { title: 'Public Team', section: 'Administration', icon: LucideUsers } },
      { path: 'public-identity', loadComponent: placeholder, data: { title: 'Public Identity & Visit', section: 'Administration', icon: LucideMapPin } },
      {
        path: 'profile',
        data: { roles: ALL_ROLES },
        loadComponent: () =>
          import('./pages/profile/admin-profile.component').then((m) => m.AdminProfileComponent),
      },
      { path: 'about', loadComponent: placeholder, data: { title: 'About App', section: 'Account', icon: LucideInfo, roles: ALL_ROLES } },
    ],
  },
];
