const rules = (severity) => ({
  'color-no-hex': [true, { severity }],
  'function-disallowed-list': [['rgb', 'rgba', 'hsl', 'hsla'], { severity }],
  'declaration-property-value-allowed-list': [
    {
      '/^(font-family|box-shadow)$/': ['/^var\\(--[\\w-]+\\)$/'],
    },
    { severity },
  ],
});

export default {
  ignoreFiles: ['src/styles/tokens.scss'],
  rules: rules('error'),
  overrides: [
    { files: ['**/*.html'], customSyntax: templateSyntax(true) },
    { files: ['**/*.ts'], customSyntax: templateSyntax(false) },
    { files: ['**/*.scss'], customSyntax: 'postcss-scss' },
    {
      files: [
        'src/app/app.html',
        'src/app/features/about/about.component.html',
        'src/app/features/academics/academics.component.html',
        'src/app/features/academics/pages/curriculum/curriculum.component.html',
        'src/app/features/academics/pages/levels/academic-levels.component.html',
        'src/app/features/academics/pages/student-activities/student-activities.component.html',
        'src/app/features/academics/pages/teaching-learning/teaching-learning.component.html',
        'src/app/features/activities/activities.component.html',
        'src/app/features/admin/layout/admin-layout.component.html',
        'src/app/features/admin/pages/classes/admin-classes.component.html',
        'src/app/features/admin/pages/login/admin-login.component.html',
        'src/app/features/admin/pages/public-photos/admin-public-photos.component.html',
        'src/app/features/admin/pages/settings/admin-settings.component.ts',
        'src/app/features/admin/pages/students/admin-student-detail.component.html',
        'src/app/features/admin/pages/students/admin-students.component.html',
        'src/app/features/admin/pages/teachers/admin-teachers.component.html',
        'src/app/features/admin/pages/teachers/admin-teachers.component.ts',
        'src/app/features/admin/services/admin-data.service.ts',
        'src/app/features/home/home.component.html',
        'src/app/features/staff/staff.component.html',
        'src/app/features/updates/update-detail.component.html',
        'src/app/features/updates/updates-directory.component.html',
        'src/app/shared/components/achievement-showcase/achievement-showcase.component.html',
        'src/app/shared/components/action-link/action-link.component.html',
        'src/app/shared/components/admission-band/admission-band.component.html',
        'src/app/shared/components/brand/brand.component.html',
        'src/app/shared/components/eyebrow/eyebrow.component.html',
        'src/app/shared/components/filters/filters.component.html',
        'src/app/shared/components/footer/footer.component.html',
        'src/app/shared/components/header/header.component.html',
        'src/app/shared/components/inquiry-form/inquiry-form.component.html',
        'src/app/shared/components/photo/photo.component.html',
        'src/styles.css',
      ],
      rules: rules('warning'),
    },
  ],
};
import postcss from 'postcss';
import html from 'postcss-html';

// Give Stylelint CSS values from Tailwind arbitrary utilities, SVG paint
// attributes and quoted theme colors as well as ordinary template styles.
function templateSyntax(isHtml) {
  return {
    parse(source, options) {
      const document = postcss.document();
      document.source = {
        input: new postcss.Input(String(source), options),
        start: { line: 1, column: 1 },
      };
      if (isHtml) {
        for (const root of [...html.parse(source, options).nodes]) document.append(root);
      }
      const css = String(source)
        .split(/\r?\n/)
        .map((line) => {
          const values = [];
          for (const match of line.matchAll(
            /(?:([\w-]+)-\[([^\]\s]+)\]|\[(box-shadow|font-family):([^\]\s]+)\])/g,
          )) {
            const [, utility, arbitrary, property, rawValue] = match;
            const prop = property ?? (utility === 'shadow' ? 'box-shadow' : 'color');
            const value = (arbitrary ?? rawValue).replaceAll('_', ' ');
            if (property || utility === 'shadow' || /#|\b(?:rgb|hsl)a?\(/i.test(value)) {
              values.push(prop + ':' + value);
            }
          }
          const paints = isHtml
            ? /\b(?:fill|stroke|stop-color)\s*=\s*["'](#[\da-f]+)["']/gi
            : /["'](#[\da-f]{3,8}|(?:rgb|hsl)a?\([^"']+\))["']/gi;
          for (const match of line.matchAll(paints)) values.push('color:' + match[1]);
          return values.length ? '.source{' + values.join(';') + '}' : '';
        })
        .join('\n');
      document.append(postcss.parse(css, options));
      return document;
    },
    stringify: postcss.stringify,
  };
}
