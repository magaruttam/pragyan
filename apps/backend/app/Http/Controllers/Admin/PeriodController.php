<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Period;
use App\Services\Timetable\TimetableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Bell schedule (lesson periods, breaks, assembly).
 */
class PeriodController extends Controller
{
    public function __construct(private TimetableService $timetables) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'periods' => $this->timetables->periods()->map(fn (Period $p): array => $this->timetables->formatPeriod($p))->values(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['sort_order'] ??= ((int) Period::max('sort_order')) + 1;

        $period = Period::create($data);

        return response()->json(['period' => $this->timetables->formatPeriod($period)], 201);
    }

    public function update(Request $request, Period $period): JsonResponse
    {
        $data = $this->validated($request, $period);

        if ($data['type'] !== Period::TYPE_LESSON && $period->entries()->exists()) {
            throw ValidationException::withMessages([
                'type' => "{$period->name} has lessons scheduled. Remove them before turning it into a {$data['type']}.",
            ]);
        }

        $period->update($data);

        return response()->json(['period' => $this->timetables->formatPeriod($period->fresh())]);
    }

    public function destroy(Period $period): JsonResponse
    {
        if ($period->entries()->exists()) {
            throw ValidationException::withMessages([
                'period' => "{$period->name} has lessons scheduled in a timetable. Remove them first.",
            ]);
        }

        $period->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * @return array{name: string, start_time: string, end_time: string, type: string, sort_order?: int|null}
     */
    private function validated(Request $request, ?Period $ignore = null): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50'],
            'start' => ['required', 'date_format:H:i'],
            'end' => ['required', 'date_format:H:i', 'after:start'],
            'type' => ['required', Rule::in(Period::TYPES)],
            'sortOrder' => ['nullable', 'integer', 'min:0', 'max:1000'],
        ]);

        $overlap = Period::query()
            ->when($ignore, fn ($q) => $q->whereKeyNot($ignore->id))
            ->get()
            ->first(fn (Period $p): bool => $p->startHm() < $validated['end'] && $validated['start'] < $p->endHm());

        if ($overlap) {
            throw ValidationException::withMessages([
                'start' => "This time overlaps {$overlap->name} ({$overlap->startHm()}–{$overlap->endHm()}).",
            ]);
        }

        return array_filter([
            'name' => $validated['name'],
            'start_time' => $validated['start'],
            'end_time' => $validated['end'],
            'type' => $validated['type'],
            'sort_order' => $validated['sortOrder'] ?? null,
        ], fn ($value): bool => $value !== null);
    }
}
