<?php

namespace App\Services\Timetable;

use App\Models\Period;
use App\Models\Room;
use App\Models\Section;
use App\Models\Setting;
use App\Models\Subject;
use App\Models\SubjectAllocation;
use App\Models\Teacher;
use App\Models\Timetable;
use App\Models\TimetableEntry;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Builds timetable grids and enforces the scheduling rules (no clashes, allocations, lesson periods only).
 */
class TimetableService
{
    /**
     * Relations needed to format an entry.
     *
     * @var array<int, string>
     */
    public const ENTRY_RELATIONS = ['period', 'subject', 'teacher', 'section.schoolClass', 'room'];

    /**
     * Working days, in week order.
     *
     * @return array<int, array{value: int, label: string, short: string}>
     */
    public function days(): array
    {
        $configured = Setting::get('timetable_days');
        $values = $configured !== null && trim((string) $configured) !== ''
            ? array_map('intval', explode(',', (string) $configured))
            : (array) config('timetable.days', [0, 1, 2, 3, 4, 5]);

        $labels = (array) config('timetable.day_labels', []);

        return collect($values)
            ->filter(fn (int $day): bool => $day >= 0 && $day <= 6)
            ->unique()
            ->values()
            ->map(fn (int $day): array => [
                'value' => $day,
                'label' => (string) ($labels[$day] ?? "Day {$day}"),
                'short' => substr((string) ($labels[$day] ?? "D{$day}"), 0, 3),
            ])
            ->all();
    }

    /**
     * @return array<int, int>
     */
    public function dayValues(): array
    {
        return array_column($this->days(), 'value');
    }

    public function dayShort(int $day): string
    {
        $labels = (array) config('timetable.day_labels', []);

        return substr((string) ($labels[$day] ?? "D{$day}"), 0, 3);
    }

    public function currentAcademicYear(): string
    {
        $year = trim((string) Setting::get('academic_year', ''));

        return $year !== '' ? $year : current_academic_year();
    }

    /**
     * The published timetable students and teachers see: current academic year first, else the latest published.
     */
    public function publishedTimetable(): ?Timetable
    {
        return Timetable::published()->where('academic_year', $this->currentAcademicYear())->latest('id')->first()
            ?? Timetable::published()->latest('updated_at')->latest('id')->first();
    }

    /**
     * Timetable an admin works with when none is chosen: the published one, else the newest draft.
     */
    public function defaultAdminTimetable(): ?Timetable
    {
        return $this->publishedTimetable()
            ?? Timetable::where('status', Timetable::STATUS_DRAFT)->latest('id')->first()
            ?? Timetable::latest('id')->first();
    }

    /**
     * @return Collection<int, Period>
     */
    public function periods(): Collection
    {
        return Period::ordered()->get();
    }

    /**
     * @return array{id: int, name: string, start: string, end: string, type: string, sortOrder: int}
     */
    public function formatPeriod(Period $period): array
    {
        return [
            'id' => $period->id,
            'name' => $period->name,
            'start' => $period->startHm(),
            'end' => $period->endHm(),
            'type' => $period->type,
            'sortOrder' => $period->sort_order,
        ];
    }

    /**
     * @return array{id: int, name: string, academicYear: string, status: string}|null
     */
    public function formatTimetable(?Timetable $timetable): ?array
    {
        if (! $timetable) {
            return null;
        }

        return [
            'id' => $timetable->id,
            'name' => $timetable->name,
            'academicYear' => $timetable->academic_year,
            'status' => $timetable->status,
        ];
    }

    /**
     * The single entry shape shared by the class and teacher views.
     *
     * @return array<string, mixed>
     */
    public function formatEntry(TimetableEntry $entry): array
    {
        return [
            'id' => $entry->id,
            'day' => $entry->day_of_week,
            'period' => $this->formatPeriod($entry->period),
            'subject' => [
                'id' => $entry->subject->id,
                'name' => $entry->subject->name,
                'code' => $entry->subject->code,
                'colorIndex' => $this->colorIndex($entry->subject_id),
            ],
            'teacher' => [
                'id' => $entry->teacher->id,
                'name' => $entry->teacher->full_name,
                'shortName' => $this->teacherShortName($entry->teacher),
            ],
            'section' => [
                'id' => $entry->section->id,
                'label' => $entry->section->label(),
            ],
            'room' => $entry->room ? ['id' => $entry->room->id, 'name' => $entry->room->name] : null,
        ];
    }

