<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->string('priority', 10)->default('medium');
            $table->date('due_date')->nullable()->index();
            $table->json('labels')->nullable();
            $table->json('links')->nullable();
            $table->json('checklist')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropConstrainedForeignId('created_by');
            $table->dropIndex(['due_date']);
            $table->dropColumn(['priority', 'due_date', 'labels', 'links', 'checklist']);
        });
    }
};
