<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('admission_inquiries', function (Blueprint $table) {
            $table->id();

            $table->string('student_name', 150);
            $table->string('parent_name', 150);
            $table->string('class', 50);

            $table->string('email', 150)->nullable();
            $table->string('phone', 20);
            $table->text('message')->nullable();

            $table->string('status', 20)->default('pending');

            $table->timestamps();

            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('admission_inquiries');
    }
};
