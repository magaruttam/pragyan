<?php

namespace Tests\Feature\Timetable;

use App\Models\Timetable;
use App\Models\TimetableEntry;

class TimetableAccessTest extends TimetableTestCase
{
    public function test_guest_is_rejected(): void
    {
        $this->getJson('/api/timetable')->assertUnauthorized();
    }

    public function test_user_without_a_role_is_forbidden(): void
    {
        $this->actingAsRole('nobody');

        $this->getJson('/api/timetable')->assertForbidden();
    }

    public function test_student_sees_own_section_without_any_filter(): void
    {
        $section = $this->section('Class 8', 'A');
        $this->actingAsStudentOf($section);

        $this->getJson('/api/timetable')
            ->assertOk()
            ->assertJsonPath('view.type', 'section')
            ->assertJsonPath('view.section.id', $section->id)
            ->assertJsonPath('timetable.id', $this->published->id)
            ->assertJsonCount(36, 'entries');
    }

    public function test_student_cannot_view_another_section(): void
    {
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $this->getJson('/api/timetable?sectionId='.$this->section('Class 9', 'A')->id)->assertForbidden();
    }

    public function test_student_cannot_view_a_teacher_timetable(): void
    {
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $this->getJson('/api/timetable?teacherId='.$this->teacherFor('MATH')->id)->assertForbidden();
    }

    public function test_student_cannot_open_a_draft_by_id(): void
    {
        $draft = $this->draft();
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $this->getJson('/api/timetable?timetableId='.$draft->id)->assertForbidden();
    }

    public function test_drafts_are_hidden_from_students_and_teachers(): void
    {
        $this->published->update(['status' => Timetable::STATUS_ARCHIVED]);
        $draft = $this->draft();
        TimetableEntry::create([
            'timetable_id' => $draft->id,
            'section_id' => $this->section('Class 8', 'A')->id,
            'day_of_week' => 0,
            'period_id' => $this->period('P1')->id,
            'subject_id' => $this->subject('MATH')->id,
            'teacher_id' => $this->teacherFor('MATH')->id,
        ]);

        $this->actingAsStudentOf($this->section('Class 8', 'A'));
        $this->getJson('/api/timetable')
            ->assertOk()
            ->assertJsonPath('timetable', null)
            ->assertJsonCount(0, 'entries');

        $this->actingAsTeacherOf('MATH');
        $this->getJson('/api/timetable')
            ->assertOk()
            ->assertJsonPath('timetable', null)
            ->assertJsonCount(0, 'entries');
    }

    public function test_student_without_a_section_gets_a_clear_message(): void
    {
        $this->actingAsRole('student');

        $this->getJson('/api/timetable')
            ->assertStatus(422)
            ->assertJsonPath('message', 'You have not been assigned to a class section yet. Please contact the school office.');
    }

    public function test_teacher_defaults_to_own_teacher_view(): void
    {
        $teacher = $this->actingAsTeacherOf('MATH');

        $this->getJson('/api/timetable')
            ->assertOk()
            ->assertJsonPath('view.type', 'teacher')
            ->assertJsonPath('view.teacher.id', $teacher->id)
            ->assertJsonCount(18, 'entries');
    }

    public function test_teacher_can_browse_any_section(): void
    {
        $this->actingAsTeacherOf('MATH');
        $section = $this->section('Class 9', 'A');

        $this->getJson('/api/timetable?sectionId='.$section->id)
            ->assertOk()
            ->assertJsonPath('view.section.id', $section->id)
            ->assertJsonCount(36, 'entries');
    }

    public function test_teacher_cannot_view_another_teacher(): void
    {
        $this->actingAsTeacherOf('MATH');

        $this->getJson('/api/timetable?teacherId='.$this->teacherFor('ENG')->id)->assertForbidden();
    }

    public function test_teacher_and_student_cannot_use_admin_endpoints(): void
    {
        $payload = $this->entryPayload($this->draft(), $this->section('Class 8', 'A'), 'MATH', 0, 'P1');

        foreach (['teacher', 'student'] as $role) {
            if ($role === 'teacher') {
                $this->actingAsTeacherOf('MATH');
            } else {
                $this->actingAsStudentOf($this->section('Class 8', 'A'));
            }

            $this->postJson('/api/admin/timetable-entries', $payload)->assertForbidden();
            $this->getJson('/api/admin/periods')->assertForbidden();
            $this->postJson("/api/admin/timetables/{$this->published->id}/publish")->assertForbidden();
            $this->getJson('/api/admin/subject-allocations')->assertForbidden();
        }
    }

    public function test_admin_can_view_a_draft_and_must_choose_a_filter(): void
    {
        $draft = $this->draft();
        $this->actingAsAdmin();

        $this->getJson('/api/timetable')->assertStatus(422);

        $this->getJson('/api/timetable?timetableId='.$draft->id.'&sectionId='.$this->section('Class 8', 'A')->id)
            ->assertOk()
            ->assertJsonPath('timetable.status', 'draft')
            ->assertJsonCount(0, 'entries');
    }

    public function test_options_depend_on_role(): void
    {
        $this->actingAsStudentOf($this->section('Class 8', 'A'));
        $this->getJson('/api/timetable/options')
            ->assertOk()
            ->assertJsonPath('role', 'student')
            ->assertJsonCount(0, 'sections')
            ->assertJsonCount(0, 'teachers');

        $this->actingAsTeacherOf('MATH');
        $this->getJson('/api/timetable/options')
            ->assertOk()
            ->assertJsonPath('role', 'teacher')
            ->assertJsonCount(0, 'teachers');

        $this->actingAsAdmin();
        $response = $this->getJson('/api/timetable/options')->assertOk()->assertJsonPath('role', 'admin');
        $this->assertGreaterThanOrEqual(6, count($response->json('teachers')));
        $this->assertGreaterThanOrEqual(3, count($response->json('sections')));

        $section8A = collect($response->json('sections'))->firstWhere('id', $this->section('Class 8', 'A')->id);
        $this->assertSame('Class 8', $section8A['className']);
        $this->assertSame($this->section('Class 8', 'A')->class_id, $section8A['classId']);
    }

    public function test_me_exposes_role_and_links(): void
    {
        $teacher = $this->actingAsTeacherOf('SCI');

        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('user.role', 'teacher')
            ->assertJsonPath('user.teacherId', $teacher->id);
    }
}
