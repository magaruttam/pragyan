<?php

namespace App\Services\Assignments;

use App\Models\Assignment;
use App\Models\AssignmentAttachment;
use App\Models\AssignmentStudent;
use App\Models\AssignmentSubmissionFile;
use App\Models\Student;
use App\Models\SubjectAllocation;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Shared rules and JSON shapes for assignments, used by the assignment and submission controllers.
 */
class AssignmentService
{
    public const DISK = 'r2';

    /** Signed download links stay valid this long. */
    public const LINK_MINUTES = 10;

    public const FILE_RULES = ['file', 'mimes:pdf,jpg,jpeg,png,webp,doc,docx', 'max:10240'];

    public const RELATIONS = ['teacher', 'section.schoolClass', 'subject', 'attachments'];

    public function roleOf(User $user): ?string
    {
        return $user->roleNames()[0] ?? null;
    }

    /**
     * Assignments the user may open: admin all, teacher their own, student the published ones of their section.
     *
     * @return Builder<Assignment>
     */
    public function visibleTo(User $user): Builder
    {
        $query = Assignment::query();

        return match ($this->roleOf($user)) {
            'admin' => $query,
            'teacher' => $query->where('teacher_id', $user->teacher?->id ?? 0),
            'student' => $query
                ->where('section_id', $user->student?->section_id ?? 0)
                ->where('status', '!=', Assignment::STATUS_DRAFT),
            default => $query->whereRaw('1 = 0'),
        };
    }

    public function assertCanView(User $user, Assignment $assignment): void
    {
        if (! $this->visibleTo($user)->whereKey($assignment->id)->exists()) {
            abort(404);
        }
    }

    /**
     * Only the owning teacher or an admin may change an assignment or grade it.
     */
    public function assertCanManage(User $user, Assignment $assignment): void
    {
        $role = $this->roleOf($user);

        if ($role === 'admin') {
            return;
        }

        if ($role !== 'teacher' || ! $user->teacher || (int) $user->teacher->id !== (int) $assignment->teacher_id) {
            abort(403, 'Only the teacher who set this assignment can change it.');
        }
    }

    /**
     * The allocation that lets the user set work for this section and subject; its teacher owns the assignment.
     */
    public function allocationFor(User $user, int $sectionId, int $subjectId): SubjectAllocation
    {
        $allocation = SubjectAllocation::with('section')
            ->where('section_id', $sectionId)
            ->where('subject_id', $subjectId)
            ->when($this->roleOf($user) !== 'admin', fn ($q) => $q->where('teacher_id', $user->teacher?->id ?? 0))
            ->first();

        if (! $allocation) {
            throw ValidationException::withMessages([
                'sectionId' => $this->roleOf($user) === 'admin'
                    ? 'No teacher is allocated this subject for the section. Add a subject allocation first.'
                    : 'You can only set assignments for a section and subject you teach.',
            ]);
        }

        return $allocation;
    }

    /**
     * Give every active student of the section a row. Never removes rows, so work of students who moved is kept.
     */
    public function syncRoster(Assignment $assignment): void
    {
        if ($assignment->isDraft()) {
            return;
        }

        $existing = $assignment->submissions()->pluck('student_id');

        $missing = Student::where('section_id', $assignment->section_id)
            ->where('status', 'active')
            ->whereNotIn('id', $existing)
            ->pluck('id');

        foreach ($missing as $studentId) {
            AssignmentStudent::firstOrCreate(
                ['assignment_id' => $assignment->id, 'student_id' => $studentId],
                ['status' => AssignmentStudent::STATUS_PENDING],
            );
        }
    }

    /**
     * The student's own row, created on demand if they joined the section after publishing.
     */
    public function rowForStudent(Assignment $assignment, Student $student): AssignmentStudent
    {
        return AssignmentStudent::firstOrCreate(
            ['assignment_id' => $assignment->id, 'student_id' => $student->id],
            ['status' => AssignmentStudent::STATUS_PENDING],
        );
    }

