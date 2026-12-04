<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * One row of the bell schedule (a lesson period, break or assembly).
 */
class Period extends Model
{
    use HasFactory;

    public const TYPE_LESSON = 'lesson';

    public const TYPE_BREAK = 'break';

    public const TYPE_ASSEMBLY = 'assembly';

    /** @var array<int, string> */
    public const TYPES = [self::TYPE_LESSON, self::TYPE_BREAK, self::TYPE_ASSEMBLY];

    protected $fillable = [
        'name',
        'start_time',
        'end_time',
        'type',
        'sort_order',
    ];

    protected $casts = [
        'sort_order' => 'integer',
    ];

    public function entries(): HasMany
    {
        return $this->hasMany(TimetableEntry::class);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('sort_order')->orderBy('start_time');
    }

    public function isLesson(): bool
    {
        return $this->type === self::TYPE_LESSON;
    }

    /**
     * Time as "HH:MM" regardless of how the driver returns TIME columns.
     */
    public function startHm(): string
    {
        return substr((string) $this->start_time, 0, 5);
    }

    public function endHm(): string
    {
        return substr((string) $this->end_time, 0, 5);
    }
}
