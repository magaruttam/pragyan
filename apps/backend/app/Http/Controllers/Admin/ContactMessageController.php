<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ContactMessageController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = $request->string('status')->toString();
        $search = trim($request->string('search')->toString());

        $query = ContactMessage::query();

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('parent_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('grade', 'like', "%{$search}%")
                    ->orWhere('message', 'like', "%{$search}%");
            });
        }

        $messages = $query->latest()->get();

        $counts = [
            'all' => ContactMessage::count(),
            'pending' => ContactMessage::where('status', 'pending')->count(),
            'replied' => ContactMessage::where('status', 'replied')->count(),
            'resolved' => ContactMessage::where('status', 'resolved')->count(),
        ];

        return response()->json([
            'messages' => $messages,
            'counts' => $counts,
        ]);
    }

    public function show(ContactMessage $contactMessage): JsonResponse
    {
        return response()->json([
            'contactMessage' => $contactMessage,
        ]);
    }

    public function updateStatus(Request $request, ContactMessage $contactMessage): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(ContactMessage::STATUSES)],
        ]);

        $contactMessage->update([
            'status' => $validated['status'],
        ]);

        return response()->json([
            'message' => 'Contact message status updated successfully.',
            'contactMessage' => $contactMessage,
        ]);
    }

    public function destroy(ContactMessage $contactMessage): JsonResponse
    {
        $contactMessage->delete();

        return response()->json([
            'message' => 'Contact message deleted successfully.',
        ]);
    }
}
