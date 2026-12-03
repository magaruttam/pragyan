<?php

namespace App\Models\Concerns;

use App\Models\PublicEditorialGrant;
use App\Models\UserRole;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

trait HasSchoolRoles
{
    private ?array $roleNamesCache = null;

    public function userRole(): BelongsTo
    {
        return $this->belongsTo(UserRole::class, 'role_id');
    }

    public function roleNames(): array
    {
        if ($this->roleNamesCache !== null) {
            return $this->roleNamesCache;
        }

        $role = $this->relationLoaded('userRole')
            ? $this->userRole?->role
            : $this->userRole()->value('role');

        return $this->roleNamesCache = $role ? [$role] : [];
    }

    public function hasRole(string ...$roles): bool
    {
        return (bool) array_intersect($roles, $this->roleNames());
    }

    /**
     * @param  array<int, string>  $roles
     */
    public function hasAnyRole(array $roles): bool
    {
        return (bool) array_intersect($roles, $this->roleNames());
    }

    public function hasPermission(string $permission): bool
    {
        foreach ($this->roleNames() as $role) {
            $allowed = config("permissions.roles.{$role}", []);

            if (in_array('*', $allowed, true) || in_array($permission, $allowed, true)) {
                return true;
            }
        }

        return PublicEditorialGrant::allows($permission)
            && PublicEditorialGrant::isEligibleRecipient($this)
            && PublicEditorialGrant::query()
                ->where('user_id', $this->getKey())
                ->where('permission', $permission)
                ->exists();
    }
}
