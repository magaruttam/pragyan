<?php

namespace Tests\Feature\Assignments;

use App\Models\Assignment;
use App\Models\Section;
use App\Models\Student;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Feature\Timetable\TimetableTestCase;

/**
 * Assignment tests start from the TimetableSeeder data (sections 8-A, 8-B, 9-A, one teacher per subject,
 * one student login per section, subject allocations) inside a rolled-back transaction.
 *
 * Run on an already-migrated database, like the timetable tests:
 * DB_CONNECTION=mysql DB_DATABASE=<migrated test db> php artisan test tests/Feature/Assignments
 */
abstract class AssignmentsTestCase extends TimetableTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('r2');
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    protected function payload(Section $section, string $subjectCode, array $overrides = []): array
    {
        return $overrides + [
            'sectionId' => $section->id,
            'subjectId' => $this->subject($subjectCode)->id,
            'title' => 'Fractions worksheet',
            'description' => 'Do questions 1 to 10.',
            'dueAt' => now()->addDays(3)->toIso8601String(),
            'totalMarks' => 20,
        ];
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    protected function makeAssignment(Section $section, string $subjectCode, string $status = Assignment::STATUS_DRAFT, array $overrides = []): Assignment
    {
        return Assignment::create($overrides + [
            'teacher_id' => $this->teacherFor($subjectCode)->id,
            'class_id' => $section->class_id,
            'section_id' => $section->id,
            'subject_id' => $this->subject($subjectCode)->id,
            'title' => 'Homework',
            'due_at' => now()->addDays(2),
            'total_marks' => 10,
            'status' => $status,
            'published_at' => $status === Assignment::STATUS_DRAFT ? null : now(),
        ]);
    }

    protected function addStudent(Section $section, string $status = 'active'): Student
    {
        return Student::create([
            'adm_number' => 'AS-'.Str::upper(Str::random(8)),
            'first_name' => 'Extra',
            'last_name' => 'Student',
            'gender' => 'Male',
            'dob' => '2012-01-01',
            'class_applied' => $section->schoolClass->class_name.' '.$section->section_name,
            'school_class_id' => $section->class_id,
            'section_id' => $section->id,
            'status' => $status,
        ]);
    }
}
