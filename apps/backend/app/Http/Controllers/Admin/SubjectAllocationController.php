<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SubjectAllocation;
use App\Models\Teacher;
use App\Models\Timetable;
use App\Models\TimetableEntry;
use App\Services\Timetable\TimetableService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Who teaches which subject to which section, and how many periods per week.
 */
class SubjectAllocationController extends Controller
{
    public function __construct(private TimetableService $timetables) {}

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sectionId' => ['nullable', 'integer', 'exists:sections,id'],
        ]);

        $allocations = SubjectAllocation::with(['subject', 'teacher', 'section.schoolClass'])
            ->when($validated['sectionId'] ?? null, fn ($q, $id) => $q->where('section_id', $id))
            ->get()
            ->sortBy(fn (SubjectAllocation $a): string => $a->section->label().' '.$a->subject->name, SORT_NATURAL)
            ->map(fn (SubjectAllocation $a): array => $this->format($a))
            ->values();

        return response()->json(['allocations' => $allocations]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sectionId' => ['required', 'integer', 'exists:sections,id'],
            'subjectId' => [
                'required', 'integer', 'exists:subjects,id',
                Rule::unique('subject_allocations', 'subject_id')->where('section_id', $request->input('sectionId')),
            ],
            'teacherId' => ['required', 'integer', 'exists:teachers,id'],
            'periodsPerWeek' => ['required', 'integer', 'min:1', 'max:60'],
        ], [
            'subjectId.unique' => 'This subject is already allocated to the section. Edit the existing allocation instead.',
        ]);

        $allocation = SubjectAllocation::create([
            'section_id' => $validated['sectionId'],
            'subject_id' => $validated['subjectId'],
            'teacher_id' => $validated['teacherId'],
            'periods_per_week' => $validated['periodsPerWeek'],
        ]);

        return response()->json(['allocation' => $this->format($allocation->load(['subject', 'teacher', 'section.schoolClass']))], 201);
    }

    /**
     * Only the teacher and periods/week can change. A new teacher takes over the section's
     * already-scheduled lessons for this subject in draft/published timetables, provided they are free.
     */
    public function update(Request $request, SubjectAllocation $subjectAllocation): JsonResponse
    {
        $validated = $request->validate([
            'teacherId' => ['required', 'integer', 'exists:teachers,id'],
            'periodsPerWeek' => ['required', 'integer', 'min:1', 'max:60'],
        ]);

        $newTeacherId = (int) $validated['teacherId'];

        DB::transaction(function () use ($subjectAllocation, $validated, $newTeacherId): void {
            if ($newTeacherId !== $subjectAllocation->teacher_id) {
                $this->reassignLessons($subjectAllocation, $newTeacherId);
            }

            $subjectAllocation->update([
                'teacher_id' => $newTeacherId,
                'periods_per_week' => $validated['periodsPerWeek'],
            ]);
        });

        return response()->json(['allocation' => $this->format($subjectAllocation->load(['subject', 'teacher', 'section.schoolClass']))]);
    }

    public function destroy(SubjectAllocation $subjectAllocation): JsonResponse
    {
        $subjectAllocation->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * Move existing lessons to the new teacher, or fail with the first clash found.
     */
    private function reassignLessons(SubjectAllocation $allocation, int $newTeacherId): void
    {
        $lessons = TimetableEntry::with(['timetable', 'period'])
            ->where('section_id', $allocation->section_id)
            ->where('subject_id', $allocation->subject_id)
            ->whereHas('timetable', fn ($q) => $q->where('status', '!=', Timetable::STATUS_ARCHIVED))
            ->get();

        foreach ($lessons as $lesson) {
            $clash = TimetableEntry::with('section.schoolClass')
                ->where('timetable_id', $lesson->timetable_id)
                ->where('teacher_id', $newTeacherId)
                ->where('day_of_week', $lesson->day_of_week)
                ->where('period_id', $lesson->period_id)
                ->first();

            if ($clash) {
                $teacher = $this->timetables->teacherShortName(Teacher::findOrFail($newTeacherId));
                $slot = $this->timetables->dayShort($lesson->day_of_week).' '.$lesson->period->name;

                throw ValidationException::withMessages([
                    'teacherId' => "{$teacher} is already teaching {$clash->section->label()} in {$slot} ({$lesson->timetable->name}).",
                ]);
            }
        }

        TimetableEntry::whereIn('id', $lessons->pluck('id'))->update(['teacher_id' => $newTeacherId]);
    }

    /**
     * @return array<string, mixed>
     */
    private function format(SubjectAllocation $allocation): array
    {
        return [
            'id' => $allocation->id,
            'sectionId' => $allocation->section_id,
            'section' => $allocation->section->label(),
            'subjectId' => $allocation->subject_id,
            'subject' => $allocation->subject->name,
            'colorIndex' => $this->timetables->colorIndex($allocation->subject_id),
            'teacherId' => $allocation->teacher_id,
            'teacher' => $allocation->teacher->full_name,
            'periodsPerWeek' => $allocation->periods_per_week,
        ];
    }
}
