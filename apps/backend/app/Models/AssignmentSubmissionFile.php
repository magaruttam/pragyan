<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A file a student handed in for an assignment.
 */
class AssignmentSubmissionFile extends Model
{
    protected $guarded = ['id'];

    public function assignmentStudent(): BelongsTo
    {
        return $this->belongsTo(AssignmentStudent::class);
    }
}
