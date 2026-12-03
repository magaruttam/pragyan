<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $fkNames = collect(DB::select(
            "SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notices' AND CONSTRAINT_TYPE = 'FOREIGN KEY'"
        ))->pluck('CONSTRAINT_NAME')->all();

        Schema::table('notices', function (Blueprint $table) use ($fkNames): void {
            if (in_array('notices_published_revision_id_foreign', $fkNames, true)) {
                $table->dropForeign(['published_revision_id']);
            }
            if (in_array('notices_scheduled_revision_id_foreign', $fkNames, true)) {
                $table->dropForeign(['scheduled_revision_id']);
            }
            if (in_array('notices_created_by_foreign', $fkNames, true)) {
                $table->dropForeign(['created_by']);
            }
            if (in_array('notices_updated_by_foreign', $fkNames, true)) {
                $table->dropForeign(['updated_by']);
            }
            if (in_array('notices_published_by_foreign', $fkNames, true)) {
                $table->dropForeign(['published_by']);
            }
        });

        $indexNames = collect(DB::select(
            "SELECT DISTINCT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'notices'"
        ))->pluck('INDEX_NAME')->all();

        Schema::table('notices', function (Blueprint $table) use ($indexNames): void {
            if (in_array('notices_slug_unique', $indexNames, true)) {
                $table->dropUnique('notices_slug_unique');
            }
            if (in_array('notices_public_visibility_index', $indexNames, true)) {
                $table->dropIndex('notices_public_visibility_index');
            }
            if (in_array('notices_urgent_visibility_index', $indexNames, true)) {
                $table->dropIndex('notices_urgent_visibility_index');
            }
        });

        Schema::table('notices', function (Blueprint $table): void {
            $columns = array_values(array_filter([
                'attachment_path',
                'attachment_name',
                'audience',
                'status',
                'slug',
                'publication_state',
                'published_revision_id',
                'scheduled_revision_id',
                'scheduled_for',
                'date',
                'expires_at',
                'priority',
                'is_urgent',
                'withdrawn_at',
                'archived_at',
                'published_at',
                'posted_by',
                'created_by',
                'updated_by',
                'published_by',
            ], fn (string $col) => Schema::hasColumn('notices', $col)));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });

        Schema::dropIfExists('notice_slugs');
        Schema::dropIfExists('notice_revisions');

        Schema::table('notices', function (Blueprint $table): void {
            if (! Schema::hasColumn('notices', 'created_by')) {
                $table->foreignId('created_by')
                    ->nullable()
                    ->after('content')
                    ->constrained('teachers')
                    ->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('notices', function (Blueprint $table): void {
            $table->string('audience')->default('all');
            $table->string('posted_by')->nullable()->default('School Office');
            $table->date('date')->nullable();
            $table->enum('status', ['published', 'draft'])->default('published');
            $table->string('slug', 180)->nullable();
            $table->string('publication_state', 20)->nullable();
            $table->unsignedBigInteger('published_revision_id')->nullable();
            $table->unsignedBigInteger('scheduled_revision_id')->nullable();
            $table->timestamp('scheduled_for')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->unsignedSmallInteger('priority')->nullable();
            $table->boolean('is_urgent')->default(false);
            $table->timestamp('withdrawn_at')->nullable();
            $table->timestamp('archived_at')->nullable();
        });
    }
};
