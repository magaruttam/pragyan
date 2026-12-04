<?php

namespace Tests\Feature\Assignments;

use App\Models\Assignment;
use App\Models\AssignmentStudent;
use App\Models\Student;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class AssignmentWorkflowTest extends AssignmentsTestCase
{
    public function test_publishing_gives_every_active_student_of_the_section_a_pending_row(): void
    {
        $section = $this->section('Class 8', 'A');
        $this->addStudent($section);
        $this->addStudent($section, 'left');
        $assignment = $this->makeAssignment($section, 'MATH');
        $this->actingAsTeacherOf('MATH');

        $this->postJson("/api/assignments/{$assignment->id}/publish")
            ->assertOk()
            ->assertJsonPath('assignment.status', 'published');

        $activeCount = Student::where('section_id', $section->id)->where('status', 'active')->count();
        $this->assertSame($activeCount, $assignment->submissions()->count());
        $this->assertSame($activeCount, $assignment->submissions()->where('status', 'pending')->count());
    }

    public function test_create_with_publish_flag_publishes_and_stores_teacher_files(): void
    {
        $this->actingAsTeacherOf('MATH');

        $response = $this->post('/api/assignments', $this->payload($this->section('Class 8', 'A'), 'MATH', [
            'publish' => '1',
            'attachments' => [UploadedFile::fake()->create('worksheet.pdf', 100, 'application/pdf')],
        ]), ['Accept' => 'application/json'])->assertCreated();

        $response->assertJsonPath('assignment.status', 'published')
            ->assertJsonPath('assignment.attachments.0.name', 'worksheet.pdf');

        $assignment = Assignment::findOrFail($response->json('assignment.id'));
        Storage::disk('r2')->assertExists($assignment->attachments()->first()->file_path);
        $this->assertGreaterThan(0, $assignment->submissions()->count());
    }

    public function test_students_who_join_later_are_added_when_the_teacher_opens_submissions(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH');
        $this->actingAsTeacherOf('MATH');
        $this->postJson("/api/assignments/{$assignment->id}/publish")->assertOk();
        $before = $assignment->submissions()->count();

        $newcomer = $this->addStudent($section);

        $rows = $this->getJson("/api/assignments/{$assignment->id}/submissions")->assertOk()->json('submissions');

        $this->assertCount($before + 1, $rows);
        $this->assertContains($newcomer->id, array_column($rows, 'studentId'));
    }

    public function test_section_and_subject_are_locked_after_publishing(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsTeacherOf('MATH');

        $this->putJson("/api/assignments/{$assignment->id}", $this->payload($this->section('Class 8', 'B'), 'MATH'))
            ->assertJsonValidationErrors('sectionId');

        $this->putJson("/api/assignments/{$assignment->id}", $this->payload($section, 'MATH', ['title' => 'Renamed']))
            ->assertOk()
            ->assertJsonPath('assignment.title', 'Renamed');
    }

    public function test_student_submits_text_and_a_file(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsStudentOf($section);

        $response = $this->post("/api/assignments/{$assignment->id}/submission", [
            'answerText' => 'My answers',
            'files' => [UploadedFile::fake()->image('page1.jpg')],
        ], ['Accept' => 'application/json'])->assertOk();

        $response->assertJsonPath('submission.status', 'submitted')
            ->assertJsonPath('submission.late', false)
            ->assertJsonPath('submission.answerText', 'My answers')
            ->assertJsonPath('submission.files.0.name', 'page1.jpg');

        $this->getJson("/api/assignments/{$assignment->id}")
            ->assertOk()
            ->assertJsonPath('assignment.mySubmission.status', 'submitted')
            ->assertJsonMissingPath('assignment.counts');
    }

    public function test_empty_submission_is_refused(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsStudentOf($section);

        $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => '  '])
            ->assertJsonValidationErrors('answerText');
    }

    public function test_work_after_the_due_date_is_accepted_and_flagged_late(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED, ['due_at' => now()->subHour()]);
        $this->actingAsStudentOf($section);

        $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => 'Sorry, late'])
            ->assertOk()
            ->assertJsonPath('submission.late', true);
    }

    public function test_closed_assignment_refuses_submissions_until_reopened(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsTeacherOf('MATH');
        $this->postJson("/api/assignments/{$assignment->id}/close")->assertOk()->assertJsonPath('assignment.status', 'closed');

        $this->actingAsStudentOf($section);
        $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => 'x'])
            ->assertJsonValidationErrors('status');

        $this->actingAsTeacherOf('MATH');
        $this->postJson("/api/assignments/{$assignment->id}/reopen")->assertOk()->assertJsonPath('assignment.status', 'published');

        $this->actingAsStudentOf($section);
        $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => 'x'])->assertOk();
    }

    public function test_teacher_grades_a_submission_and_the_student_sees_it(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsStudentOf($section);
        $rowId = $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => 'Done'])->json('submission.id');

        $this->actingAsTeacherOf('MATH');
        $this->putJson("/api/assignments/{$assignment->id}/submissions/{$rowId}", ['marksObtained' => 11])
            ->assertJsonValidationErrors('marksObtained');
        $this->putJson("/api/assignments/{$assignment->id}/submissions/{$rowId}", ['marksObtained' => 8.5, 'feedback' => 'Good work'])
            ->assertOk()
            ->assertJsonPath('submission.status', 'graded')
            ->assertJsonPath('submission.marksObtained', 8.5);

        $this->actingAsStudentOf($section);
        $this->getJson("/api/assignments/{$assignment->id}")
            ->assertJsonPath('assignment.mySubmission.marksObtained', 8.5)
            ->assertJsonPath('assignment.mySubmission.feedback', 'Good work');
        $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => 'Changed'])
            ->assertJsonValidationErrors('status');
    }

    public function test_teacher_can_grade_paper_work_that_was_never_submitted_online(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH');
        $this->actingAsTeacherOf('MATH');
        $this->postJson("/api/assignments/{$assignment->id}/publish")->assertOk();
        $row = $assignment->submissions()->firstOrFail();

        $this->putJson("/api/assignments/{$assignment->id}/submissions/{$row->id}", ['marksObtained' => 7])
            ->assertOk()
            ->assertJsonPath('submission.status', AssignmentStudent::STATUS_GRADED)
            ->assertJsonPath('submission.submittedAt', null);
    }

    public function test_grading_a_row_from_another_assignment_is_not_found(): void
    {
        $section = $this->section('Class 8', 'A');
        $first = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $second = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsTeacherOf('MATH');
        $this->getJson("/api/assignments/{$second->id}/submissions")->assertOk();
        $row = $second->submissions()->firstOrFail();

        $this->putJson("/api/assignments/{$first->id}/submissions/{$row->id}", ['marksObtained' => 5])->assertNotFound();
    }

    public function test_total_marks_cannot_drop_below_marks_already_given(): void
    {
        $section = $this->section('Class 8', 'A');
        $assignment = $this->makeAssignment($section, 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsTeacherOf('MATH');
        $this->getJson("/api/assignments/{$assignment->id}/submissions")->assertOk();
        $row = $assignment->submissions()->firstOrFail();
        $this->putJson("/api/assignments/{$assignment->id}/submissions/{$row->id}", ['marksObtained' => 9])->assertOk();

        $this->putJson("/api/assignments/{$assignment->id}", $this->payload($section, 'MATH', ['totalMarks' => 5]))
            ->assertJsonValidationErrors('totalMarks');
    }

    public function test_deleting_an_assignment_removes_its_files(): void
    {
        $this->actingAsTeacherOf('MATH');
        $id = $this->post('/api/assignments', $this->payload($this->section('Class 8', 'A'), 'MATH', [
            'attachments' => [UploadedFile::fake()->create('sheet.pdf', 10, 'application/pdf')],
        ]), ['Accept' => 'application/json'])->assertCreated()->json('assignment.id');
        $path = Assignment::findOrFail($id)->attachments()->first()->file_path;

        $this->deleteJson("/api/assignments/{$id}")->assertOk();

        $this->assertNull(Assignment::find($id));
        Storage::disk('r2')->assertMissing($path);
    }
}