    /**
     * @param  array<int, UploadedFile>|UploadedFile|null  $files
     * @return list<array{file_path: string, file_name: string, mime_type: ?string, file_size: int|false}>
     */
    public function storeFiles(array|UploadedFile|null $files, string $folder, string $field): array
    {
        $stored = [];

        foreach (is_array($files) ? $files : array_filter([$files]) as $file) {
            try {
                $path = $file->store($folder, self::DISK);
            } catch (\Throwable $e) {
                throw ValidationException::withMessages([$field => ['File upload failed: '.$e->getMessage()]]);
            }

            if (! $path) {
                throw ValidationException::withMessages([$field => ['File upload failed: storage returned an empty path.']]);
            }

            $stored[] = [
                'file_path' => $path,
                'file_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getClientMimeType(),
                'file_size' => $file->getSize(),
            ];
        }

        return $stored;
    }

    public function deleteFile(?string $path): void
    {
        $trimmed = trim((string) $path);

        if ($trimmed !== '' && Storage::disk(self::DISK)->exists($trimmed)) {
            Storage::disk(self::DISK)->delete($trimmed);
        }
    }

    /**
     * Remove an assignment with every file it and its submissions hold.
     */
    public function deleteAssignment(Assignment $assignment): void
    {
        foreach ($assignment->attachments as $attachment) {
            $this->deleteFile($attachment->file_path);
        }

        AssignmentSubmissionFile::whereIn('assignment_student_id', $assignment->submissions()->select('id'))
            ->pluck('file_path')
            ->each(fn (string $path) => $this->deleteFile($path));

        $assignment->delete();
    }

    /**
     * @return array<string, mixed>
     */
    public function format(Assignment $assignment): array
    {
        return [
            'id' => $assignment->id,
            'title' => $assignment->title,
            'description' => $assignment->description ?? '',
            'status' => $assignment->status,
            'dueAt' => $assignment->due_at->toIso8601String(),
            'overdue' => $assignment->due_at->isPast(),
            'totalMarks' => $assignment->total_marks !== null ? (float) $assignment->total_marks : null,
            'publishedAt' => $assignment->published_at?->toIso8601String(),
            'classId' => $assignment->class_id,
            'sectionId' => $assignment->section_id,
            'section' => $assignment->section->label(),
            'subjectId' => $assignment->subject_id,
            'subject' => $assignment->subject->name,
            'teacherId' => $assignment->teacher_id,
            'teacher' => $assignment->teacher->full_name,
            'attachments' => $assignment->attachments->map(fn (AssignmentAttachment $file): array => $this->formatFile($file))->all(),
            'createdAt' => $assignment->created_at?->toIso8601String(),
        ];
    }

    /**
     * Progress counts for the teacher's list; expects withCount aliases total_rows, submitted_rows, graded_rows.
     *
     * @return array{students: int, submitted: int, graded: int}
     */
    public function formatCounts(Assignment $assignment): array
    {
        return [
            'students' => (int) ($assignment->total_rows ?? 0),
            'submitted' => (int) ($assignment->submitted_rows ?? 0),
            'graded' => (int) ($assignment->graded_rows ?? 0),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function formatSubmission(AssignmentStudent $row, Assignment $assignment): array
    {
        return [
            'id' => $row->id,
            'studentId' => $row->student_id,
            'student' => $row->student?->full_name ?? '',
            'rollNo' => $row->student?->roll_no,
            'status' => $row->status,
            'late' => $row->isLate($assignment),
            'answerText' => $row->answer_text ?? '',
            'submittedAt' => $row->submitted_at?->toIso8601String(),
            'marksObtained' => $row->marks_obtained !== null ? (float) $row->marks_obtained : null,
            'feedback' => $row->feedback ?? '',
            'gradedAt' => $row->graded_at?->toIso8601String(),
            'files' => $row->files->map(fn (AssignmentSubmissionFile $file): array => $this->formatFile($file))->all(),
        ];
    }

    /**
     * @return array{id: int, url: string, name: string, mimeType: ?string, size: ?int}
     */
    public function formatFile(AssignmentAttachment|AssignmentSubmissionFile $file): array
    {
        return [
            'id' => $file->id,
            'url' => $this->fileUrl($file->file_path),
            'name' => $file->file_name,
            'mimeType' => $file->mime_type,
            'size' => $file->file_size !== null ? (int) $file->file_size : null,
        ];
    }

    /**
     * A short-lived signed link, so student work is not reachable by a permanent public URL.
     */
    private function fileUrl(string $path): string
    {
        $disk = Storage::disk(self::DISK);

        return $disk->providesTemporaryUrls()
            ? $disk->temporaryUrl($path, now()->addMinutes(self::LINK_MINUTES))
            : $disk->url($path);
    }
}
