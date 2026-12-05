<?php

namespace Database\Seeders;

use App\Models\Period;
use App\Models\Room;
use App\Models\SchoolClass;
use App\Models\Section;
use App\Models\Student;
use App\Models\Subject;
use App\Models\SubjectAllocation;
use App\Models\Teacher;
use App\Models\Timetable;
use App\Models\TimetableEntry;
use App\Models\User;
use App\Models\UserRole;
use App\Services\PortalUserProvisioner;
use App\Services\Timetable\TimetableService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Sample timetable data: 3 sections, 6 subjects, 6 teachers and a full, clash-free published week.
 *
 * Safe to run more than once: it reuses existing rows and rebuilds only the demo timetable's entries.
 * Run with: php artisan db:seed --class=TimetableSeeder
 */
class TimetableSeeder extends Seeder
{
    public const PASSWORD = 'password123';

    public const TIMETABLE_NAME = 'Main Timetable';

    /**
     * code => [subject name, teacher first, teacher last, teacher email]
     *
     * @var array<string, array{0: string, 1: string, 2: string, 3: string}>
     */
    private const SUBJECTS = [
        'MATH' => ['Mathematics', 'Ram', 'Sharma', 'ram.sharma@pragyan.edu.np'],
        'SCI' => ['Science', 'Sita', 'Karki', 'sita.karki@pragyan.edu.np'],
        'ENG' => ['English', 'Hari', 'Adhikari', 'hari.adhikari@pragyan.edu.np'],
        'NEP' => ['Nepali', 'Gita', 'Poudel', 'gita.poudel@pragyan.edu.np'],
        'SOC' => ['Social Studies', 'Bikash', 'Thapa', 'bikash.thapa@pragyan.edu.np'],
        'COMP' => ['Computer Science', 'Anita', 'Gurung', 'anita.gurung@pragyan.edu.np'],
    ];

    /**
     * Class name => section names.
     *
     * @var array<string, array<int, string>>
     */
    private const SECTIONS = [
        'Class 8' => ['A', 'B'],
        'Class 9' => ['A'],
    ];

    /**
     * [name, start, end, type]
     *
     * @var array<int, array{0: string, 1: string, 2: string, 3: string}>
     */
    private const PERIODS = [
        ['P1', '10:00', '10:45', Period::TYPE_LESSON],
        ['P2', '10:45', '11:30', Period::TYPE_LESSON],
        ['P3', '11:30', '12:15', Period::TYPE_LESSON],
        ['Break', '12:15', '12:45', Period::TYPE_BREAK],
        ['P4', '12:45', '13:30', Period::TYPE_LESSON],
        ['P5', '13:30', '14:15', Period::TYPE_LESSON],
        ['P6', '14:15', '15:00', Period::TYPE_LESSON],
    ];

    public function run(TimetableService $service, PortalUserProvisioner $provisioner): void
    {
        DB::transaction(function () use ($service, $provisioner): void {
            $roles = $this->roles();
            $this->admin($roles['admin']);

            $periods = $this->periods();
            $sections = $this->sections();
            $subjects = $this->subjects();
            $teachers = $this->teachers($provisioner);
            $lab = $this->lab();

            $this->students($sections, $roles['student']);
            $this->allocations($sections, $subjects, $teachers, $service, $periods);

            $timetable = Timetable::updateOrCreate(
                ['name' => self::TIMETABLE_NAME, 'academic_year' => $service->currentAcademicYear()],
                ['status' => Timetable::STATUS_DRAFT],
            );

            $this->week($timetable, $sections, $subjects, $teachers, $lab, $periods, $service);

            Timetable::published()
                ->where('academic_year', $timetable->academic_year)
                ->whereKeyNot($timetable->id)
                ->update(['status' => Timetable::STATUS_ARCHIVED]);
            $timetable->update(['status' => Timetable::STATUS_PUBLISHED]);
        });
    }

    /**
     * @return array<string, int>
     */
    private function roles(): array
    {
        $ids = [];

        foreach (['admin' => 'Full access', 'teacher' => 'Teaching staff', 'student' => 'Enrolled student'] as $role => $description) {
            $ids[$role] = UserRole::firstOrCreate(['role' => $role], ['description' => $description])->id;
        }

        return $ids;
    }

    private function admin(int $roleId): void
    {
        $admin = User::firstOrCreate(
            ['email' => 'admin@pragyan.edu.np'],
            ['name' => 'School Admin', 'password' => Hash::make(self::PASSWORD), 'status' => 1],
        );

        $admin->forceFill(['role_id' => $admin->role_id ?? $roleId])->save();
    }

    /**
     * Keeps any existing bell schedule; only seeds one when there is none.
     *
     * @return array<int, Period>
     */
    private function periods(): array
    {
        if (Period::exists()) {
            return Period::ordered()->get()->all();
        }

        foreach (self::PERIODS as $index => [$name, $start, $end, $type]) {
            Period::create([
                'name' => $name,
                'start_time' => $start,
                'end_time' => $end,
                'type' => $type,
                'sort_order' => $index + 1,
            ]);
        }

        return Period::ordered()->get()->all();
    }

