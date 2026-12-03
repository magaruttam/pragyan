<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::disableForeignKeyConstraints();

        // Admission cycles
        Schema::dropIfExists('admission_cycle_faqs');
        Schema::dropIfExists('admission_cycle_grades');
        Schema::dropIfExists('admission_cycle_requirements');
        Schema::dropIfExists('admission_cycle_steps');
        Schema::dropIfExists('admission_cycles');

        // Public pages & team
        Schema::dropIfExists('public_academic_stages');
        Schema::dropIfExists('public_page_revisions');
        Schema::dropIfExists('public_pages');
        Schema::dropIfExists('public_team_profile_revisions');
        Schema::dropIfExists('public_team_profiles');

        // Public translations
        Schema::dropIfExists('public_content_translation_media');
        Schema::dropIfExists('public_content_translation_revisions');
        Schema::dropIfExists('public_content_translations');
        Schema::dropIfExists('public_site_translation_revisions');
        Schema::dropIfExists('public_site_translations');
        Schema::dropIfExists('public_translation_audit_events');

        // Editorial grants & school events
        Schema::dropIfExists('public_editorial_grant_events');
        Schema::dropIfExists('public_editorial_grants');
        Schema::dropIfExists('school_events');

        Schema::enableForeignKeyConstraints();
    }

    public function down(): void
    {
        //
    }
};
