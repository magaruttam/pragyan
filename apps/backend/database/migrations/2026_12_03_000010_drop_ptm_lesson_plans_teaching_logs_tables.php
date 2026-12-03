<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('teaching_logs');
        Schema::dropIfExists('lesson_plans');
        Schema::dropIfExists('ptm_meetings');
    }

    public function down(): void
    {
        //
    }
};
