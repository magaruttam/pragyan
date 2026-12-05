<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Timetable;
use App\Models\TimetableEntry;
use App\Services\Timetable\TimetableService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Create, change and remove single timetable cells. Clashes are checked before the DB unique keys.
 */
class TimetableEntryController extends Controller
{
    public function __construct(private TimetableService $timetables) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateEntry($request, true);
        $timetable = Timetable::findOrFail($validated['timetableId']);
        $data = $this->toAttributes($validated);

        $this->timetables->assertCanSchedule($timetable, $data);

        $entry = $this->persist(fn (): TimetableEntry => TimetableEntry::create($data + ['timetable_id' => $timetable->id]));

        return response()->json([
            'entry' => $this->timetables->formatEntry($entry->load(TimetableService::ENTRY_RELATIONS)),
        ], 201);
    }

    public function update(Request $request, TimetableEntry $timetableEntry): JsonResponse
    {
        $validated = $this->validateEntry($request, false);
        $data = $this->toAttributes($validated);

        $this->timetables->assertCanSchedule($timetableEntry->timetable, $data, $timetableEntry);

        $this->persist(fn (): bool => $timetableEntry->update($data));

        return response()->json([
            'entry' => $this->timetables->formatEntry($timetableEntry->fresh(TimetableService::ENTRY_RELATIONS)),
        ]);
    }

    public function destroy(TimetableEntry $timetableEntry): JsonResponse
    {
        if ($timetableEntry->timetable->status === Timetable::STATUS_ARCHIVED) {
            throw ValidationException::withMessages(['timetable' => 'Archived timetables cannot be edited.']);
        }

        $timetableEntry->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validateEntry(Request $request, bool $creating): array
    {
        return $request->validate([
            'timetableId' => [$creating ? 'required' : 'prohibited', 'integer', 'exists:timetables,id'],
            'sectionId' => ['required', 'integer', 'exists:sections,id'],
            'dayOfWeek' => ['required', 'integer', Rule::in($this->timetables->dayValues())],
            'periodId' => ['required', 'integer', 'exists:periods,id'],
            'subjectId' => ['required', 'integer', 'exists:subjects,id'],
            'teacherId' => ['required', 'integer', 'exists:teachers,id'],
            'roomId' => ['nullable', 'integer', 'exists:rooms,id'],
        ], [
            'dayOfWeek.in' => 'That day is not a school day.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array{section_id: int, day_of_week: int, period_id: int, subject_id: int, teacher_id: int, room_id: int|null}
     */
    private function toAttributes(array $validated): array
    {
        return [
            'section_id' => (int) $validated['sectionId'],
            'day_of_week' => (int) $validated['dayOfWeek'],
            'period_id' => (int) $validated['periodId'],
            'subject_id' => (int) $validated['subjectId'],
            'teacher_id' => (int) $validated['teacherId'],
            'room_id' => isset($validated['roomId']) ? (int) $validated['roomId'] : null,
        ];
    }

    /**
     * Run a write; a unique-key race becomes a readable 422 instead of a 500.
     *
     * @template T
     *
     * @param  callable(): T  $write
     * @return T
     */
    private function persist(callable $write): mixed
    {
        try {
            return $write();
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'slot' => 'That slot was just taken by another change. Refresh and try again.',
            ]);
        }
    }
}
