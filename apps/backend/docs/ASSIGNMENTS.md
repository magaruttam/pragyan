# Assignments module

How homework works in Pragyan Pathashala: what each screen is for, how the data is stored, who can see what, and the rules the server enforces.

---

## 1. The idea in one minute

A teacher sets homework for a **whole class section** at once. They don't pick students one by one.

1. The teacher creates **one** assignment for, say, Class 8-A Mathematics.
2. When they **publish** it, every active student in Class 8-A gets their own row for it.
3. Each student hands in their own work: a written answer, files, or both.
4. The teacher grades each student with marks and feedback.

In short: **`assignments` says what was set and for which section. `assignment_students` tracks each student's progress.**

| Step | Who | Screen |
|---|---|---|
| Set the work (draft) | Teacher or admin | **Assignments → New assignment** |
| Send it to the class | Teacher or admin | **Publish** on the assignment page, or **Save and publish** |
| Hand in work | Student | **Assignments** → open one → **Your work** |
| Grade | Teacher or admin | Assignment page → **Class list** → **Grade** |
| See marks and feedback | Student | Same assignment page |

---

## 2. Database tables

### 2.1 ER diagram

```mermaid
erDiagram
    classes ||--o{ sections : "has"
    sections ||--o{ students : "enrols"
    sections ||--o{ assignments : "is set"
    classes ||--o{ assignments : "is set"
    subjects ||--o{ assignments : "is about"
    teachers ||--o{ assignments : "sets"
    assignments ||--o{ assignment_attachments : "has files"
    assignments ||--o{ assignment_students : "one row per student"
    students ||--o{ assignment_students : "does"
    assignment_students ||--o{ assignment_submission_files : "has files"

    assignments {
        bigint id PK
        bigint teacher_id FK
        bigint class_id FK
        bigint section_id FK
        bigint subject_id FK
        varchar title
        text description "nullable"
        datetime due_at
        decimal total_marks "nullable"
        varchar status "draft, published, closed"
        datetime published_at "nullable"
    }
    assignment_students {
        bigint id PK
        bigint assignment_id FK
        bigint student_id FK
        varchar status "pending, submitted, graded"
        text answer_text "nullable"
        datetime submitted_at "nullable"
        decimal marks_obtained "nullable"
        text feedback "nullable"
        datetime graded_at "nullable"
    }
    assignment_attachments {
        bigint id PK
        bigint assignment_id FK
        varchar file_path
        varchar file_name
    }
    assignment_submission_files {
        bigint id PK
        bigint assignment_student_id FK
        varchar file_path
        varchar file_name
    }
```

### 2.2 What each table holds

