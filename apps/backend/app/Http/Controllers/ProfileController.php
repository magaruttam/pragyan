<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

use App\Http\Requests\ProfileUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Illuminate\View\View;

class ProfileController extends Controller
{
    /**
     * Display the user's profile form.
     */
    public function edit(Request $request): JsonResponse
    {
        $user = $request->user()->load(['userRole', 'teacher', 'student']);

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone ?? '',
                'gender' => $user->gender ?? '',
                'status' => $user->isActive() ? 1 : 0,
                'role' => $user->userRole?->role ?? '',
                'role_label' => $user->userRole?->role
                    ? config("permissions.role_labels.{$user->userRole->role}", ucfirst($user->userRole->role))
                    : 'No Role',
                'avatar_url' => $user->avatarUrl() ?? '',
                'last_login_at' => $user->last_login_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): JsonResponse
    {
        $user = $request->user();
        $user->fill($request->validated());

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        if ($user->teacher) {
            $user->teacher->forceFill([
                'email' => $user->email,
                'phone' => $user->phone,
            ])->saveQuietly();
        }

        if ($user->student) {
            $user->student->forceFill([
                'email' => $user->email,
            ])->saveQuietly();
        }

        return response()->json([
            'message' => 'Profile updated.',
            'user' => $user->fresh('userRole'),
        ]);
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): JsonResponse
    {
        $request->validateWithBag('userDeletion', [
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}