    /**
     * @return array<int, Section>
     */
    private function sections(): array
    {
        $sections = [];

        foreach (self::SECTIONS as $className => $names) {
            $class = SchoolClass::firstOrCreate(['class_name' => $className], ['level' => 'Basic Level', 'is_active' => true]);

            foreach ($names as $name) {
                $sections[] = Section::firstOrCreate(
                    ['class_id' => $class->id, 'section_name' => $name],
                    ['room_number' => str_replace('Class ', '', $className).$name, 'is_active' => true],
                )->load('schoolClass');
            }
        }

        return $sections;
    }

    /**
     * @return array<string, Subject>
     */
    private function subjects(): array
    {
        $subjects = [];

        foreach (self::SUBJECTS as $code => [$name]) {
            $subjects[$code] = Subject::firstOrCreate(['code' => $code], ['name' => $name, 'max_marks' => 100, 'passing_marks' => 40]);
        }

        return $subjects;
    }

    /**
     * @return array<string, Teacher>
     */
    private function teachers(PortalUserProvisioner $provisioner): array
    {
        $teachers = [];

        foreach (self::SUBJECTS as $code => [$subjectName, $first, $last, $email]) {
            $teacher = Teacher::firstOrCreate(
                ['slug' => strtolower("{$first}-{$last}")],
                [
                    'first_name' => $first,
                    'last_name' => $last,
                    'email' => $email,
                    'specialization' => $subjectName,
                    'is_visible' => false,
                    'status' => 'active',
                ],
            );

            if (! $teacher->user_id) {
                $user = $provisioner->syncForPerson($teacher, $teacher->full_name, $email, 'teacher', ['password' => self::PASSWORD]);
                $teacher->forceFill(['user_id' => $user?->id])->save();
            }

            $teachers[$code] = $teacher;
        }

        return $teachers;
    }

    /**
     * Rooms are only for shared places classes take turns using; each class's own classroom is not one.
     */
    private function lab(): Room
    {
        return Room::firstOrCreate(['name' => 'Computer Lab'], ['type' => 'lab']);
    }

    /**
     * One demo student login per section.
     *
     * @param  array<int, Section>  $sections
     */
    private function students(array $sections, int $roleId): void
    {
        foreach ($sections as $section) {
            $code = strtolower((string) $section->room_number);
            $email = "student.{$code}@pragyan.edu.np";

            $user = User::firstOrCreate(
                ['email' => $email],
                ['name' => "Student {$section->label()}", 'password' => Hash::make(self::PASSWORD), 'status' => 1, 'role_id' => $roleId],
            );

            Student::updateOrCreate(
                ['adm_number' => 'TT-'.strtoupper($code)],
                [
                    'user_id' => $user->id,
                    'first_name' => 'Student',
                    'last_name' => strtoupper($code),
                    'email' => $email,
                    'gender' => 'Female',
                    'dob' => '2012-05-10',
                    'class_applied' => $section->schoolClass->class_name.' '.$section->section_name,
                    'school_class_id' => $section->class_id,
                    'section_id' => $section->id,
                ],
            );
        }
    }

    /**
     * Every subject gets an equal share of the week (6 lessons × 6 days / 6 subjects = 6 per week).
     *
     * @param  array<int, Section>  $sections
     * @param  array<string, Subject>  $subjects
     * @param  array<string, Teacher>  $teachers
     * @param  array<int, Period>  $periods
     */
    private function allocations(array $sections, array $subjects, array $teachers, TimetableService $service, array $periods): void
    {
        $lessonPeriods = count(array_filter($periods, fn (Period $p): bool => $p->isLesson()));
        $perWeek = max(1, intdiv($lessonPeriods * count($service->dayValues()), count($subjects)));

        foreach ($sections as $section) {
            foreach ($subjects as $code => $subject) {
                SubjectAllocation::updateOrCreate(
                    ['section_id' => $section->id, 'subject_id' => $subject->id],
                    ['teacher_id' => $teachers[$code]->id, 'periods_per_week' => $perWeek],
                );
            }
        }
    }

    /**
     * Latin-square rotation: in each slot section n takes subject (day + period + 2n) mod 6, so no
     * two sections share a subject (and therefore a teacher or the lab) in the same slot.
     *
     * @param  array<int, Section>  $sections
     * @param  array<string, Subject>  $subjects
     * @param  array<string, Teacher>  $teachers
     * @param  array<int, Period>  $periods
     */
    private function week(Timetable $timetable, array $sections, array $subjects, array $teachers, Room $lab, array $periods, TimetableService $service): void
    {
        $timetable->entries()->delete();

        $codes = array_keys($subjects);
        $lessons = array_values(array_filter($periods, fn (Period $p): bool => $p->isLesson()));

        foreach ($sections as $n => $section) {
            foreach ($service->dayValues() as $d => $day) {
                foreach ($lessons as $p => $period) {
                    $code = $codes[($d + $p + 2 * $n) % count($codes)];

                    $data = [
                        'section_id' => $section->id,
                        'day_of_week' => $day,
                        'period_id' => $period->id,
                        'subject_id' => $subjects[$code]->id,
                        'teacher_id' => $teachers[$code]->id,
                        'room_id' => $code === 'COMP' ? $lab->id : null,
                    ];

                    $service->assertCanSchedule($timetable, $data);
                    TimetableEntry::create($data + ['timetable_id' => $timetable->id]);
                }
            }
        }
    }
}
