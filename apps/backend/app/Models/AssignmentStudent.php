<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One student's progress on an assignment: their answer, files, marks and feedback.
 */
class AssignmentStudent extends Model
{
    public const STATUS_PENDING = 'pending';

    public const STATUS_SUBMITTED = 'submitted';

    public const STATUS_GRADED = 'graded';

    public const STATUSES = [self::STATUS_PENDING, self::STATUS_SUBMITTED, self::STATUS_GRADED];

    protected $fillable = [
        'assignment_id',
        'student_id',
        'status',
        'answer_text',
        'submitted_at',
        'marks_obtained',
        'feedback',
        'graded_at',
    ];

    protected $casts = [
        'submitted_at' => 'datetime',
        'graded_at' => 'datetime',
        'marks_obtained' => 'decimal:2',
    ];

    public function assignment(): BelongsTo
    {
        return $this->belongsTo(Assignment::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function files(): HasMany
    {
        return $this->hasMany(AssignmentSubmissionFile::class)->orderBy('id');
    }

    /**
     * Handed in after the due date. Not stored, so moving the due date updates it.
     */
    public function isLate(Assignment $assignment): bool
    {
        return $this->submitted_at !== null && $this->submitted_at->greaterThan($assignment->due_at);
    }
}
