<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class NoticeAttachment extends Model
{
    protected $guarded = ['id'];

    /** @var list<string> */
    protected $appends = ['url'];

    public function notice(): BelongsTo
    {
        return $this->belongsTo(Notice::class);
    }

    public function getUrlAttribute(): string
    {
        return Storage::disk('r2')->url($this->file_path);
    }
}
