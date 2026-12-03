<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::disableForeignKeyConstraints();

        // Assets & Inventory
        Schema::dropIfExists('asset_loans');
        Schema::dropIfExists('assets');
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('inventory_items');

        // Timetable, Attendance & Substitutes
        Schema::dropIfExists('timetables');
        Schema::dropIfExists('period_slots');
        Schema::dropIfExists('attendances');
        Schema::dropIfExists('substitute_allocations');

        // Exams, Marks, Discipline, Conduct, Activities
        Schema::dropIfExists('exam_marks');
        Schema::dropIfExists('exam_subjects');
        Schema::dropIfExists('exams');
        Schema::dropIfExists('student_assessments');
        Schema::dropIfExists('discipline_incidents');
        Schema::dropIfExists('conduct_registers');
        Schema::dropIfExists('school_activities');

        // Legacy / Unused
        Schema::dropIfExists('admissions');
        Schema::dropIfExists('parent_student');
        Schema::dropIfExists('parents');
        Schema::dropIfExists('staff_members');

        Schema::enableForeignKeyConstraints();
    }

    public function down(): void
    {
        //
    }
};
