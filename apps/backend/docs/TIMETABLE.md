# Timetable module

How the class timetable works in Pragyan Pathashala: what each screen is for, how the data is stored, who can see what, and the rules that keep the timetable clash-free.

---

## 1. The idea in one minute

A school timetable answers one question: **which class has which subject, with which teacher, at what time?**

The module splits that into three kinds of information, each with its own screen.

| Step | What you decide | Screen | Table |
|---|---|---|---|
| 1 | The shape of a school day: periods and breaks, with times | Timetable Setup → **Periods & breaks** | `periods` |
| 2 | The plan: in each class, who teaches each subject and how many periods a week | Timetable Setup → **Who teaches what** | `subject_allocations` |
| 3 | Shared places classes take turns using (lab, hall) | Timetable Setup → **Shared rooms** | `rooms` |
| 4 | The actual week: which lesson goes in which box | **Timetable Editor** | `timetables` and `timetable_entries` |
| 5 | Viewing it | **Timetable** and **Today** | reads `timetable_entries` |

In short: **Setup is the plan. The Editor turns the plan into a week. Timetable and Today show the week.**

---

## 2. Database tables and ER diagram

### 2.1 ER diagram

The five timetable tables are `periods`, `rooms`, `timetables`, `timetable_entries` and `subject_allocations`. The rest already existed and are only linked to.

![Timetable ER diagram](./timetable-er.svg)

