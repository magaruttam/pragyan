<?php

namespace App\Http\Controllers;

use App\Models\AdmissionInquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicAdmissionInquiryController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'student_name' => ['required', 'string', 'max:150'],
            'parent_name' => ['required', 'string', 'max:150'],
            'class' => ['required', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:150'],
            'phone' => ['required', 'string', 'max:20'],
            'message' => ['nullable', 'string', 'max:2000'],
        ]);

        $inquiry = AdmissionInquiry::create([
            ...$validated,
            'status' => 'pending',
        ]);

        return response()->json([
            'message' => 'Thank you! Your admission inquiry has been submitted.',
            'inquiry' => $inquiry,
        ], 201);
    }
}
