<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class AchievementImage extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'achievement_id',
        'image_key',
        'alt',
    ];

    public function achievement(): BelongsTo
    {
        return $this->belongsTo(Achievement::class);
    }

    public function imageUrl(): string
    {
        $path = trim((string) $this->image_key);
        if ($path === '') {
            return '';
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://') || str_starts_with($path, '/')) {
            return $path;
        }

        return Storage::disk('r2')->url($path);
    }
}
