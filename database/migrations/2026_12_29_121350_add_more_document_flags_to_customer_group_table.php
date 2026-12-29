<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('customer_group', function (Blueprint $table) {
            $table->boolean('has_personal_photo')->default(false)->after('has_license')->comment('صورة شخصية');
            $table->boolean('has_passport')->default(false)->after('has_personal_photo')->comment('جواز السفر');
            $table->boolean('has_travel_cancellation')->default(false)->after('has_passport')->comment('إلغاء السفر');
        });
    }

    public function down(): void
    {
        Schema::table('customer_group', function (Blueprint $table) {
            $table->dropColumn([
                'has_personal_photo',
                'has_passport',
                'has_travel_cancellation',
            ]);
        });
    }
};
