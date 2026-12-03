<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Achievement extends Model
{
    protected $fillable = [
        'title',
        'category_id',
        'description',
        'competition_name',
        'achievement_date',
    ];

    protected $casts = [
        'achievement_date' => 'date:Y-m-d',
    ];

    public function category(): BelongsTo
    {
        return $this->belongsTo(AchievementCategory::class, 'category_id');
    }

    public function images(): HasMany
    {
        return $this->hasMany(AchievementImage::class);
    }
}
