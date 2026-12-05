<?php

namespace App\Http\Controllers;

use App\Models\Assignment;
use App\Models\AssignmentStudent;
use App\Models\AssignmentSubmissionFile;
use App\Models\User;
use App\Services\Assignments\AssignmentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Student hand-ins and teacher grading for one assignment.
 *
 * - Students submit and edit their own work while the assignment is published and not yet graded; late work is flagged, not refused.
 * - The owning teacher or an admin sees every student's row and grades it, including work handed in on paper (still "pending").
 */
class AssignmentSubmissionController extends Controller
{
    public function __construct(private AssignmentService $assignments) {}

    /**
     * GET /api/assignments/{assignment}/submissions — the whole section, one row per student.
     */
    public function index(Request $request, Assignment $assignment): JsonResponse
    {
        $this->assignments->assertCanManage($request->user(), $assignment);
        $this->assignments->syncRoster($assignment);

        $rows = $assignment->submissions()
            ->with(['student', 'files'])
            ->get()
            ->sortBy(fn (AssignmentStudent $row): string => str_pad((string) ($row->student?->roll_no ?? '9999'), 6, '0', STR_PAD_LEFT).' '.$row->student?->full_name, SORT_NATURAL)
            ->map(fn (AssignmentStudent $row): array => $this->assignments->formatSubmission($row, $assignment))
            ->values();

        return response()->json(['submissions' => $rows]);
    }

    /**
     * PUT /api/assignments/{assignment}/submissions/{submission} — marks and feedback.
     */
    public function grade(Request $request, Assignment $assignment, AssignmentStudent $submission): JsonResponse
    {
        $this->assignments->assertCanManage($request->user(), $assignment);

        if ((int) $submission->assignment_id !== (int) $assignment->id) {
            abort(404);
        }

        if ($assignment->isDraft()) {
            throw ValidationException::withMessages(['status' => 'Publish the assignment before grading it.']);
        }

        $maxMarks = $assignment->total_marks !== null ? (float) $assignment->total_marks : 1000;

        $validated = $request->validate([
            'marksObtained' => ['nullable', 'numeric', 'min:0', "max:{$maxMarks}"],
            'feedback' => ['nullable', 'string', 'max:5000'],
        ], [
            'marksObtained.max' => "Marks cannot be more than the total of {$maxMarks}.",
        ]);

        if (($validated['marksObtained'] ?? null) === null && blank($validated['feedback'] ?? null)) {
            throw ValidationException::withMessages(['marksObtained' => 'Give marks, feedback or both.']);
        }

        $submission->update([
            'marks_obtained' => $validated['marksObtained'] ?? null,
            'feedback' => filled($validated['feedback'] ?? null) ? trim($validated['feedback']) : null,
            'status' => AssignmentStudent::STATUS_GRADED,
            'graded_at' => now(),
        ]);

        return response()->json([
            'submission' => $this->assignments->formatSubmission($submission->load(['student', 'files']), $assignment),
        ]);
    }

    /**
     * POST /api/assignments/{assignment}/submission (multipart) — the signed-in student's own work.
     * Re-submitting replaces the text, adds new files and removes the ones listed.
     */
    public function submit(Request $request, Assignment $assignment): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $student = $user->student;

        if ($this->assignments->roleOf($user) !== 'student' || ! $student) {
            abort(403, 'Only students hand in assignments.');
        }

        $this->assignments->assertCanView($user, $assignment);

        if (! $assignment->isOpenForSubmissions()) {
            throw ValidationException::withMessages(['status' => 'This assignment is closed and no longer takes submissions.']);
        }

        $row = $this->assignments->rowForStudent($assignment, $student);

        if ($row->status === AssignmentStudent::STATUS_GRADED) {
            throw ValidationException::withMessages(['status' => 'Your work has already been graded, so it cannot be changed.']);
        }

        $validated = $request->validate([
            'answerText' => ['nullable', 'string', 'max:20000'],
            'files' => ['nullable', 'array', 'max:10'],
            'files.*' => AssignmentService::FILE_RULES,
            'remove_file_ids' => ['nullable', 'array'],
            'remove_file_ids.*' => ['integer'],
        ], [
            'files.*.mimes' => 'Files must be PDF, Word or an image (JPG, PNG, WebP).',
            'files.*.max' => 'Each file must be 10 MB or smaller.',
        ]);

        $removeIds = $validated['remove_file_ids'] ?? [];
        $keptFiles = $row->files()->whereNotIn('id', $removeIds)->count();
        $newFiles = count($request->file('files', []));
        $answer = trim((string) ($validated['answerText'] ?? ''));

        if ($answer === '' && $keptFiles + $newFiles === 0) {
            throw ValidationException::withMessages(['answerText' => 'Write an answer or attach at least one file.']);
        }

        DB::transaction(function () use ($request, $row, $removeIds, $answer): void {
            $row->files()
                ->whereIn('id', $removeIds)
                ->get()
                ->each(function (AssignmentSubmissionFile $file): void {
                    $this->assignments->deleteFile($file->file_path);
                    $file->delete();
                });

            foreach ($this->assignments->storeFiles($request->file('files'), 'assignments/submissions', 'files') as $file) {
                $row->files()->create($file);
            }

            $row->update([
                'answer_text' => $answer !== '' ? $answer : null,
                'status' => AssignmentStudent::STATUS_SUBMITTED,
                'submitted_at' => now(),
            ]);
        });

        return response()->json([
            'submission' => $this->assignments->formatSubmission($row->fresh(['student', 'files']), $assignment),
        ]);
    }
}
