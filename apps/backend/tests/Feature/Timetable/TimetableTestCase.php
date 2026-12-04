<?php

namespace Tests\Feature\Timetable;

use App\Models\Period;
use App\Models\Section;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\Timetable;
use App\Models\User;
use App\Models\UserRole;
use Database\Seeders\TimetableSeeder;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Shared fixtures for the timetable feature tests: every test starts from the TimetableSeeder data
 * (3 sections, 6 subjects/teachers, a published clash-free week) inside a rolled-back transaction.
 *
 * These tests use DatabaseTransactions on an already-migrated database because the full migration
 * history does not currently build from scratch (RefreshDatabase runs migrate:fresh). Run them with:
 * DB_CONNECTION=mysql DB_DATABASE=<migrated test db> php artisan test tests/Feature/Timetable
 */
abstract class TimetableTestCase extends TestCase
{
    use DatabaseTransactions;

    protected Timetable $published;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(TimetableSeeder::class);
        $this->published = Timetable::published()->firstOrFail();
    }

    protected function actingAsRole(string $role): User
    {
        $user = User::factory()->create([
            'role_id' => UserRole::firstOrCreate(['role' => $role])->id,
            'status' => 1,
        ]);
        Sanctum::actingAs($user);

        return $user;
    }

    protected function actingAsAdmin(): User
    {
        return $this->actingAsRole('admin');
    }

    protected function actingAsTeacherOf(string $subjectCode): Teacher
    {
        $teacher = $this->teacherFor($subjectCode);
        Sanctum::actingAs($teacher->user);

        return $teacher;
    }

    protected function actingAsStudentOf(Section $section): User
    {
        $user = $section->students()->firstOrFail()->user;
        Sanctum::actingAs($user);

        return $user;
    }

    protected function section(string $className, string $sectionName): Section
    {
        return Section::whereHas('schoolClass', fn ($q) => $q->where('class_name', $className))
            ->where('section_name', $sectionName)
            ->firstOrFail();
    }

    protected function subject(string $code): Subject
    {
        return Subject::where('code', $code)->firstOrFail();
    }

    protected function teacherFor(string $subjectCode): Teacher
    {
        return Teacher::where('specialization', $this->subject($subjectCode)->name)->firstOrFail();
    }

    protected function period(string $name): Period
    {
        return Period::where('name', $name)->firstOrFail();
    }

    protected function draft(string $name = 'Draft'): Timetable
    {
        return Timetable::create([
            'name' => $name,
            'academic_year' => $this->published->academic_year,
            'status' => Timetable::STATUS_DRAFT,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    protected function entryPayload(Timetable $timetable, Section $section, string $subjectCode, int $day, string $period, array $overrides = []): array
    {
        return $overrides + [
            'timetableId' => $timetable->id,
            'sectionId' => $section->id,
            'dayOfWeek' => $day,
            'periodId' => $this->period($period)->id,
            'subjectId' => $this->subject($subjectCode)->id,
            'teacherId' => $this->teacherFor($subjectCode)->id,
        ];
    }
}
