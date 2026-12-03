<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Dependent tables with a `school_class_id` foreign key.
     *
     * @var array<string, 'nullOnDelete'|'cascadeOnDelete'>
     */
    private const DEPENDENT_TABLES = [
        'students' => 'nullOnDelete',
        'ptm_meetings' => 'nullOnDelete',
        'attendances' => 'cascadeOnDelete',
        'timetables' => 'cascadeOnDelete',
        'lesson_plans' => 'cascadeOnDelete',
        'teaching_logs' => 'cascadeOnDelete',
        'fee_structures' => 'cascadeOnDelete',
        'exam_subjects' => 'cascadeOnDelete',
    ];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('classes', function (Blueprint $table) {
            $table->id();
            $table->string('class_name', 100)->unique();
            $table->string('level', 50)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('class_id')->constrained('classes')->cascadeOnDelete();
            $table->string('section_name', 50);
            $table->string('room_number', 50)->nullable();
            $table->foreignId('class_teacher_id')->nullable()->constrained('teachers')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['class_id', 'section_name']);
        });

        $oldToNewClassId = [];
        $now = now();

        if (Schema::hasTable('school_classes')) {
            $oldRows = DB::table('school_classes')->orderBy('id')->get();

            foreach ($oldRows as $row) {
                $className = trim((string) ($row->name ?? ''));
                if ($className === '') {
                    continue;
                }

                $existingClass = DB::table('classes')->where('class_name', $className)->first();
                if ($existingClass) {
                    $classId = (int) $existingClass->id;
                } else {
                    $classId = (int) DB::table('classes')->insertGetId([
                        'class_name' => $className,
                        'level' => null,
                        'is_active' => true,
                        'created_at' => $row->created_at ?? $now,
                        'updated_at' => $row->updated_at ?? $now,
                    ]);
                }

                $oldToNewClassId[(int) $row->id] = $classId;

                $sectionName = trim((string) ($row->section ?? ''));
                if ($sectionName === '') {
                    $sectionName = 'A';
                }

                $existsSection = DB::table('sections')
                    ->where('class_id', $classId)
                    ->where('section_name', $sectionName)
                    ->exists();

                if (! $existsSection) {
                    DB::table('sections')->insert([
                        'class_id' => $classId,
                        'section_name' => $sectionName,
                        'room_number' => null,
                        'class_teacher_id' => null,
                        'is_active' => true,
                        'created_at' => $row->created_at ?? $now,
                        'updated_at' => $row->updated_at ?? $now,
                    ]);
                }
            }
        }

        foreach (self::DEPENDENT_TABLES as $tableName => $onDelete) {
            if (! Schema::hasTable($tableName) || ! Schema::hasColumn($tableName, 'school_class_id')) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table) {
                $table->dropForeign(['school_class_id']);
            });

            foreach ($oldToNewClassId as $oldId => $newId) {
                if ($oldId !== $newId) {
                    DB::table($tableName)
                        ->where('school_class_id', $oldId)
                        ->update(['school_class_id' => $newId]);
                }
            }

            Schema::table($tableName, function (Blueprint $table) use ($onDelete) {
                $fk = $table->foreign('school_class_id')->references('id')->on('classes');
                if ($onDelete === 'nullOnDelete') {
                    $fk->nullOnDelete();
                } else {
                    $fk->cascadeOnDelete();
                }
            });
        }

        Schema::dropIfExists('school_classes');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasTable('school_classes')) {
            Schema::create('school_classes', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('section')->nullable();
                $table->timestamps();
            });
        }

        $newToOldClassId = [];
        if (Schema::hasTable('classes')) {
            $classes = DB::table('classes')->orderBy('id')->get();
            foreach ($classes as $cls) {
                $firstSection = Schema::hasTable('sections')
                    ? DB::table('sections')->where('class_id', $cls->id)->orderBy('id')->value('section_name')
                    : null;

                $oldId = (int) DB::table('school_classes')->insertGetId([
                    'name' => $cls->class_name,
                    'section' => $firstSection,
                    'created_at' => $cls->created_at,
                    'updated_at' => $cls->updated_at,
                ]);
                $newToOldClassId[(int) $cls->id] = $oldId;
            }
        }

        foreach (self::DEPENDENT_TABLES as $tableName => $onDelete) {
            if (! Schema::hasTable($tableName) || ! Schema::hasColumn($tableName, 'school_class_id')) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table) {
                $table->dropForeign(['school_class_id']);
            });

            foreach ($newToOldClassId as $newId => $oldId) {
                if ($newId !== $oldId) {
                    DB::table($tableName)
                        ->where('school_class_id', $newId)
                        ->update(['school_class_id' => $oldId]);
                }
            }

            Schema::table($tableName, function (Blueprint $table) use ($onDelete) {
                $fk = $table->foreign('school_class_id')->references('id')->on('school_classes');
                if ($onDelete === 'nullOnDelete') {
                    $fk->nullOnDelete();
                } else {
                    $fk->cascadeOnDelete();
                }
            });
        }

        Schema::dropIfExists('sections');
        Schema::dropIfExists('classes');
    }
};
