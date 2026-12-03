<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SchoolClass extends Model
{
    use HasFactory;

    protected $table = 'classes';

    protected $fillable = [
        'class_name',
        'level',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function sections(): HasMany
    {
        return $this->hasMany(Section::class, 'class_id');
    }

    public function getNameAttribute(): string
    {
        return (string) ($this->attributes['class_name'] ?? '');
    }

    public function getSectionAttribute(): ?string
    {
        if ($this->relationLoaded('sections')) {
            return $this->sections->first()?->section_name;
        }

        return $this->sections()->orderBy('id')->value('section_name');
    }

    /**
     * Label shown in dropdowns / stored on students: "<class_name>" or "<class_name> <section_name>".
     */
    public static function findByLabel(?string $label): ?self
    {
        $label = trim((string) $label);

        if ($label === '') {
            return null;
        }

        $exact = static::where('class_name', $label)->first();
        if ($exact) {
            return $exact;
        }

        foreach (static::with('sections')->get() as $class) {
            foreach ($class->sections as $section) {
                if (strcasecmp(trim($class->class_name.' '.$section->section_name), $label) === 0) {
                    return $class;
                }
            }
        }

        return null;
    }
}
