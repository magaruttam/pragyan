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

const responses: Record<string, unknown> = {
  '/api/me': { user },
  '/api/public/homepage': { heroSlides: [] },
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
