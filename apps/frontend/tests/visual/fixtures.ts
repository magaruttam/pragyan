import type { Page } from '@playwright/test';

const user = {
  id: 1,
  name: 'Visual Test',
  email: 'visual@example.invalid',
  roleLabel: 'Administrator',
  avatarUrl: null,
};
const student = {
  id: 1,
  firstName: 'Visual',
  lastName: 'Fixture',
  admNumber: 'TEST-1',
  classApplied: 'Class 1',
  status: 'active',
  house: 'Blue',
};
const draft = {
  id: 1,
  title: 'Visual test draft',
  workflowState: 'draft',
  publicationState: 'draft',
  revisionNumber: 1,
  updatedAt: '2026-01-01',
  date: '2026-01-01',
  audience: 'public',
  category: 'Learning',
  summary: '',
  bodyMarkdown: '',
  content: '',
};

const ttDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(
  (label, value) => ({ value, label, short: label.slice(0, 3) }),
);
const ttPeriods = [
  ['P1', '10:00', '10:45', 'lesson'],
  ['P2', '10:45', '11:30', 'lesson'],
  ['P3', '11:30', '12:15', 'lesson'],
  ['Break', '12:15', '12:45', 'break'],
  ['P4', '12:45', '13:30', 'lesson'],
  ['P5', '13:30', '14:15', 'lesson'],
  ['P6', '14:15', '15:00', 'lesson'],
].map(([name, start, end, type], index) => ({
  id: index + 1,
  name,
  start,
  end,
  type,
  sortOrder: index + 1,
}));
const ttSubjects = [
  'Mathematics',
  'Science',
  'English',
  'Nepali',
  'Social Studies',
  'Computer Science',
].map((name, index) => ({
  id: index + 1,
  name,
  code: name.slice(0, 4).toUpperCase(),
  colorIndex: index + 1,
}));
const ttTeachers = [
  'R. Sharma',
  'S. Karki',
  'H. Adhikari',
  'G. Poudel',
  'B. Thapa',
  'A. Gurung',
].map((shortName, index) => ({ id: index + 1, name: shortName, shortName }));
const ttSection = { id: 1, label: 'Class 8-A', classId: 8, className: 'Class 8' };
const ttVersion = { id: 1, name: 'Main Timetable', academicYear: '2082', status: 'published' };
const ttLessons = ttPeriods.filter((period) => period.type === 'lesson');
const ttEntries = ttDays.flatMap((day) =>
  ttLessons.map((period, p) => {
    const i = (day.value + p) % 6;
    return {
      id: day.value * 10 + p + 1,
      day: day.value,
      period,
      subject: ttSubjects[i],
      teacher: ttTeachers[i],
      section: ttSection,
      room: { id: 1, name: 'Room 8A' },
    };
  }),
);
const ttView = {
  timetable: ttVersion,
  days: ttDays,
  periods: ttPeriods,
  view: { type: 'section', section: ttSection },
  entries: ttEntries,
};

const assignment = {
  id: 1,
  title: 'Fractions practice',
  description: 'Solve exercise 4.2, questions 1 to 10.',
  status: 'published',
  dueAt: '2026-01-02T11:15:00Z',
  overdue: false,
  totalMarks: 20,
  publishedAt: '2025-12-28T08:00:00Z',
  classId: 1,
  sectionId: 1,
  section: ttSection.label,
  subjectId: 1,
  subject: 'Mathematics',
  teacherId: 1,
  teacher: 'Ram Sharma',
  attachments: [],
  createdAt: '2025-12-28T08:00:00Z',
  counts: { students: 2, submitted: 1, graded: 1 },
};

const publicNotice = {
  id: 1,
  title: 'Sample notice for visual tests',
  content: 'This text only exists in the visual test fixtures.\nIt is not a real school notice.',
  created_at: '2025-12-30T08:00:00Z',
  attachments: [
    {
      id: 1,
      file_name: 'sample-notice.pdf',
      mime_type: 'application/pdf',
      file_size: 245000,
      url: '#',
    },
  ],
};

