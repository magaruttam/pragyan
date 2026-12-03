<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AdmissionInquiry extends Model
{
    use HasFactory;

    public const STATUSES = [
        'pending',
        'contacted',
        'admitted',
        'not_admitted',
    ];

    protected $fillable = [
        'student_name',
        'parent_name',
        'class',
        'email',
        'phone',
        'message',
        'status',
    ];
}
