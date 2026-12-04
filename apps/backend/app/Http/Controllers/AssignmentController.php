<?php

namespace App\Http\Controllers;

use App\Models\Assignment;
use App\Models\AssignmentAttachment;
use App\Models\AssignmentStudent;
use App\Models\SubjectAllocation;
use App\Models\User;
use App\Services\Assignments\AssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Assignments set for a whole section.
 *
 * Access rules (enforced here, not in the UI):
 * - student: published and closed assignments of their own section, with only their own submission.
 * - teacher: the assignments they set, for a section and subject they are allocated.
 * - admin:   every assignment; a new one belongs to the teacher allocated to the section and subject.
 */
class AssignmentController extends Controller
{
    public function __construct(private AssignmentService $assignments) {}

    /**
     * GET /api/assignments?sectionId=&subjectId=&status=
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sectionId' => ['nullable', 'integer'],
            'subjectId' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(Assignment::STATUSES)],
        ]);

        /** @var User $user */
        $user = $request->user();
        $isStudent = $this->assignments->roleOf($user) === 'student';

        $assignments = $this->assignments->visibleTo($user)
            ->with(AssignmentService::RELATIONS)
            ->when($validated['sectionId'] ?? null, fn ($q, $id) => $q->where('section_id', $id))
            ->when($validated['subjectId'] ?? null, fn ($q, $id) => $q->where('subject_id', $id))
            ->when($validated['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->when(! $isStudent, fn ($q) => $q->withCount([
                'submissions as total_rows',
                'submissions as submitted_rows' => fn ($s) => $s->whereNotNull('submitted_at'),
                'submissions as graded_rows' => fn ($s) => $s->where('status', AssignmentStudent::STATUS_GRADED),
            ]))
            ->orderByDesc('due_at')
            ->get();

        $myRows = $isStudent && $user->student
            ? AssignmentStudent::with('files')
                ->where('student_id', $user->student->id)
                ->whereIn('assignment_id', $assignments->pluck('id'))
                ->get()
                ->keyBy('assignment_id')
            : collect();

        return response()->json([
            'assignments' => $assignments->map(fn (Assignment $assignment): array => $this->assignments->format($assignment) + ($isStudent
                ? ['mySubmission' => $this->studentSummary($assignment, $myRows->get($assignment->id))]
                : ['counts' => $this->assignments->formatCounts($assignment)]))->values(),
        ]);
    }

    /**
     * GET /api/assignments/options — the section and subject pairs the user may set work for.
     */
    public function options(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $options = SubjectAllocation::with(['section.schoolClass', 'subject', 'teacher'])
            ->when($this->assignments->roleOf($user) !== 'admin', fn ($q) => $q->where('teacher_id', $user->teacher?->id ?? 0))
            ->get()
            ->sortBy(fn (SubjectAllocation $a): string => $a->section->label().' '.$a->subject->name, SORT_NATURAL)
            ->map(fn (SubjectAllocation $a): array => [
                'sectionId' => $a->section_id,
                'section' => $a->section->label(),
                'subjectId' => $a->subject_id,
                'subject' => $a->subject->name,
                'teacherId' => $a->teacher_id,
                'teacher' => $a->teacher->full_name,
            ])
            ->values();

        return response()->json(['options' => $options]);
    }

    /**
     * GET /api/assignments/{assignment}
     */
    public function show(Request $request, Assignment $assignment): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->assignments->assertCanView($user, $assignment);
        $assignment->load(AssignmentService::RELATIONS);

        $payload = $this->assignments->format($assignment);

        if ($this->assignments->roleOf($user) === 'student') {
            $row = $user->student ? $this->assignments->rowForStudent($assignment, $user->student)->load('files') : null;
            $payload['mySubmission'] = $row ? $this->assignments->formatSubmission($row, $assignment) : null;
        } else {
            $this->assignments->syncRoster($assignment);
            $payload['counts'] = $this->countsFor($assignment);
        }

        return response()->json(['assignment' => $payload]);
    }

    /**
     * POST /api/assignments (multipart) — a draft, or published straight away with publish=1.
     */
    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $this->validateAssignment($request, creating: true);
        $allocation = $this->assignments->allocationFor($user, (int) $validated['sectionId'], (int) $validated['subjectId']);

        $assignment = DB::transaction(function () use ($request, $validated, $allocation): Assignment {
            $assignment = Assignment::create([
                'teacher_id' => $allocation->teacher_id,
                'class_id' => $allocation->section->class_id,
                'section_id' => $allocation->section_id,
                'subject_id' => $allocation->subject_id,
                'status' => Assignment::STATUS_DRAFT,
            ] + $this->toAttributes($validated));

            $this->addAttachments($request, $assignment);

            if ($request->boolean('publish')) {
                $this->publishAssignment($assignment);
            }

            return $assignment;
        });

        return response()->json(['assignment' => $this->assignments->format($assignment->load(AssignmentService::RELATIONS))], 201);
    }

    /**
     * PUT /api/assignments/{assignment} (sent as POST with _method=PUT for file uploads).
     * Section and subject are fixed once published; everything else stays editable.
     */
    public function update(Request $request, Assignment $assignment): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $this->assignments->assertCanManage($user, $assignment);
        $validated = $this->validateAssignment($request, creating: false);

        $sectionId = (int) $validated['sectionId'];
        $subjectId = (int) $validated['subjectId'];
        $movesTarget = $sectionId !== (int) $assignment->section_id || $subjectId !== (int) $assignment->subject_id;

        if ($movesTarget && ! $assignment->isDraft()) {
            throw ValidationException::withMessages([
                'sectionId' => 'The class and subject cannot change after the assignment is published.',
            ]);
        }

        $this->assertTotalCoversMarks($assignment, $validated['totalMarks'] ?? null);

        DB::transaction(function () use ($request, $user, $validated, $assignment, $movesTarget, $sectionId, $subjectId): void {
            $attributes = $this->toAttributes($validated);

            if ($movesTarget) {
                $allocation = $this->assignments->allocationFor($user, $sectionId, $subjectId);
                $attributes += [
                    'teacher_id' => $allocation->teacher_id,
                    'class_id' => $allocation->section->class_id,
                    'section_id' => $allocation->section_id,
                    'subject_id' => $allocation->subject_id,
                ];
            }

            $assignment->update($attributes);

            $assignment->attachments()
                ->whereIn('id', $validated['remove_attachment_ids'] ?? [])
                ->get()
                ->each(function (AssignmentAttachment $attachment): void {
                    $this->assignments->deleteFile($attachment->file_path);
                    $attachment->delete();
                });

            $this->addAttachments($request, $assignment);

            if ($request->boolean('publish') && $assignment->isDraft()) {
                $this->publishAssignment($assignment);
            }
        });

        return response()->json(['assignment' => $this->assignments->format($assignment->fresh(AssignmentService::RELATIONS))]);
    }

    public function destroy(Request $request, Assignment $assignment): JsonResponse
    {
        $this->assignments->assertCanManage($request->user(), $assignment);
        $this->assignments->deleteAssignment($assignment->load('attachments'));

        return response()->json(['deleted' => true]);
    }

    /**
     * POST /api/assignments/{assignment}/publish — students can see it; every student of the section gets a row.
     */
    public function publish(Request $request, Assignment $assignment): JsonResponse
    {
        $this->assignments->assertCanManage($request->user(), $assignment);

        if (! $assignment->isDraft()) {
            throw ValidationException::withMessages(['status' => 'Only a draft can be published.']);
        }

        DB::transaction(fn () => $this->publishAssignment($assignment));

        return $this->respondWith($assignment);
    }

    /**
     * POST /api/assignments/{assignment}/close — no more submissions; grading still works.
     */
    public function close(Request $request, Assignment $assignment): JsonResponse
    {
        return $this->moveStatus($request, $assignment, from: Assignment::STATUS_PUBLISHED, to: Assignment::STATUS_CLOSED);
    }

    /**
     * POST /api/assignments/{assignment}/reopen — accept submissions again.
     */
    public function reopen(Request $request, Assignment $assignment): JsonResponse
    {
        return $this->moveStatus($request, $assignment, from: Assignment::STATUS_CLOSED, to: Assignment::STATUS_PUBLISHED);
    }

    private function moveStatus(Request $request, Assignment $assignment, string $from, string $to): JsonResponse
    {
        $this->assignments->assertCanManage($request->user(), $assignment);

        if ($assignment->status !== $from) {
            throw ValidationException::withMessages(['status' => "Only a {$from} assignment can be moved to {$to}."]);
        }

        $assignment->update(['status' => $to]);

        return $this->respondWith($assignment);
    }

    private function publishAssignment(Assignment $assignment): void
    {
        $assignment->update([
            'status' => Assignment::STATUS_PUBLISHED,
            'published_at' => now(),
        ]);

        $this->assignments->syncRoster($assignment);
    }

    private function respondWith(Assignment $assignment): JsonResponse
    {
        $assignment->load(AssignmentService::RELATIONS);

        return response()->json([
            'assignment' => $this->assignments->format($assignment) + ['counts' => $this->countsFor($assignment)],
        ]);
    }

    /**
     * @return array{students: int, submitted: int, graded: int}
     */
    private function countsFor(Assignment $assignment): array
    {
        return [
            'students' => $assignment->submissions()->count(),
            'submitted' => $assignment->submissions()->whereNotNull('submitted_at')->count(),
            'graded' => $assignment->submissions()->where('status', AssignmentStudent::STATUS_GRADED)->count(),
        ];
    }

    /**
     * What a student's list needs about their own row: status, late, marks.
     *
     * @return array{status: string, late: bool, submittedAt: ?string, marksObtained: ?float}
     */
    private function studentSummary(Assignment $assignment, ?AssignmentStudent $row): array
    {
        return [
            'status' => $row->status ?? AssignmentStudent::STATUS_PENDING,
            'late' => $row?->isLate($assignment) ?? false,
            'submittedAt' => $row?->submitted_at?->toIso8601String(),
            'marksObtained' => $row?->marks_obtained !== null ? (float) $row->marks_obtained : null,
        ];
    }

    /**
     * Lowering the total below marks already given would leave impossible grades.
     */
    private function assertTotalCoversMarks(Assignment $assignment, mixed $totalMarks): void
    {
        if ($totalMarks === null) {
            return;
        }

        $highest = $assignment->submissions()->max('marks_obtained');

        if ($highest !== null && (float) $highest > (float) $totalMarks) {
            throw ValidationException::withMessages([
                'totalMarks' => "A student already has {$highest} marks. The total cannot be lower than that.",
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function validateAssignment(Request $request, bool $creating): array
    {
        return $request->validate([
            'sectionId' => ['required', 'integer', 'exists:sections,id'],
            'subjectId' => ['required', 'integer', 'exists:subjects,id'],
            'title' => ['required', 'string', 'max:200'],
            'description' => ['nullable', 'string', 'max:20000'],
            'dueAt' => array_filter(['required', 'date', $creating ? 'after:now' : null]),
            'totalMarks' => ['nullable', 'numeric', 'min:0', 'max:1000'],
            'publish' => ['nullable', 'boolean'],
            'attachments' => ['nullable', 'array', 'max:10'],
            'attachments.*' => AssignmentService::FILE_RULES,
            'remove_attachment_ids' => ['nullable', 'array'],
            'remove_attachment_ids.*' => ['integer'],
        ], [
            'dueAt.after' => 'The due date must be in the future.',
            'attachments.*.mimes' => 'Files must be PDF, Word or an image (JPG, PNG, WebP).',
            'attachments.*.max' => 'Each file must be 10 MB or smaller.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $validated
     * @return array<string, mixed>
     */
    private function toAttributes(array $validated): array
    {
        return [
            'title' => trim($validated['title']),
            'description' => filled($validated['description'] ?? null) ? trim($validated['description']) : null,
            // Normalise to the app timezone: Eloquent would otherwise store the wall-clock time of any offset sent.
            'due_at' => Carbon::parse($validated['dueAt'])->setTimezone(config('app.timezone')),
            'total_marks' => $validated['totalMarks'] ?? null,
        ];
    }

    private function addAttachments(Request $request, Assignment $assignment): void
    {
        foreach ($this->assignments->storeFiles($request->file('attachments'), 'assignments/files', 'attachments') as $file) {
            $assignment->attachments()->create($file);
        }
    }
}
