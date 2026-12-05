<?php

namespace Tests\Feature\Timetable;

use App\Models\Room;
use App\Models\Timetable;
use App\Models\TimetableEntry;
use Illuminate\Database\UniqueConstraintViolationException;

class TimetableClashTest extends TimetableTestCase
{
    public function test_admin_can_add_an_entry_to_an_empty_slot(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 8', 'A'), 'MATH', 0, 'P1'))
            ->assertCreated()
            ->assertJsonPath('entry.subject.name', 'Mathematics')
            ->assertJsonPath('entry.teacher.shortName', 'R. Sharma')
            ->assertJsonPath('entry.period.name', 'P1')
            ->assertJsonPath('entry.day', 0);
    }

    public function test_teacher_cannot_be_in_two_places_at_once(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 8', 'A'), 'MATH', 0, 'P2'))->assertCreated();

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 9', 'A'), 'MATH', 0, 'P2'))
            ->assertStatus(422)
            ->assertJsonPath('errors.teacherId.0', 'R. Sharma is already teaching Class 8-A in Sun P2.');
    }

    public function test_section_cannot_have_two_lessons_in_one_slot(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();
        $section = $this->section('Class 8', 'A');

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $section, 'MATH', 1, 'P1'))->assertCreated();

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $section, 'ENG', 1, 'P1'))
            ->assertStatus(422)
            ->assertJsonPath('errors.sectionId.0', 'Class 8-A already has Mathematics in Mon P1.');
    }

    public function test_room_cannot_be_double_booked(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();
        $lab = Room::where('name', 'Computer Lab')->firstOrFail();

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 8', 'A'), 'COMP', 2, 'P3', ['roomId' => $lab->id]))->assertCreated();

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 8', 'B'), 'SCI', 2, 'P3', ['roomId' => $lab->id]))
            ->assertStatus(422)
            ->assertJsonPath('errors.roomId.0', 'Computer Lab is already booked by Class 8-A in Tue P3.');
    }

    public function test_lessons_cannot_be_put_in_a_break_or_on_a_non_school_day(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();
        $section = $this->section('Class 8', 'A');

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $section, 'MATH', 0, 'Break'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('periodId');

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $section, 'MATH', 6, 'P1'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('dayOfWeek');
    }

    public function test_teacher_must_be_allocated_to_the_subject_for_the_section(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();

        $payload = $this->entryPayload($draft, $this->section('Class 8', 'A'), 'MATH', 0, 'P1', [
            'teacherId' => $this->teacherFor('ENG')->id,
        ]);

        $this->postJson('/api/admin/timetable-entries', $payload)
            ->assertStatus(422)
            ->assertJsonPath('errors.teacherId.0', 'H. Adhikari is not allocated to teach Mathematics in Class 8-A.');
    }

    public function test_an_entry_can_be_moved_without_clashing_with_itself(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();
        $section = $this->section('Class 8', 'A');

        $id = $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $section, 'MATH', 0, 'P1'))->json('entry.id');

        $update = $this->entryPayload($draft, $section, 'MATH', 0, 'P1', ['roomId' => Room::where('name', 'Computer Lab')->value('id')]);
        unset($update['timetableId']);
        $this->putJson("/api/admin/timetable-entries/{$id}", $update)->assertOk()->assertJsonPath('entry.room.name', 'Computer Lab');

        $update['periodId'] = $this->period('P4')->id;
        $this->putJson("/api/admin/timetable-entries/{$id}", $update)->assertOk()->assertJsonPath('entry.period.name', 'P4');

        $this->deleteJson("/api/admin/timetable-entries/{$id}")->assertOk();
        $this->assertDatabaseMissing('timetable_entries', ['id' => $id]);
    }

    public function test_database_constraints_block_clashes_even_without_the_service(): void
    {
        $draft = $this->draft();
        $row = [
            'timetable_id' => $draft->id,
            'section_id' => $this->section('Class 8', 'A')->id,
            'day_of_week' => 0,
            'period_id' => $this->period('P1')->id,
            'subject_id' => $this->subject('MATH')->id,
            'teacher_id' => $this->teacherFor('MATH')->id,
        ];
        TimetableEntry::create($row);

        $this->expectException(UniqueConstraintViolationException::class);
        TimetableEntry::create(['section_id' => $this->section('Class 9', 'A')->id] + $row);
    }

    public function test_available_teachers_excludes_busy_teachers(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();
        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 8', 'A'), 'MATH', 0, 'P1'))->assertCreated();

        $query = http_build_query([
            'sectionId' => $this->section('Class 9', 'A')->id,
            'subjectId' => $this->subject('MATH')->id,
            'dayOfWeek' => 0,
        ]);

        $this->getJson("/api/admin/timetables/{$draft->id}/available?{$query}&periodId=".$this->period('P1')->id)
            ->assertOk()
            ->assertJsonCount(0, 'teachers');

        $this->getJson("/api/admin/timetables/{$draft->id}/available?{$query}&periodId=".$this->period('P2')->id)
            ->assertOk()
            ->assertJsonCount(1, 'teachers')
            ->assertJsonPath('teachers.0.id', $this->teacherFor('MATH')->id);
    }

    public function test_archived_timetables_cannot_be_edited(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft();
        $draft->update(['status' => Timetable::STATUS_ARCHIVED]);

        $this->postJson('/api/admin/timetable-entries', $this->entryPayload($draft, $this->section('Class 8', 'A'), 'MATH', 0, 'P1'))
            ->assertStatus(422)
            ->assertJsonValidationErrors('timetable');
    }

    public function test_seeded_week_is_complete_and_clash_free(): void
    {
        $entries = $this->published->entries;

        $this->assertCount(108, $entries);
        $this->assertSame(0, $entries->groupBy(fn ($e) => "{$e->teacher_id}-{$e->day_of_week}-{$e->period_id}")->filter(fn ($g) => $g->count() > 1)->count());
        $this->assertSame(0, $entries->whereNotNull('room_id')->groupBy(fn ($e) => "{$e->room_id}-{$e->day_of_week}-{$e->period_id}")->filter(fn ($g) => $g->count() > 1)->count());
    }
}
