<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();

        // Capture existing user -> role mappings before converting user_roles into a lookup table.
        $existingUserRoles = [];
        if (Schema::hasTable('user_roles') && Schema::hasColumn('user_roles', 'user_id')) {
            foreach (DB::table('user_roles')->orderBy('id')->get(['user_id', 'role']) as $row) {
                if (! isset($existingUserRoles[$row->user_id]) && $row->role) {
                    $existingUserRoles[$row->user_id] = $row->role;
                }
            }
        }

        if (Schema::hasColumn('users', 'role')) {
            foreach (DB::table('users')->get(['id', 'role']) as $user) {
                if (! isset($existingUserRoles[$user->id]) && $user->role) {
                    $existingUserRoles[$user->id] = $user->role;
                }
            }
        }

        Schema::dropIfExists('user_roles');

        Schema::create('user_roles', function (Blueprint $table) {
            $table->id();
            $table->string('role', 50)->unique();
            $table->timestamps();
        });

        $canonicalRoles = array_keys(config('permissions.role_labels', [
            'admin' => 'Admin',
            'principal' => 'Principal',
            'academic_coordinator' => 'Academic coordinator',
            'discipline_coordinator' => 'Discipline coordinator',
            'eca_coordinator' => 'ECA coordinator',
            'teacher' => 'Teacher',
            'librarian' => 'Librarian',
            'accountant' => 'Accountant',
            'parent' => 'Parent',
            'student' => 'Student',
        ]));

        $allRoles = array_values(array_unique(array_merge($canonicalRoles, array_values($existingUserRoles))));

        foreach ($allRoles as $role) {
            DB::table('user_roles')->insert([
                'role' => $role,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'role_id')) {
                $table->foreignId('role_id')
                    ->nullable()
                    ->after('password')
                    ->constrained('user_roles')
                    ->nullOnDelete();
            }

            if (Schema::hasColumn('users', 'role')) {
                $table->dropColumn('role');
            }
        });

        $roleIdsByName = DB::table('user_roles')->pluck('id', 'role')->all();

        foreach ($existingUserRoles as $userId => $roleName) {
            if (isset($roleIdsByName[$roleName])) {
                DB::table('users')->where('id', $userId)->update(['role_id' => $roleIdsByName[$roleName]]);
            }
        }
    }

    public function down(): void
    {
        $userRolesById = DB::table('user_roles')->pluck('role', 'id')->all();
        $usersWithRoleId = Schema::hasColumn('users', 'role_id')
            ? DB::table('users')->whereNotNull('role_id')->pluck('role_id', 'id')->all()
            : [];

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'role_id')) {
                $table->dropConstrainedForeignId('role_id');
            }

            if (! Schema::hasColumn('users', 'role')) {
                $table->enum('role', ['admin', 'teacher', 'student', 'parent'])
                    ->default('student')
                    ->after('password');
            }
        });

        Schema::dropIfExists('user_roles');

        Schema::create('user_roles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('role', 40);
            $table->timestamps();

            $table->unique(['user_id', 'role']);
        });

        $now = now();
        foreach ($usersWithRoleId as $userId => $roleId) {
            $roleName = $userRolesById[$roleId] ?? null;
            if ($roleName) {
                DB::table('user_roles')->insert([
                    'user_id' => $userId,
                    'role' => $roleName,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            }
        }
    }
};
