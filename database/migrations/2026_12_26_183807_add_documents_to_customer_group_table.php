<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_group', function (Blueprint $table) {
            $table->boolean('has_criminal_record')->default(false)->after('group_id')->comment('فيش');
            $table->boolean('has_declaration')->default(false)->after('has_criminal_record')->comment('إقرار');
            $table->boolean('has_qualification')->default(false)->after('has_declaration')->comment('مؤهل');
            $table->boolean('has_license')->default(false)->after('has_qualification')->comment('رخصة');
        });
    }

    public function down(): void
    {
        Schema::table('customer_group', function (Blueprint $table) {
            $table->dropColumn([
                'has_criminal_record',
                'has_declaration',
                'has_qualification',
                'has_license',
            ]);
        });
    }
};
