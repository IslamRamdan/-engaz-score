<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Group extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'company_id',
        'name',
        'visa_id',
        'notes',
        'archived_at',
    ];

    /**
     * علاقة المجموعة بالتأشيرة (كل مجموعة تتبع تأشيرة واحدة)
     */
    public function visa()
    {
        return $this->belongsTo(Visa::class);
    }

    /**
     * علاقة المجموعة بالعملاء (المجموعة بها العديد من العملاء)
     */
    public function customers()
    {
        return $this->belongsToMany(Customer::class, 'customer_group')
            ->using(CustomerGroup::class) // هنا نربط الموديل الوسيط
            ->withPivot([
                'medical_status',
                'medical_token',
                'lab_status',
                'enet_status',
                'e_number',
                'hospital_address',
                'has_criminal_record',
                'has_declaration',
                'has_qualification',
                'has_license',
                'has_personal_photo',
                'has_passport',
                'has_travel_cancellation',
            ])
            ->withTimestamps();
    }

    /**
     * علاقة المجموعة بالشركة (Multi-tenancy)
     */
    public function company()
    {
        return $this->belongsTo(Company::class); // تأكد من اسم موديل الشركة لديك
    }
    // المجموعات النشطة
    public function scopeActive($query)
    {
        return $query->whereNull('archived_at');
    }

    // المجموعات المؤرشفة
    public function scopeArchived($query)
    {
        return $query->whereNotNull('archived_at');
    }
}
