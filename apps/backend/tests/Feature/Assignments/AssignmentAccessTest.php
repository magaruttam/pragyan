<?php

namespace Tests\Feature\Assignments;

use App\Models\Assignment;

class AssignmentAccessTest extends AssignmentsTestCase
{
    public function test_teacher_can_create_an_assignment_for_a_section_and_subject_they_teach(): void
    {
        $teacher = $this->actingAsTeacherOf('MATH');
        $section = $this->section('Class 8', 'A');

        $this->postJson('/api/assignments', $this->payload($section, 'MATH'))
            ->assertCreated()
            ->assertJsonPath('assignment.status', 'draft')
            ->assertJsonPath('assignment.teacherId', $teacher->id)
            ->assertJsonPath('assignment.classId', $section->class_id)
            ->assertJsonPath('assignment.sectionId', $section->id);
    }

    public function test_teacher_cannot_create_an_assignment_for_a_subject_they_do_not_teach(): void
    {
        $this->actingAsTeacherOf('MATH');

        $this->postJson('/api/assignments', $this->payload($this->section('Class 8', 'A'), 'SCI'))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('sectionId');
    }

    public function test_admin_creates_an_assignment_owned_by_the_allocated_teacher(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/assignments', $this->payload($this->section('Class 8', 'A'), 'SCI'))
            ->assertCreated()
            ->assertJsonPath('assignment.teacherId', $this->teacherFor('SCI')->id);
    }

    public function test_due_date_must_be_in_the_future(): void
    {
        $this->actingAsTeacherOf('MATH');

        $this->postJson('/api/assignments', $this->payload($this->section('Class 8', 'A'), 'MATH', ['dueAt' => now()->subDay()->toIso8601String()]))
            ->assertJsonValidationErrors('dueAt');
    }

    public function test_options_list_only_the_teachers_own_allocations(): void
    {
        $this->actingAsTeacherOf('MATH');
        $mathId = $this->subject('MATH')->id;

        $options = $this->getJson('/api/assignments/options')->assertOk()->json('options');

        $this->assertNotEmpty($options);
        $this->assertSame([$mathId], array_values(array_unique(array_column($options, 'subjectId'))));
    }

    public function test_student_cannot_create_or_list_options(): void
    {
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $this->postJson('/api/assignments', $this->payload($this->section('Class 8', 'A'), 'MATH'))->assertForbidden();
        $this->getJson('/api/assignments/options')->assertForbidden();
    }

    public function test_teacher_sees_only_their_own_assignments(): void
    {
        $section = $this->section('Class 8', 'A');
        $mine = $this->makeAssignment($section, 'MATH');
        $other = $this->makeAssignment($section, 'SCI');
        $this->actingAsTeacherOf('MATH');

        $ids = array_column($this->getJson('/api/assignments')->assertOk()->json('assignments'), 'id');

        $this->assertContains($mine->id, $ids);
        $this->assertNotContains($other->id, $ids);
        $this->getJson("/api/assignments/{$other->id}")->assertNotFound();
        $this->putJson("/api/assignments/{$other->id}", $this->payload($section, 'SCI'))->assertForbidden();
    }

    public function test_admin_sees_every_assignment(): void
    {
        $a = $this->makeAssignment($this->section('Class 8', 'A'), 'MATH');
        $b = $this->makeAssignment($this->section('Class 8', 'B'), 'SCI');
        $this->actingAsAdmin();

        $ids = array_column($this->getJson('/api/assignments')->assertOk()->json('assignments'), 'id');

        $this->assertContains($a->id, $ids);
        $this->assertContains($b->id, $ids);
    }

    public function test_student_sees_only_published_assignments_of_their_own_section(): void
    {
        $own = $this->makeAssignment($this->section('Class 8', 'A'), 'MATH', Assignment::STATUS_PUBLISHED);
        $draft = $this->makeAssignment($this->section('Class 8', 'A'), 'MATH');
        $otherSection = $this->makeAssignment($this->section('Class 8', 'B'), 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $list = $this->getJson('/api/assignments')->assertOk()->json('assignments');
        $ids = array_column($list, 'id');

        $this->assertSame([$own->id], array_values(array_intersect($ids, [$own->id, $draft->id, $otherSection->id])));
        $this->assertSame('pending', collect($list)->firstWhere('id', $own->id)['mySubmission']['status']);
        $this->assertArrayNotHasKey('counts', $list[0]);
        $this->getJson("/api/assignments/{$draft->id}")->assertNotFound();
        $this->getJson("/api/assignments/{$otherSection->id}")->assertNotFound();
    }

    public function test_student_cannot_see_the_class_submissions_or_grade(): void
    {
        $assignment = $this->makeAssignment($this->section('Class 8', 'A'), 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $this->getJson("/api/assignments/{$assignment->id}/submissions")->assertForbidden();
    }

    public function test_teacher_cannot_submit_work(): void
    {
        $assignment = $this->makeAssignment($this->section('Class 8', 'A'), 'MATH', Assignment::STATUS_PUBLISHED);
        $this->actingAsTeacherOf('MATH');

        $this->postJson("/api/assignments/{$assignment->id}/submission", ['answerText' => 'Hi'])->assertForbidden();
    }
}
