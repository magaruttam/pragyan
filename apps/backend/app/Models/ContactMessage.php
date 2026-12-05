<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ContactMessage extends Model
{
    use HasFactory;

    public const STATUSES = [
        'pending',
        'replied',
        'resolved',
    ];

    protected $fillable = [
        'parent_name',
        'phone',
        'email',
        'grade',
        'message',
        'status',
    ];
}
