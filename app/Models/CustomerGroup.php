<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\Pivot;

class CustomerGroup extends Pivot
{
    // تحديد اسم الجدول الوسيط بدقة
    protected $table = 'customer_group';

    // الحقول المسموح بتعبئتها (الحقول القديمة + الطبية + المستندات)
    protected $fillable = [
        'customer_id',
        'group_id',
        'medical_status',
        'medical_token',
        'lab_status',
        'enet_status',
        'e_number',
        'hospital_address',
        'has_criminal_record',      // فيش
        'has_declaration',          // إقرار
        'has_qualification',        // مؤهل
        'has_license',              // رخصة
        'has_personal_photo',       // صورة شخصية
        'has_passport',             // جواز السفر
        'has_travel_cancellation',  // إلغاء السفر
    ];

    // Casts للحقول
    protected $casts = [
        'medical_status'          => 'string',
        'lab_status'              => 'string',
        'enet_status'             => 'string',
        'hospital_address'        => 'string',
        'has_criminal_record'     => 'boolean',
        'has_declaration'         => 'boolean',
        'has_qualification'       => 'boolean',
        'has_license'             => 'boolean',
        'has_personal_photo'      => 'boolean',
        'has_passport'            => 'boolean',
        'has_travel_cancellation' => 'boolean',
    ];
}
