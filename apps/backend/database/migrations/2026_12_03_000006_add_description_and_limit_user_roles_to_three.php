<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_roles', function (Blueprint $table) {
            if (! Schema::hasColumn('user_roles', 'description')) {
                $table->string('description')->nullable()->after('role');
            }
        });

        $roles = [
            'admin' => 'Full administrative access to manage users, settings, and all school modules.',
            'teacher' => 'Faculty access for classes, lesson plans, attendance, exams, marks, and teaching logs.',
            'student' => 'Student portal access for timetable, results, notices, documents, and support requests.',
        ];

        DB::table('user_roles')->whereNotIn('role', array_keys($roles))->delete();

        $now = now();
        foreach ($roles as $role => $description) {
            DB::table('user_roles')->updateOrInsert(
                ['role' => $role],
                ['description' => $description, 'updated_at' => $now, 'created_at' => $now]
            );
        }
    }

    public function down(): void
    {
        Schema::table('user_roles', function (Blueprint $table) {
            if (Schema::hasColumn('user_roles', 'description')) {
                $table->dropColumn('description');
            }
        });
    }
};
