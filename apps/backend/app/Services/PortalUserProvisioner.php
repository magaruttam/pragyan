<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserRole;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class PortalUserProvisioner
{
    /**
     * Auto-create or sync the linked User account for a Teacher or Student.
     * Preserves an existing role (e.g. a teacher promoted to admin) unless $roleOverride is explicitly given.
     *
     * @param  array{phone?: ?string, gender?: ?string, status?: ?string, password?: ?string}  $attributes
     */
    public function syncForPerson(
        Model $person,
        string $fullName,
        ?string $email,
        string $defaultRole,
        array $attributes = [],
        ?string $roleOverride = null,
    ): ?User {
        $normalizedEmail = strtolower(trim((string) $email));
        $user = $person->user_id ? User::find($person->user_id) : null;

        if (! $user && $normalizedEmail === '') {
            return null;
        }

        if (! $user) {
            $user = User::where('email', $normalizedEmail)->first();
        }

        $targetRoleName = $roleOverride ?: $defaultRole;
        $targetRoleId = UserRole::where('role', $targetRoleName)->value('id');

        if (! $user) {
            $user = User::create([
                'name' => $fullName,
                'email' => $normalizedEmail,
                'password' => Hash::make(! empty($attributes['password']) ? $attributes['password'] : $normalizedEmail),
                'role_id' => $targetRoleId,
                'phone' => $attributes['phone'] ?? null,
                'gender' => $attributes['gender'] ?? null,
                'status' => (($attributes['status'] ?? 'active') === 'active' || (int) ($attributes['status'] ?? 0) === 1) ? 1 : 0,
            ]);
        } else {
            $updates = [
                'name' => $fullName,
            ];

            if (array_key_exists('phone', $attributes)) {
                $updates['phone'] = $attributes['phone'];
            }
            if (array_key_exists('gender', $attributes)) {
                $updates['gender'] = $attributes['gender'];
            }
            if ($normalizedEmail !== '' && $normalizedEmail !== $user->email) {
                $emailTaken = User::where('email', $normalizedEmail)
                    ->where('id', '!=', $user->id)
                    ->exists();
                if ($emailTaken) {
                    throw ValidationException::withMessages([
                        'email' => ['That email address is already used by another user account.'],
                    ]);
                }
                $updates['email'] = $normalizedEmail;
            }

            if ($roleOverride !== null && $targetRoleId) {
                $updates['role_id'] = $targetRoleId;
            } elseif ($user->role_id === null && $targetRoleId) {
                $updates['role_id'] = $targetRoleId;
            }

            $user->forceFill($updates)->save();
        }

        if ((int) $person->user_id !== (int) $user->id) {
            $person->forceFill(['user_id' => $user->id])->saveQuietly();
        }

        return $user;
    }
}
