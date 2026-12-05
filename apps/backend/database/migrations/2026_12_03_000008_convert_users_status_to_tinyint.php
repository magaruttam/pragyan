<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->where('status', 'active')->update(['status' => '1']);
        DB::table('users')->where('status', '!=', '1')->update(['status' => '0']);

        Schema::table('users', function (Blueprint $table) {
            $table->tinyInteger('status')->default(1)->change();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('status', 12)->default('active')->change();
        });

        DB::table('users')->where('status', '1')->update(['status' => 'active']);
        DB::table('users')->where('status', '!=', 'active')->update(['status' => 'suspended']);
    }
};
