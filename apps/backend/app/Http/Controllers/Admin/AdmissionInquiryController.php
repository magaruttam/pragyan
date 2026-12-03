<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdmissionInquiry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdmissionInquiryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->string('status')->toString();
        $search = trim($request->string('search')->toString());

        $query = AdmissionInquiry::query();

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('student_name', 'like', "%{$search}%")
                    ->orWhere('parent_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('class', 'like', "%{$search}%");
            });
        }

        $inquiries = $query->latest()->get();

        $counts = [
            'all' => AdmissionInquiry::count(),
            'pending' => AdmissionInquiry::where('status', 'pending')->count(),
            'contacted' => AdmissionInquiry::where('status', 'contacted')->count(),
            'admitted' => AdmissionInquiry::where('status', 'admitted')->count(),
            'not_admitted' => AdmissionInquiry::where('status', 'not_admitted')->count(),
        ];

        return response()->json([
            'inquiries' => $inquiries,
            'counts' => $counts,
        ]);
    }

    public function show(AdmissionInquiry $admissionInquiry): JsonResponse
    {
        return response()->json([
            'inquiry' => $admissionInquiry,
        ]);
    }

    public function updateStatus(Request $request, AdmissionInquiry $admissionInquiry): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(AdmissionInquiry::STATUSES)],
        ]);

        $admissionInquiry->update([
            'status' => $validated['status'],
        ]);

        return response()->json([
            'message' => 'Inquiry status updated successfully.',
            'inquiry' => $admissionInquiry,
        ]);
    }

    public function destroy(AdmissionInquiry $admissionInquiry): JsonResponse
    {
        $admissionInquiry->delete();

        return response()->json([
            'message' => 'Inquiry deleted successfully.',
        ]);
    }
}
