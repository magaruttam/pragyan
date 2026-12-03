<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('achievement_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100)->unique();
            $table->boolean('is_active')->default(true);
        });

        foreach ([
            'Academic Excellence',
            'Sports & Athletics',
            'Creativity & Arts',
            'Competitions & Activities',
        ] as $name) {
            DB::table('achievement_categories')->insert([
                'name' => $name,
                'is_active' => true,
            ]);
        }

        Schema::create('achievements', function (Blueprint $table) {
            $table->id();
            $table->string('title', 200);
            $table->foreignId('category_id')->constrained('achievement_categories')->cascadeOnDelete();
            $table->text('description')->nullable();
            $table->string('competition_name', 150)->nullable();
            $table->date('achievement_date')->nullable();
            $table->timestamps();
        });

        Schema::create('achievement_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('achievement_id')->constrained('achievements')->cascadeOnDelete();
            $table->string('image_key', 255);
            $table->string('alt', 255)->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('achievement_images');
        Schema::dropIfExists('achievements');
        Schema::dropIfExists('achievement_categories');
    }
};