const responses: Record<string, unknown> = {
  '/api/timetable/options': {
    role: 'admin',
    teacherId: null,
    sectionId: null,
    days: ttDays,
    sections: [ttSection],
    teachers: ttTeachers,
    timetables: [ttVersion],
    subjects: ttSubjects,
    rooms: [{ id: 1, name: 'Room 8A', type: 'classroom' }],
    academicYear: '2082',
  },
  '/api/timetable': ttView,
  '/api/timetable/today': {
    timetable: ttVersion,
    view: ttView.view,
    date: '2026-01-01',
    now: '11:45',
    day: { value: 4, label: 'Thursday' },
    isSchoolDay: true,
    currentPeriodId: 3,
    nextPeriodId: 4,
    slots: ttPeriods.map((period) => ({
      period,
      entry: ttEntries.find((e) => e.day === 4 && e.period.id === period.id) ?? null,
    })),
  },
  '/api/admin/timetables/1/load': {
    lessonSlots: 36,
    load: ttSubjects.map((s, i) => ({
      subjectId: s.id,
      subject: s.name,
      colorIndex: s.colorIndex,
      teacher: ttTeachers[i].shortName,
      allocated: 6,
      scheduled: 6,
      status: 'ok',
    })),
  },
  '/api/admin/periods': { periods: ttPeriods },
  '/api/admin/rooms': { rooms: [{ id: 1, name: 'Room 8A', type: 'classroom' }] },
  '/api/admin/subject-allocations': {
    allocations: ttSubjects.map((s, i) => ({
      id: s.id,
      sectionId: 1,
      section: ttSection.label,
      subjectId: s.id,
      subject: s.name,
      colorIndex: s.colorIndex,
      teacherId: ttTeachers[i].id,
      teacher: ttTeachers[i].name,
      periodsPerWeek: 6,
    })),
  },
  '/api/assignments': { assignments: [assignment] },
  '/api/assignments/options': {
    options: [
      {
        sectionId: 1,
        section: ttSection.label,
        subjectId: 1,
        subject: 'Mathematics',
        teacherId: 1,
        teacher: 'Ram Sharma',
      },
    ],
  },
  '/api/assignments/1': { assignment },
  '/api/assignments/1/submissions': {
    submissions: [
      {
        id: 1,
        studentId: 1,
        student: 'Aarav Shrestha',
        rollNo: '1',
        status: 'graded',
        late: false,
        answerText: '1. 3/4',
        submittedAt: '2025-12-30T10:00:00Z',
        marksObtained: 17,
        feedback: 'Well done.',
        gradedAt: '2025-12-31T09:00:00Z',
        files: [],
      },
      {
        id: 2,
        studentId: 2,
        student: 'Sita Gurung',
        rollNo: '2',
        status: 'pending',
        late: false,
        answerText: '',
        submittedAt: null,
        marksObtained: null,
        feedback: '',
        gradedAt: null,
        files: [],
      },
    ],
  },
  '/api/me': { user },
  '/api/public/homepage': { heroSlides: [] },
  '/api/public/notices': {
    notices: { current_page: 1, last_page: 1, data: [publicNotice] },
  },
  '/api/public/notices/1': { notice: publicNotice },
  '/api/admin/dashboard': { badges: { helpdesk: 0, complaints: 0 }, stats: [] },
  '/api/admin/students': { students: [student], classes: [], academicYears: [] },
  '/api/admin/students/1': { student },
  '/api/admin/classes': { classes: [] },
  '/api/admin/teachers': { teachers: [] },
  '/api/admin/notices': { notices: [draft] },
  '/api/admin/news': { stories: [draft] },
  '/api/admin/settings': {
    settings: { schoolName: 'Pragyan Pathashala', primaryColor: '#1F3A93', accentColor: '#F28C28' },
  },
  '/api/admin/hero-slides': { slides: [] },
};

export async function preparePage(page: Page, authenticated: boolean) {
  await page.clock.setFixedTime(new Date('2026-01-01T06:00:00Z'));
  if (authenticated) {
    await page.addInitScript((user) => {
      sessionStorage.setItem('pragyan_admin_session', JSON.stringify(user));
      sessionStorage.setItem('pragyan_admin_token', 'visual-fixture');
    }, user);
  }
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (!(path in responses)) throw new Error('Missing visual fixture for ' + path);
    await route.fulfill({ json: responses[path] });
  });
}