    /**
     * Stable palette slot per subject so a subject keeps its colour everywhere.
     */
    public function colorIndex(int $subjectId): int
    {
        return $subjectId % 8;
    }

    public function teacherShortName(Teacher $teacher): string
    {
        $first = trim((string) $teacher->first_name);
        $last = trim((string) $teacher->last_name);

        if ($first === '' || $last === '') {
            return trim($first.' '.$last);
        }

        return mb_substr($first, 0, 1).'. '.$last;
    }

    /**
     * Class (section) view.
     *
     * @return array<string, mixed>
     */
    public function sectionView(?Timetable $timetable, Section $section): array
    {
        $section->loadMissing('schoolClass');

        $entries = $timetable
            ? $timetable->entries()->where('section_id', $section->id)->with(self::ENTRY_RELATIONS)->get()
            : collect();

        return $this->baseView($timetable) + [
            'view' => [
                'type' => 'section',
                'section' => ['id' => $section->id, 'label' => $section->label()],
            ],
            'entries' => $this->sortEntries($entries)->map(fn (TimetableEntry $e): array => $this->formatEntry($e))->values()->all(),
        ];
    }

    /**
     * Teacher view, with weekly load and free-period counts.
     *
     * @return array<string, mixed>
     */
    public function teacherView(?Timetable $timetable, Teacher $teacher): array
    {
        $entries = $timetable
            ? $timetable->entries()->where('teacher_id', $teacher->id)->with(self::ENTRY_RELATIONS)->get()
            : collect();

        $lessonSlots = $this->lessonSlotCount();
        $total = $entries->count();

        return $this->baseView($timetable) + [
            'view' => [
                'type' => 'teacher',
                'teacher' => [
                    'id' => $teacher->id,
                    'name' => $teacher->full_name,
                    'shortName' => $this->teacherShortName($teacher),
                ],
            ],
            'entries' => $this->sortEntries($entries)->map(fn (TimetableEntry $e): array => $this->formatEntry($e))->values()->all(),
            'summary' => [
                'totalPeriods' => $total,
                'lessonSlots' => $lessonSlots,
                'freePeriods' => max(0, $lessonSlots - $total),
            ],
        ];
    }

    /**
     * Today's schedule for a section or teacher, with the current and next period.
     *
     * @return array<string, mixed>
     */
    public function todayView(?Timetable $timetable, ?Section $section, ?Teacher $teacher, ?CarbonImmutable $now = null): array
    {
        $now ??= CarbonImmutable::now((string) config('timetable.timezone', 'Asia/Kathmandu'));
        $day = $now->dayOfWeek;
        $isSchoolDay = in_array($day, $this->dayValues(), true);

        $view = $section ? $this->sectionView($timetable, $section) : $this->teacherView($timetable, $teacher);
        $byPeriod = collect($view['entries'])->where('day', $day)->keyBy(fn (array $e): int => $e['period']['id']);

        $time = $now->format('H:i');
        $currentId = null;
        $nextId = null;
        $slots = [];

        foreach ($this->periods() as $period) {
            if ($isSchoolDay) {
                if ($currentId === null && $period->startHm() <= $time && $time < $period->endHm()) {
                    $currentId = $period->id;
                } elseif ($nextId === null && $period->startHm() > $time) {
                    $nextId = $period->id;
                }
            }

            $slots[] = [
                'period' => $this->formatPeriod($period),
                'entry' => $byPeriod->get($period->id),
            ];
        }

        return [
            'timetable' => $view['timetable'],
            'view' => $view['view'],
            'date' => $now->toDateString(),
            'now' => $time,
            'day' => [
                'value' => $day,
                'label' => (string) (config('timetable.day_labels')[$day] ?? ''),
            ],
            'isSchoolDay' => $isSchoolDay,
            'currentPeriodId' => $currentId,
            'nextPeriodId' => $nextId,
            'slots' => $isSchoolDay ? $slots : [],
        ];
    }

