<?php

namespace Tests\Feature\Timetable;

use App\Models\Period;
use App\Models\SubjectAllocation;
use App\Models\Timetable;
use Carbon\CarbonImmutable;

class TimetableViewsTest extends TimetableTestCase
{
    /**
     * @var array<int, string>
     */
    private const ENTRY_KEYS = ['id', 'day', 'period', 'subject', 'teacher', 'section', 'room'];

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();

        parent::tearDown();
    }

    public function test_section_filter_returns_only_that_section(): void
    {
        $this->actingAsAdmin();
        $section = $this->section('Class 8', 'B');

        $entries = $this->getJson('/api/timetable?sectionId='.$section->id)
            ->assertOk()
            ->assertJsonStructure(['timetable', 'days', 'periods', 'view', 'entries' => ['*' => self::ENTRY_KEYS]])
            ->json('entries');

        $this->assertCount(36, $entries);
        $this->assertSame([$section->id], array_values(array_unique(array_column(array_column($entries, 'section'), 'id'))));
    }

    public function test_teacher_filter_returns_only_that_teacher_with_free_count(): void
    {
        $this->actingAsAdmin();
        $teacher = $this->teacherFor('NEP');

        $response = $this->getJson('/api/timetable?teacherId='.$teacher->id)
            ->assertOk()
            ->assertJsonStructure(['entries' => ['*' => self::ENTRY_KEYS], 'summary' => ['totalPeriods', 'lessonSlots', 'freePeriods']])
            ->assertJsonPath('summary.totalPeriods', 18)
            ->assertJsonPath('summary.lessonSlots', 36)
            ->assertJsonPath('summary.freePeriods', 18);

        $this->assertSame([$teacher->id], array_values(array_unique(array_column(array_column($response->json('entries'), 'teacher'), 'id'))));
    }

    public function test_breaks_come_from_periods_not_entries(): void
    {
        $this->actingAsAdmin();

        $response = $this->getJson('/api/timetable?sectionId='.$this->section('Class 8', 'A')->id)->assertOk();

        $this->assertContains('break', array_column($response->json('periods'), 'type'));
        $this->assertNotContains('break', array_column(array_column($response->json('entries'), 'period'), 'type'));
        $this->assertCount(6, $response->json('days'));
    }

    public function test_publishing_archives_the_previous_version_for_the_year(): void
    {
        $this->actingAsAdmin();
        $draft = $this->draft('Term 2');

        $this->postJson("/api/admin/timetables/{$draft->id}/publish")
            ->assertOk()
            ->assertJsonPath('timetable.status', 'published');

        $this->assertSame(Timetable::STATUS_ARCHIVED, $this->published->fresh()->status);
        $this->assertSame(1, Timetable::published()->where('academic_year', $draft->academic_year)->count());

        $this->actingAsStudentOf($this->section('Class 8', 'A'));
        $this->getJson('/api/timetable')->assertOk()->assertJsonPath('timetable.id', $draft->id);
    }

    public function test_published_timetable_cannot_be_deleted(): void
    {
        $this->actingAsAdmin();

        $this->deleteJson("/api/admin/timetables/{$this->published->id}")->assertStatus(422);
    }

    public function test_copying_a_version_copies_its_entries(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/timetables', ['name' => 'Copy', 'copyFromId' => $this->published->id])
            ->assertCreated()
            ->assertJsonPath('timetable.status', 'draft')
            ->assertJsonPath('timetable.entriesCount', 108);
    }

    public function test_load_summary_flags_under_and_ok(): void
    {
        $this->actingAsAdmin();
        $section = $this->section('Class 8', 'A');

        $load = collect($this->getJson("/api/admin/timetables/{$this->published->id}/load?sectionId={$section->id}")->assertOk()->json('load'));
        $this->assertCount(6, $load);
        $this->assertTrue($load->every(fn ($row) => $row['status'] === 'ok' && $row['scheduled'] === 6 && $row['allocated'] === 6));

        $this->published->entries()->where('section_id', $section->id)->where('subject_id', $this->subject('MATH')->id)->first()->delete();
        SubjectAllocation::where('section_id', $section->id)->where('subject_id', $this->subject('ENG')->id)->update(['periods_per_week' => 5]);

        $load = collect($this->getJson("/api/admin/timetables/{$this->published->id}/load?sectionId={$section->id}")->json('load'))->keyBy('subject');
        $this->assertSame('under', $load['Mathematics']['status']);
        $this->assertSame(5, $load['Mathematics']['scheduled']);
        $this->assertSame('over', $load['English']['status']);
    }

    public function test_today_shows_current_and_next_period(): void
    {
        // 2026-12-06 is a Sunday; 10:50 is inside P2 (10:45–11:30).
        CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-12-06 10:50', 'Asia/Kathmandu'));
        $this->actingAsStudentOf($this->section('Class 8', 'A'));

        $response = $this->getJson('/api/timetable/today')
            ->assertOk()
            ->assertJsonPath('isSchoolDay', true)
            ->assertJsonPath('day.value', 0)
            ->assertJsonPath('currentPeriodId', $this->period('P2')->id)
            ->assertJsonPath('nextPeriodId', $this->period('P3')->id);

        $this->assertCount(Period::count(), $response->json('slots'));
        $this->assertCount(6, array_filter($response->json('slots'), fn ($slot) => $slot['entry'] !== null));
    }

    public function test_today_on_a_weekend_has_no_slots(): void
    {
        // 2026-12-05 is a Saturday.
        CarbonImmutable::setTestNow(CarbonImmutable::parse('2026-12-05 11:00', 'Asia/Kathmandu'));
        $this->actingAsTeacherOf('MATH');

        $this->getJson('/api/timetable/today')
            ->assertOk()
            ->assertJsonPath('isSchoolDay', false)
            ->assertJsonPath('currentPeriodId', null)
            ->assertJsonCount(0, 'slots');
    }

    public function test_overlapping_periods_are_rejected(): void
    {
        $this->actingAsAdmin();

        $this->postJson('/api/admin/periods', ['name' => 'P7', 'start' => '14:30', 'end' => '15:15', 'type' => 'lesson'])
            ->assertStatus(422)
            ->assertJsonPath('errors.start.0', 'This time overlaps P6 (14:15–15:00).');

        $this->postJson('/api/admin/periods', ['name' => 'P7', 'start' => '15:00', 'end' => '15:45', 'type' => 'lesson'])
            ->assertCreated()
            ->assertJsonPath('period.start', '15:00');
    }

    public function test_changing_the_allocated_teacher_reassigns_lessons_or_reports_a_clash(): void
    {
        $this->actingAsAdmin();
        $section = $this->section('Class 8', 'A');
        $allocation = SubjectAllocation::where('section_id', $section->id)->where('subject_id', $this->subject('MATH')->id)->firstOrFail();

        // The English teacher is busy in other slots of this section, so taking over Maths must clash.
        $this->putJson("/api/admin/subject-allocations/{$allocation->id}", [
            'teacherId' => $this->teacherFor('ENG')->id,
            'periodsPerWeek' => 6,
        ])->assertStatus(422)->assertJsonValidationErrors('teacherId');

        // A brand-new teacher is free everywhere.
        $newTeacher = $this->teacherFor('ENG')->replicate(['user_id']);
        $newTeacher->fill(['slug' => 'new-teacher', 'first_name' => 'New', 'last_name' => 'Teacher'])->save();

        $this->putJson("/api/admin/subject-allocations/{$allocation->id}", [
            'teacherId' => $newTeacher->id,
            'periodsPerWeek' => 6,
        ])->assertOk()->assertJsonPath('allocation.teacherId', $newTeacher->id);

        $this->assertSame(6, $this->published->entries()->where('teacher_id', $newTeacher->id)->count());
    }
}
