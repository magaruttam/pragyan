<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::disableForeignKeyConstraints();

        // Library
        Schema::dropIfExists('book_issues');
        Schema::dropIfExists('books');

        // Fees
        Schema::dropIfExists('fee_bill_identities');
        Schema::dropIfExists('fee_payments');
        Schema::dropIfExists('fee_receipt_items');
        Schema::dropIfExists('fee_receipts');
        Schema::dropIfExists('fee_structures');
        Schema::dropIfExists('fee_heads');

        // Payroll & Daily Accounts
        Schema::dropIfExists('salary_slip_lines');
        Schema::dropIfExists('salary_slips');
        Schema::dropIfExists('staff_salary_components');
        Schema::dropIfExists('salary_components');
        Schema::dropIfExists('account_entries');

        // Support (Helpdesk, Complaints, Documents)
        Schema::dropIfExists('helpdesk_replies');
        Schema::dropIfExists('helpdesk_tickets');
        Schema::dropIfExists('school_complaint_updates');
        Schema::dropIfExists('school_complaints');
        Schema::dropIfExists('school_documents');

        Schema::enableForeignKeyConstraints();
    }

    public function down(): void
    {
        //
    }
};