    /**
     * Number of lesson slots in the week (lesson periods × working days).
     */
    public function lessonSlotCount(): int
    {
        return Period::where('type', Period::TYPE_LESSON)->count() * count($this->dayValues());
    }

    /**
     * Validate an entry against every scheduling rule. Throws a ValidationException with readable messages.
     *
     * @param  array{section_id: int, day_of_week: int, period_id: int, subject_id: int, teacher_id: int, room_id?: int|null}  $data
     */
    public function assertCanSchedule(Timetable $timetable, array $data, ?TimetableEntry $ignore = null): void
    {
        $section = Section::with('schoolClass')->findOrFail($data['section_id']);
        $period = Period::findOrFail($data['period_id']);
        $subject = Subject::findOrFail($data['subject_id']);
        $teacher = Teacher::findOrFail($data['teacher_id']);
        $roomId = $data['room_id'] ?? null;
        $day = (int) $data['day_of_week'];
        $slot = $this->dayShort($day).' '.$period->name;

        if ($timetable->status === Timetable::STATUS_ARCHIVED) {
            throw ValidationException::withMessages(['timetable' => 'Archived timetables cannot be edited.']);
        }

        if (! in_array($day, $this->dayValues(), true)) {
            throw ValidationException::withMessages(['dayOfWeek' => 'That day is not a school day.']);
        }

        if (! $period->isLesson()) {
            throw ValidationException::withMessages(['periodId' => "{$period->name} is a {$period->type}, not a lesson period."]);
        }

        $allocation = SubjectAllocation::where('section_id', $section->id)->where('subject_id', $subject->id)->first();

        if (! $allocation) {
            throw ValidationException::withMessages([
                'subjectId' => "{$subject->name} is not allocated to {$section->label()}. Add a subject allocation first.",
            ]);
        }

        if ($allocation->teacher_id !== $teacher->id) {
            throw ValidationException::withMessages([
                'teacherId' => "{$this->teacherShortName($teacher)} is not allocated to teach {$subject->name} in {$section->label()}.",
            ]);
        }

        $slotQuery = fn () => TimetableEntry::query()
            ->where('timetable_id', $timetable->id)
            ->where('day_of_week', $day)
            ->where('period_id', $period->id)
            ->when($ignore, fn ($q) => $q->whereKeyNot($ignore->id));

        $sectionClash = $slotQuery()->where('section_id', $section->id)->with('subject')->first();
        if ($sectionClash) {
            throw ValidationException::withMessages([
                'sectionId' => "{$section->label()} already has {$sectionClash->subject->name} in {$slot}.",
            ]);
        }

        $teacherClash = $slotQuery()->where('teacher_id', $teacher->id)->with('section.schoolClass')->first();
        if ($teacherClash) {
            throw ValidationException::withMessages([
                'teacherId' => "{$this->teacherShortName($teacher)} is already teaching {$teacherClash->section->label()} in {$slot}.",
            ]);
        }

        if ($roomId) {
            $roomClash = $slotQuery()->where('room_id', $roomId)->with('section.schoolClass')->first();
            if ($roomClash) {
                $roomName = Room::whereKey($roomId)->value('name');
                throw ValidationException::withMessages([
                    'roomId' => "{$roomName} is already booked by {$roomClash->section->label()} in {$slot}.",
                ]);
            }
        }
    }

    /**
     * Teachers allocated to the subject for the section who are free in the slot.
     *
     * @return array<int, array{id: int, name: string, shortName: string}>
     */
    public function availableTeachers(Timetable $timetable, int $sectionId, int $subjectId, int $day, int $periodId, ?int $ignoreEntryId = null): array
    {
        $busy = TimetableEntry::where('timetable_id', $timetable->id)
            ->where('day_of_week', $day)
            ->where('period_id', $periodId)
            ->when($ignoreEntryId, fn ($q) => $q->whereKeyNot($ignoreEntryId))
            ->pluck('teacher_id');

        return SubjectAllocation::with('teacher')
            ->where('section_id', $sectionId)
            ->where('subject_id', $subjectId)
            ->whereNotIn('teacher_id', $busy)
            ->get()
            ->map(fn (SubjectAllocation $a): array => [
                'id' => $a->teacher->id,
                'name' => $a->teacher->full_name,
                'shortName' => $this->teacherShortName($a->teacher),
            ])
            ->values()
            ->all();
    }

