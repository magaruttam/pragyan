<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->foreignId('section_id')->nullable()->after('school_class_id')->constrained('sections')->nullOnDelete();
        });

        // Backfill from the free-text "Class 9 A" label where it matches a class + section.
        $sections = DB::table('sections')
            ->join('classes', 'classes.id', '=', 'sections.class_id')
            ->get(['sections.id', 'classes.class_name', 'sections.section_name']);

        $byLabel = [];
        foreach ($sections as $section) {
            $byLabel[strtolower(trim($section->class_name.' '.$section->section_name))] = $section->id;
        }

        DB::table('students')
            ->whereNull('section_id')
            ->whereNotNull('class_applied')
            ->orderBy('id')
            ->get(['id', 'class_applied'])
            ->each(function (object $student) use ($byLabel): void {
                $key = strtolower(trim((string) preg_replace('/\s+/', ' ', (string) $student->class_applied)));

                if (isset($byLabel[$key])) {
                    DB::table('students')->where('id', $student->id)->update(['section_id' => $byLabel[$key]]);
                }
            });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropConstrainedForeignId('section_id');
        });
    }
};
