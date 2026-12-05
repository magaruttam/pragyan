<?php

namespace Database\Seeders;

use App\Models\Assignment;
use App\Models\AssignmentStudent;
use App\Models\Section;
use App\Models\SubjectAllocation;
use App\Services\Assignments\AssignmentService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/**
 * Sample assignments for Class 8-A on top of the TimetableSeeder data: one graded, one waiting for work, one draft.
 *
 * Safe to run more than once: assignments are matched by section and title.
 * Run with: php artisan db:seed --class=TimetableSeeder && php artisan db:seed --class=AssignmentSeeder
 */
class AssignmentSeeder extends Seeder
{
    /**
     * [subject code, title, description, due in days, total marks, status]
     *
     * @var array<int, array{0: string, 1: string, 2: string, 3: int, 4: ?int, 5: string}>
     */
    private const ASSIGNMENTS = [
        ['MATH', 'Fractions practice', 'Solve exercise 4.2, questions 1 to 10. Show your working.', -2, 20, Assignment::STATUS_PUBLISHED],
        ['SCI', 'Plant cell diagram', 'Draw and label a plant cell. Upload a photo of your drawing.', 4, 10, Assignment::STATUS_PUBLISHED],
        ['ENG', 'Book review', 'Write a 200-word review of the last book you read.', 7, null, Assignment::STATUS_DRAFT],
    ];

    public function run(AssignmentService $service): void
    {
        $section = Section::whereHas('schoolClass', fn ($q) => $q->where('class_name', 'Class 8'))
            ->where('section_name', 'A')
            ->first();

        if (! $section) {
            $this->command?->warn('Class 8-A not found. Run TimetableSeeder first.');

            return;
        }

        DB::transaction(function () use ($section, $service): void {
            foreach (self::ASSIGNMENTS as [$code, $title, $description, $dueInDays, $totalMarks, $status]) {
                $allocation = SubjectAllocation::where('section_id', $section->id)
                    ->whereHas('subject', fn ($q) => $q->where('code', $code))
                    ->first();

                if (! $allocation) {
                    $this->command?->warn("Skipped \"{$title}\": no {$code} allocation for Class 8-A. Run TimetableSeeder first.");

                    continue;
                }

                $assignment = Assignment::updateOrCreate(
                    ['section_id' => $section->id, 'title' => $title],
                    [
                        'teacher_id' => $allocation->teacher_id,
                        'class_id' => $section->class_id,
                        'subject_id' => $allocation->subject_id,
                        'description' => $description,
                        'due_at' => now()->addDays($dueInDays)->setTime(17, 0),
                        'total_marks' => $totalMarks,
                        'status' => $status,
                        'published_at' => $status === Assignment::STATUS_DRAFT ? null : now()->subDays(5),
                    ],
                );

                $service->syncRoster($assignment);

                if ($code === 'MATH') {
                    $this->gradeFirstStudent($assignment);
                }
            }
        });
    }

    /**
     * Show a finished hand-in: submitted on time, then graded with feedback.
     */
    private function gradeFirstStudent(Assignment $assignment): void
    {
        $row = $assignment->submissions()->orderBy('id')->first();

        $row?->update([
            'status' => AssignmentStudent::STATUS_GRADED,
            'answer_text' => "1. 3/4\n2. 5/8\n3. 1 1/2",
            'submitted_at' => $assignment->due_at->copy()->subDay(),
            'marks_obtained' => 17,
            'feedback' => 'Well done. Check question 7 again.',
            'graded_at' => now()->subDay(),
        ]);
    }
}