    /**
     * Rooms not booked in the slot.
     *
     * @return array<int, array{id: int, name: string, type: string|null}>
     */
    public function availableRooms(Timetable $timetable, int $day, int $periodId, ?int $ignoreEntryId = null): array
    {
        $busy = TimetableEntry::where('timetable_id', $timetable->id)
            ->where('day_of_week', $day)
            ->where('period_id', $periodId)
            ->whereNotNull('room_id')
            ->when($ignoreEntryId, fn ($q) => $q->whereKeyNot($ignoreEntryId))
            ->pluck('room_id');

        return Room::whereNotIn('id', $busy)->orderBy('name')->get()
            ->map(fn (Room $r): array => ['id' => $r->id, 'name' => $r->name, 'type' => $r->type])
            ->all();
    }

    /**
     * Per-subject load for a section: allocated periods/week vs scheduled.
     *
     * @return array<int, array{subjectId: int, subject: string, colorIndex: int, teacher: string, allocated: int, scheduled: int, status: string}>
     */
    public function loadSummary(Timetable $timetable, Section $section): array
    {
        $scheduled = TimetableEntry::where('timetable_id', $timetable->id)
            ->where('section_id', $section->id)
            ->selectRaw('subject_id, COUNT(*) as total')
            ->groupBy('subject_id')
            ->pluck('total', 'subject_id');

        $rows = SubjectAllocation::with(['subject', 'teacher'])
            ->where('section_id', $section->id)
            ->get()
            ->map(function (SubjectAllocation $a) use ($scheduled): array {
                $count = (int) ($scheduled[$a->subject_id] ?? 0);

                return [
                    'subjectId' => $a->subject_id,
                    'subject' => $a->subject->name,
                    'colorIndex' => $this->colorIndex($a->subject_id),
                    'teacher' => $this->teacherShortName($a->teacher),
                    'allocated' => $a->periods_per_week,
                    'scheduled' => $count,
                    'status' => $this->loadStatus($count, $a->periods_per_week),
                ];
            });

        // Subjects scheduled without an allocation (e.g. allocation removed later) are always "over".
        $unallocated = $scheduled->keys()->diff($rows->pluck('subjectId'));
        if ($unallocated->isNotEmpty()) {
            Subject::whereIn('id', $unallocated)->get()->each(function (Subject $s) use ($rows, $scheduled): void {
                $rows->push([
                    'subjectId' => $s->id,
                    'subject' => $s->name,
                    'colorIndex' => $this->colorIndex($s->id),
                    'teacher' => '',
                    'allocated' => 0,
                    'scheduled' => (int) $scheduled[$s->id],
                    'status' => 'over',
                ]);
            });
        }

        return $rows->sortBy('subject')->values()->all();
    }

    private function loadStatus(int $scheduled, int $allocated): string
    {
        return match (true) {
            $scheduled < $allocated => 'under',
            $scheduled > $allocated => 'over',
            default => 'ok',
        };
    }

    /**
     * @return array{timetable: array<string, mixed>|null, days: array<int, array<string, mixed>>, periods: array<int, array<string, mixed>>}
     */
    private function baseView(?Timetable $timetable): array
    {
        return [
            'timetable' => $this->formatTimetable($timetable),
            'days' => $this->days(),
            'periods' => $this->periods()->map(fn (Period $p): array => $this->formatPeriod($p))->values()->all(),
        ];
    }

    /**
     * @param  Collection<int, TimetableEntry>  $entries
     * @return Collection<int, TimetableEntry>
     */
    private function sortEntries(Collection $entries): Collection
    {
        return $entries->sortBy([
            fn (TimetableEntry $a, TimetableEntry $b): int => $a->day_of_week <=> $b->day_of_week,
            fn (TimetableEntry $a, TimetableEntry $b): int => $a->period->sort_order <=> $b->period->sort_order,
        ])->values();
    }
}