**How to read it**
- **Pink tables** are new for the timetable; **blue tables** already existed.
- **Lines** run from a foreign key (the crow's foot, "many") to the table it points at (the double bar, "one").
- **The dashed line** is optional: a lesson's room may be empty.
- **Left side, "the week":** `timetable_entries`, one row per lesson.
- **Right side, "the plan":** `subject_allocations`, one row per class and subject.

<details>
<summary>Same diagram as Mermaid source</summary>

```mermaid
erDiagram
    classes ||--o{ sections : "has"
    sections ||--o{ students : "has (students.section_id)"
    users ||--o| teachers : "login for"
    users ||--o| students : "login for"
    user_roles ||--o{ users : "role of"

    sections ||--o{ subject_allocations : "plans"
    subjects ||--o{ subject_allocations : "planned in"
    teachers ||--o{ subject_allocations : "assigned to"

    timetables ||--o{ timetable_entries : "contains"
    sections ||--o{ timetable_entries : "has lesson"
    periods ||--o{ timetable_entries : "at period"
    subjects ||--o{ timetable_entries : "of subject"
    teachers ||--o{ timetable_entries : "taught by"
    rooms |o--o{ timetable_entries : "in room (optional)"

    classes {
        bigint id PK
        string class_name "Class 8"
        string level
        bool is_active
    }
    sections {
        bigint id PK
        bigint class_id FK
        string section_name "A"
        string room_number
        bool is_active
    }
    students {
        bigint id PK
        bigint user_id FK
        bigint section_id FK "nullable, added for timetable"
    }
    teachers {
        bigint id PK
        bigint user_id FK
        string first_name
        string last_name
    }
    subjects {
        bigint id PK
        string name "Mathematics"
        string code "MATH"
    }
    users {
        bigint id PK
        string email
        bigint role_id FK
    }
    user_roles {
        bigint id PK
        string role "admin / teacher / student"
    }

    periods {
        bigint id PK
        string name "P1, Short Break"
        time start_time
        time end_time
        string type "lesson / break / assembly"
        smallint sort_order
    }
    rooms {
        bigint id PK
        string name UK "Computer Lab"
        string type "lab, hall"
    }
    timetables {
        bigint id PK
        string academic_year "2083"
        string name "Main Timetable"
        string status "draft / published / archived"
    }
    subject_allocations {
        bigint id PK
        bigint section_id FK
        bigint subject_id FK
        bigint teacher_id FK
        tinyint periods_per_week
    }
    timetable_entries {
        bigint id PK
        bigint timetable_id FK
        bigint section_id FK
        tinyint day_of_week "0=Sun ... 6=Sat"
        bigint period_id FK
        bigint subject_id FK
        bigint teacher_id FK
        bigint room_id FK "nullable"
    }
```

</details>


```
                       classes
                          │ 1
                          │ n
  students ── n:1 ──── sections ──────────────┐
                        │ 1                    │ 1
                        │ n                    │ n
 subjects ─ 1:n ─ subject_allocations ─ n:1 ─ teachers     (THE PLAN)
    │                                          │
    │ 1                                        │ 1
    │ n                                        │ n
    └──────────────── timetable_entries ───────┘           (THE WEEK)
                       │n      │n       │n (optional)
                       │1      │1       │1
                  timetables  periods  rooms
```

### 2.2 What each table holds

#### `periods`: the shape of a school day

One row per period or break, in order. The same timings apply to every class and every school day.

| name | start_time | end_time | type | sort_order |
|---|---|---|---|---|
| P1 | 09:30 | 10:15 | lesson | 1 |
| P2 | 10:15 | 11:00 | lesson | 2 |
| Short Break | 11:45 | 12:00 | break | 4 |

- Only `lesson` periods can hold lessons. `break` and `assembly` rows show as one full-width row across the grid.
- Breaks are never stored in `timetable_entries`. They come only from this table.
- Periods can't overlap in time ("This time overlaps P6 (14:15–15:00).").
- A period that has lessons can't be deleted or changed to a break.

#### `rooms`: shared places

Labs, halls, the library: places that **several classes take turns using**. Normal classrooms aren't added, because a class always sits in its own room and can't clash. A room on a lesson is optional.

#### `timetables`: versions of the timetable

One row per version, e.g. "Main Timetable 2083" or "Term 2 draft".

| status | Who sees it | Notes |
|---|---|---|
| `draft` | Admins only | Being prepared; can be edited freely. |
| `published` | Everyone (students, teachers, admins) | **Only one per academic year.** Publishing a draft archives the old published one. |
| `archived` | Admins only | Kept for history; can't be edited; can be restored to draft. |

A new version can be created as a copy of an existing one, so next term starts from this term's week.

#### `subject_allocations`: the plan ("Who teaches what")

One row per **class + subject**.

| section | subject | teacher | periods_per_week |
|---|---|---|---|
| 8-A | Mathematics | Ram Sharma | 7 |
| 8-B | English | Gita Poudel | 7 |

- A class can have each subject only once (unique `section_id + subject_id`).
- Different classes can have different teachers for the same subject.
- There's no day or period here. It's the plan, not the schedule.

#### `timetable_entries`: the actual week

One row per **lesson in one box of the grid**.

| timetable | section | day_of_week | period | subject | teacher | room |
|---|---|---|---|---|---|---|
| Main Timetable | 8-A | 2 (Tue) | P3 | Computer Science | Anita Gurung | Computer Lab |

If 8-A has Maths 7 times a week, there are **7 rows** for 8-A Maths in each timetable version.

#### `students.section_id` (added)

Links a student to their class section, so a student sees only their own class's timetable. Until it's set, the student sees "You have not been assigned to a class section yet."

### 2.3 How `subject_allocations` and `timetable_entries` relate

There's **no foreign key** between these two tables. They're matched on the same `section_id + subject_id`:

```
subject_allocations:  8-A · Mathematics · Ram Sharma · 7 per week        (1 row)
                                │  matched by section + subject
timetable_entries:    8-A · Mathematics · Sun P1 · Ram Sharma            (7 rows)
                      8-A · Mathematics · Mon P3 · Ram Sharma
                      ...
```

The app uses that match to:

- **suggest the teacher:** the editor only offers the teacher allocated to that subject in that class;
- **count the load:** the editor's side panel shows "Mathematics 5/7", meaning 5 entries placed out of 7 planned;
- **change a teacher:** changing the teacher in Who teaches what moves that class's existing lessons for the subject to the new teacher, in draft and published versions, unless the new teacher is busy at one of those times.

Removing a subject from a class doesn't delete lessons already in the timetable. They stay until changed in the editor.

### 2.4 What happens when something is deleted

| If you delete… | Then… |
|---|---|
| a timetable version | its entries are deleted (a published version can't be deleted: "Archive it first.") |
| a section, subject or teacher | their allocations and entries are deleted |
| a period | refused while it has lessons |
| a room | lessons keep their slot; the room is cleared |

---

## 3. Rules that keep the timetable clash-free

Every lesson saved through the editor is checked by the server, in `TimetableService::assertCanSchedule`, **before** it's saved. The first rule that fails returns a clear message:

| # | Rule | Example message |
|---|---|---|
| 1 | Archived versions can't be edited | Archived timetables cannot be edited. |
| 2 | Day must be a school day | That day is not a school day. |
| 3 | Period must be a lesson, not a break | Short Break is a break, not a lesson period. |
| 4 | The subject must be allocated to the class | Mathematics is not allocated to Class 8-A. Add a subject allocation first. |
| 5 | The teacher must be the allocated one | H. Adhikari is not allocated to teach Mathematics in Class 8-A. |
| 6 | A class can have one lesson per period | Class 8-A already has Mathematics in Mon P1. |
| 7 | A teacher can be in one place per period | R. Sharma is already teaching Class 8-A in Sun P2. |
| 8 | A room can be booked once per period | Computer Lab is already booked by Class 8-A in Tue P3. |

Rules 6–8 are **also enforced by the database** with unique indexes, so even two admins saving at the same moment can't create a clash:

- `tt_entries_section_slot_unique`: timetable + section + day + period
- `tt_entries_teacher_slot_unique`: timetable + teacher + day + period
- `tt_entries_room_slot_unique`: timetable + room + day + period

---

## 4. Who can see what

Access is checked on the **server** in `TimetableViewController`, not only hidden in the UI.

| Role | Can see | Can't see |
|---|---|---|
| **Student** | Their own class's **published** timetable and Today view | Other classes, any teacher's timetable, drafts (403) |
| **Teacher** | Their own teaching timetable (default) and any class's timetable, read-only, published only | Other teachers' timetables, drafts, all editing (403) |
| **Admin** | Everything: any class, any teacher, any version including drafts; full editing | none |

- The admin endpoints (`/api/admin/periods`, `/rooms`, `/subject-allocations`, `/timetables`, `/timetable-entries`) need the `timetable.manage` permission, which only admins have.
- The view endpoints need `timetable.view`, which admins, teachers and students have.
- In the admin panel, teachers and students only see **Today**, **Timetable**, **Profile** and **About** in the menu. Other admin pages redirect them to Today.

---

## 5. Screens

All screens are in the `/admin` panel. The menu shows each role only what it may use.

| Screen | Route | Who | What it does |
|---|---|---|---|
| **Today** | `/admin/timetable-today` | all | Today's periods, with **Now** and **Next** highlighted; refreshes every minute; works on phones |
| **Timetable** | `/admin/timetable` | all | The weekly grid (days as columns, periods as rows). Admin: switch **Class / Teacher**. Teacher: **My timetable / Class**. Student: their class, no controls. Has a **Print** button (A4 landscape). |
| **Timetable Editor** | `/admin/timetable-editor` | admin | Pick a version and a class; click a box to add, change or remove a lesson; side panel shows each subject's load (e.g. "Maths 5/7"); create, copy, publish, archive and delete versions |
| **Timetable Setup** | `/admin/timetable-setup` | admin | Three tabs: **Periods & breaks**, **Who teaches what** (by class with a grade filter, or by teacher with search), **Shared rooms** |

**What each grid cell shows**

| Grid | Cell shows | Empty cell shows |
|---|---|---|
| Class view | subject, teacher (and room) | "Unassigned" |
| Teacher view | subject, class (and room); the header shows weekly totals and free periods | "Free" |

Each subject always has the same colour everywhere.

---

## 6. A typical workflow for a new term

1. **Periods & breaks:** check the day's timings. This is usually set once.
2. **Who teaches what:** for each grade, assign a teacher and periods per week to every subject. The bottom row should read "All 42 planned" for every class, and the "Not fully planned" links show what's left.
3. **Shared rooms:** add any lab or hall that classes share.
4. **Timetable Editor:**
   1. Create a new version, a copy of last term's or empty. It starts as a **draft**.
   2. Choose a class and fill the boxes. Each box offers only the allocated teacher, if they're free, and only free rooms.
   3. Use the side panel until every subject shows `n/n`.
   4. Repeat for each class.
5. **Publish** the draft. Students and teachers see it immediately, and the old published version is archived.

---

## 7. School days and time zone

- The school week is set in `config/timetable.php` and defaults to **Sunday–Friday** (`days = [0,1,2,3,4,5]`).
- A `timetable_days` setting in the `settings` table overrides it, e.g. `[0,1,2,3,4]`.
- The **Today** view uses the `Asia/Kathmandu` time zone.
- The academic year comes from the `academic_year` setting. If that's not set, it falls back to `current_academic_year()` (Bikram Sambat, e.g. "2083").

---

## 8. API reference

### View (admin, teacher, student; permission `timetable.view`)

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/timetable?sectionId=` or `?teacherId=` (`&timetableId=` for admins) | Weekly grid for a class or a teacher |
| GET | `/api/timetable/today` | Today's periods with the current and next period |
| GET | `/api/timetable/options` | What this user may filter by: role, own teacher or section, days, sections (with grade), plus teachers, versions, subjects and rooms for admins |

### Manage (admin only; permission `timetable.manage`)

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST, PUT, DELETE | `/api/admin/periods` | Periods & breaks |
| GET, POST, PUT, DELETE | `/api/admin/rooms` | Shared rooms |
| GET, POST, PUT, DELETE | `/api/admin/subject-allocations` | Who teaches what |
| GET, POST, PUT, DELETE | `/api/admin/timetables` | Versions (`copyFromId` on create copies entries) |
| POST | `/api/admin/timetables/{id}/publish`, `/archive`, `/restore` | Change version status |
| GET | `/api/admin/timetables/{id}/available` | Teachers and rooms free for a class, subject, day and period |
| GET | `/api/admin/timetables/{id}/load?sectionId=` | "Maths 5/7" load summary |
| POST, PUT, DELETE | `/api/admin/timetable-entries` | Add, move or remove a lesson (runs every clash rule) |

---

## 9. Where the code lives

**Backend (`apps/backend`)**

| Part | Path |
|---|---|
| Migrations | `database/migrations/2026_12_04_000001` … `000006` |
| Models | `app/Models/Period.php`, `Room.php`, `Timetable.php`, `TimetableEntry.php`, `SubjectAllocation.php` (plus relations on `Section`, `Teacher`, `Student`) |
| Rules and views logic | `app/Services/Timetable/TimetableService.php` |
| View API and access rules | `app/Http/Controllers/TimetableViewController.php` |
| Admin API | `app/Http/Controllers/Admin/TimetableController.php`, `TimetableEntryController.php`, `PeriodController.php`, `RoomController.php`, `SubjectAllocationController.php` |
| Permissions | `config/permissions.php` (`timetable.view`, `timetable.manage`) |
| Settings | `config/timetable.php` |
| Sample data | `database/seeders/TimetableSeeder.php` |
| Tests | `tests/Feature/Timetable/` (clash rules, role access, views) |

**Frontend (`apps/frontend/src/app/features/admin`)**

| Part | Path |
|---|---|
| Pages | `pages/timetable/` (`admin-timetable`, `-today`, `-editor`, `-setup`) |
| Reusable grid | `shared/timetable-grid/` |
| Today / Now-Next | `shared/timetable-today/` |
| API client | `services/timetable.service.ts` |
| Types | `models/timetable.models.ts` |
| Role guard | `guards/admin-role.guard.ts` |
| Subject colours and print styles | `src/styles.css` (`.tt-*` classes) |

---

## 10. Sample data and tests

**Sample data**: `php artisan db:seed --class=TimetableSeeder`. It's safe to run more than once. It creates:

- 3 sections (Class 8-A, 8-B, 9-A)
- 6 subjects and 6 teachers, one teacher per subject
- a Computer Lab
- one student login per section
- the allocations
- a full, clash-free published week

It keeps an existing periods list if there is one.

| Login (password `password123`) | Role |
|---|---|
| `admin@pragyan.edu.np` | admin |
| `ram.sharma@pragyan.edu.np` | teacher |
| `student.8a@pragyan.edu.np` | student |

**Tests**: the older migrations in this project don't build on an empty database, so the timetable tests run on a MySQL copy that's already migrated:

```bash
DB_CONNECTION=mysql DB_DATABASE=pathasala_timetable_test php artisan test tests/Feature/Timetable
```

---

## 11. Known limits

- **A subject in one class has one teacher.** Splitting, e.g., 8-A English between two teachers (4 + 3 periods) isn't supported yet; it needs allocations to be unique per section, subject and teacher.
- **One teacher per lesson.** Two teachers in the same lesson (co-teaching) isn't supported.
- **Existing students need a section.** Students created before this module have `section_id` empty until it's set.
- **Production proxy.** The Cloudflare worker only forwards a few public API paths. The timetable API, like the rest of the admin API, needs the proxy opened before it works in production.