#### `assignments`: what was set, for whom
- `class_id` is always copied from the section by the server, so it can't disagree with `section_id`. It is stored so assignments can be filtered by class without a join.
- `teacher_id` is the teacher **allocated** to that section and subject in `subject_allocations`. When an admin sets work, it still belongs to that teacher.
- `status`: `draft` (only staff see it) → `published` (students see it and can hand in) → `closed` (students see it, can't hand in; grading still works). A closed assignment can be reopened.

#### `assignment_students`: one row per student per assignment
- Created as `pending` for every **active** student of the section when the assignment is published. Unique on (`assignment_id`, `student_id`).
- `submitted_at` is set each time the student hands in or updates their work.
- **Late is not stored.** It is worked out as `submitted_at > due_at`, so moving the due date updates it.
- `status` becomes `graded` once the teacher saves marks or feedback. After that the student can't change their work.

#### `assignment_attachments` and `assignment_submission_files`
The same shape as `notice_attachments`: the path on the `r2` disk, original name, mime type and size. Teacher files belong to the assignment; student files belong to the student's row.

### 2.3 Students who join or leave a section
- **Join after publishing:** they get a row the next time the teacher opens the assignment, or when they open it themselves.
- **Leave or move section:** their row is **kept**, so work and marks aren't lost. They no longer see the assignment, because a student only sees their current section's work.
- Students whose `status` isn't `active` don't get new rows.

### 2.4 What happens when something is deleted
Every foreign key cascades. Deleting an assignment removes its rows and file records, and the controller also deletes the stored files from `r2`. Deleting a section, subject, teacher or student removes their assignments or rows too, but those cascades run in the database, so their files stay in `r2` (see Known limits).

---

## 3. Rules the server enforces

| Rule | Error |
|---|---|
| A teacher can only set work for a section and subject they are allocated in `subject_allocations` | 422 on `sectionId` |
| An admin can set work for any allocated section and subject | 422 if there is no allocation |
| The due date must be in the future when creating | 422 on `dueAt` |
| Class and subject can't change after publishing | 422 on `sectionId` |
| Total marks can't drop below marks already given | 422 on `totalMarks` |
| Only a draft can be published; only published → closed; only closed → reopened | 422 on `status` |
| Students hand in only while the assignment is `published` and their row isn't `graded` | 422 on `status` |
| A hand-in needs an answer or at least one file | 422 on `answerText` |
| Marks must be 0 to `total_marks` (or 1000 if not set); grading needs marks, feedback or both | 422 on `marksObtained` |
| Files: PDF, Word, JPG, PNG or WebP, up to 10 MB each, up to 10 per upload | 422 |

Late work is **accepted and flagged**, not refused. To stop hand-ins, close the assignment.

**File links are signed and expire after 10 minutes** (`Storage::temporaryUrl`), unlike notice files, so a student's work can't be reached by a permanent public URL. Reloading the page gives fresh links.

---

## 4. Who can see what

Access is checked on the **server** (`AssignmentService::visibleTo`, `assertCanManage`), not only hidden in the UI.

| Role | Can see | Can do |
|---|---|---|
| **Student** | Published and closed assignments of **their own section**, and only **their own** work, marks and feedback | Hand in and update their work until it is graded or the assignment closes |
| **Teacher** | Only the assignments **they** set, with the whole class list | Create, edit, publish, close, reopen, delete, grade |
| **Admin** | Every assignment | Everything a teacher can do, for any assignment |

Permissions in `config/permissions.php`:
- `assignments.view`: teacher, student
- `assignments.manage`: teacher
- `assignments.submit`: student
- Admin has `*`.

Opening an assignment you aren't allowed to see gives **404**, not 403, so you can't tell it exists. Trying to change or grade one you don't own gives **403**.

---

## 5. Screens

All under the admin panel, in the **Daily** menu as **Assignments**.

| Route | Who | What |
|---|---|---|
| `/admin/assignments` | everyone | **Staff:** table with class, due date, status, handed in x/y, graded x/y; search and status filter. **Student:** "To do" (soonest first, overdue in red), then "Handed in and closed" with status and marks. |
| `/admin/assignments/new` | teacher, admin | Class and subject (one list of the user's allocations), title, instructions, due date and time, total marks, files. **Save draft** or **Save and publish**. |
| `/admin/assignments/:id` | everyone | **Staff:** details, Publish / Close / Reopen / Edit / Delete, class list. Clicking a student opens the grading panel with their answer, files, marks and feedback. **Student:** details, teacher's files, the hand-in form, then marks and feedback once graded. |
| `/admin/assignments/:id/edit` | teacher, admin | Same form. Class and subject are locked after publishing. |

---

## 6. API reference

All routes are under `/api`, behind `auth:sanctum` and `active`. Request keys are camelCase. Multipart requests send files as `attachments[]` / `files[]`.

### View (`assignments.view`)
| Method | Path | Returns |
|---|---|---|
| GET | `/assignments?sectionId=&subjectId=&status=` | `{ assignments: [...] }`. Staff rows include `counts { students, submitted, graded }`; student rows include `mySubmission { status, late, submittedAt, marksObtained }` |
| GET | `/assignments/{id}` | `{ assignment }`. Staff get `counts`; students get `mySubmission` (full row with answer, files, marks, feedback) |

### Manage (`assignments.manage`; teachers only for their own)
| Method | Path | Body / notes |
|---|---|---|
| GET | `/assignments/options` | `{ options: [{ sectionId, section, subjectId, subject, teacherId, teacher }] }` |
| POST | `/assignments` | multipart: `sectionId, subjectId, title, description, dueAt, totalMarks, publish (0/1), attachments[]` → 201 |
| POST + `_method=PUT` | `/assignments/{id}` | as above, plus `remove_attachment_ids[]` |
| DELETE | `/assignments/{id}` | removes files too |
| POST | `/assignments/{id}/publish`, `/close`, `/reopen` | status changes; publish creates the student rows |
| GET | `/assignments/{id}/submissions` | `{ submissions: [...] }`, one per student, by roll number |
| PUT | `/assignments/{id}/submissions/{rowId}` | `{ marksObtained, feedback }` |

### Submit (`assignments.submit`)
| Method | Path | Body |
|---|---|---|
| POST | `/assignments/{id}/submission` | multipart: `answerText, files[], remove_file_ids[]` → `{ submission }` |

---

## 7. Where the code lives

**Backend** (`apps/backend`)
- Migrations: `database/migrations/2026_12_05_000001` to `000004`
- Models: `app/Models/Assignment.php`, `AssignmentStudent.php`, `AssignmentAttachment.php`, `AssignmentSubmissionFile.php`
- Rules, roster sync, files and JSON shapes: `app/Services/Assignments/AssignmentService.php`
- Controllers: `app/Http/Controllers/AssignmentController.php` (list, detail, create, edit, status) and `AssignmentSubmissionController.php` (class list, grading, hand-in)
- Routes: `routes/api.php`, section "Assignments"
- Permissions: `config/permissions.php`

**Frontend** (`apps/frontend/src/app/features/admin`)
- `models/assignment.models.ts`, `services/assignments.service.ts`
- `pages/assignments/`: list, form, detail, and `assignment-ui.ts` (labels, badge colours, date formats)
- Routes in `admin.routes.ts`; menu item in `services/admin-data.service.ts`

---

## 8. Sample data and tests

```bash
php artisan db:seed --class=TimetableSeeder     # sections, teachers, students, allocations
php artisan db:seed --class=AssignmentSeeder    # 3 assignments for Class 8-A: graded, waiting, draft
```

`AssignmentSeeder` can be run more than once. It needs `TimetableSeeder`'s Class 8-A allocations and says which assignments it skipped if they are missing. Logins (password `password123`): teacher `ram.sharma@pragyan.edu.np` (Mathematics), student `student.8a@pragyan.edu.np`.

Feature tests are in `tests/Feature/Assignments`. They cover access per role, publishing and the roster, hand-ins with files, late work, closing, grading and deleting. Like the timetable tests, they use `DatabaseTransactions` on an **already-migrated** MySQL database, because the full migration history doesn't build from scratch:

```bash
DB_CONNECTION=mysql DB_DATABASE=<migrated test db> php artisan test tests/Feature/Assignments
```

---

## 9. Known limits
- No parent view (there is no parent role yet).
- No notifications or reminders when work is set, due or graded.
- No per-student extensions; the due date is the same for the whole section.
- No rubrics or plagiarism checks: just marks and feedback.
- A graded hand-in can't be reopened for the student to resubmit.
- Files are only removed from `r2` when an assignment or a file is deleted through the API. Deleting a section, teacher or student leaves their assignment files in storage.
- Signed file links expire after 10 minutes; a page left open longer needs a reload before opening files.
