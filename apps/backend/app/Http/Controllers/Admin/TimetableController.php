<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Section;
use App\Models\Timetable;
use App\Services\Timetable\TimetableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Timetable versions: create, rename, publish, archive, delete; plus editor helpers.
 */
class TimetableController extends Controller
{
    public function __construct(private TimetableService $timetables) {}

    public function index(): JsonResponse
    {
        $items = Timetable::withCount('entries')
            ->orderByDesc('academic_year')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Timetable $t): array => $this->format($t));

        return response()->json([
            'timetables' => $items,
            'academicYear' => $this->timetables->currentAcademicYear(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'academicYear' => ['nullable', 'string', 'max:20'],
            'copyFromId' => ['nullable', 'integer', 'exists:timetables,id'],
        ]);

        $timetable = DB::transaction(function () use ($validated): Timetable {
            $timetable = Timetable::create([
                'name' => $validated['name'],
                'academic_year' => $validated['academicYear'] ?? $this->timetables->currentAcademicYear(),
                'status' => Timetable::STATUS_DRAFT,
            ]);

            if (! empty($validated['copyFromId'])) {
                $source = Timetable::findOrFail($validated['copyFromId']);
                $now = now();
                $rows = $source->entries()->get()->map(fn ($e): array => [
                    'timetable_id' => $timetable->id,
                    'section_id' => $e->section_id,
                    'day_of_week' => $e->day_of_week,
                    'period_id' => $e->period_id,
                    'subject_id' => $e->subject_id,
                    'teacher_id' => $e->teacher_id,
                    'room_id' => $e->room_id,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                foreach (array_chunk($rows, 500) as $chunk) {
                    DB::table('timetable_entries')->insert($chunk);
                }
            }

            return $timetable;
        });

        return response()->json(['timetable' => $this->format($timetable->loadCount('entries'))], 201);
    }

    public function update(Request $request, Timetable $timetable): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'academicYear' => ['required', 'string', 'max:20'],
        ]);

        if ($timetable->isPublished() && $validated['academicYear'] !== $timetable->academic_year
            && $this->otherPublishedExists($validated['academicYear'], $timetable->id)) {
            throw ValidationException::withMessages([
                'academicYear' => "Another timetable is already published for {$validated['academicYear']}.",
            ]);
        }

        $timetable->update([
            'name' => $validated['name'],
            'academic_year' => $validated['academicYear'],
        ]);

        return response()->json(['timetable' => $this->format($timetable->loadCount('entries'))]);
    }

    public function destroy(Timetable $timetable): JsonResponse
    {
        if ($timetable->isPublished()) {
            throw ValidationException::withMessages([
                'timetable' => 'A published timetable cannot be deleted. Archive it first.',
            ]);
        }

        $timetable->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * Publish this version; any other published version for the same academic year is archived.
     */
    public function publish(Timetable $timetable): JsonResponse
    {
        DB::transaction(function () use ($timetable): void {
            Timetable::published()
                ->where('academic_year', $timetable->academic_year)
                ->whereKeyNot($timetable->id)
                ->update(['status' => Timetable::STATUS_ARCHIVED]);

            $timetable->update(['status' => Timetable::STATUS_PUBLISHED]);
        });

        return response()->json([
            'timetable' => $this->format($timetable->loadCount('entries')),
            'message' => 'Timetable published. Students and teachers can now see it.',
        ]);
    }

    public function archive(Timetable $timetable): JsonResponse
    {
        $timetable->update(['status' => Timetable::STATUS_ARCHIVED]);

        return response()->json(['timetable' => $this->format($timetable->loadCount('entries'))]);
    }

    /**
     * Move an archived version back to draft so it can be edited again.
     */
    public function restore(Timetable $timetable): JsonResponse
    {
        $timetable->update(['status' => Timetable::STATUS_DRAFT]);

        return response()->json(['timetable' => $this->format($timetable->loadCount('entries'))]);
    }

    /**
     * GET /api/admin/timetables/{timetable}/available?sectionId&subjectId&dayOfWeek&periodId[&entryId]
     */
    public function available(Request $request, Timetable $timetable): JsonResponse
    {
        $validated = $request->validate([
            'sectionId' => ['required', 'integer', 'exists:sections,id'],
            'subjectId' => ['nullable', 'integer', 'exists:subjects,id'],
            'dayOfWeek' => ['required', 'integer', Rule::in($this->timetables->dayValues())],
            'periodId' => ['required', 'integer', 'exists:periods,id'],
            'entryId' => ['nullable', 'integer', 'exists:timetable_entries,id'],
        ]);

        $teachers = ! empty($validated['subjectId'])
            ? $this->timetables->availableTeachers(
                $timetable,
                (int) $validated['sectionId'],
                (int) $validated['subjectId'],
                (int) $validated['dayOfWeek'],
                (int) $validated['periodId'],
                $validated['entryId'] ?? null,
            )
            : [];

        return response()->json([
            'teachers' => $teachers,
            'rooms' => $this->timetables->availableRooms(
                $timetable,
                (int) $validated['dayOfWeek'],
                (int) $validated['periodId'],
                $validated['entryId'] ?? null,
            ),
        ]);
    }

    /**
     * GET /api/admin/timetables/{timetable}/load?sectionId= — per-subject load for the side panel.
     */
    public function load(Request $request, Timetable $timetable): JsonResponse
    {
        $validated = $request->validate([
            'sectionId' => ['required', 'integer', 'exists:sections,id'],
        ]);

        $section = Section::findOrFail($validated['sectionId']);

        return response()->json([
            'load' => $this->timetables->loadSummary($timetable, $section),
            'lessonSlots' => $this->timetables->lessonSlotCount(),
        ]);
    }

    private function otherPublishedExists(string $academicYear, int $exceptId): bool
    {
        return Timetable::published()->where('academic_year', $academicYear)->whereKeyNot($exceptId)->exists();
    }

    /**
     * @return array{id: int, name: string, academicYear: string, status: string, entriesCount: int, updatedAt: string|null}
     */
    private function format(Timetable $timetable): array
    {
        return [
            'id' => $timetable->id,
            'name' => $timetable->name,
            'academicYear' => $timetable->academic_year,
            'status' => $timetable->status,
            'entriesCount' => (int) ($timetable->entries_count ?? 0),
            'updatedAt' => $timetable->updated_at?->toIso8601String(),
        ];
    }
}
