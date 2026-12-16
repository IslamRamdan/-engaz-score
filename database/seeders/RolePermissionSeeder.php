<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            // لوحة التحكم
            'dashboard.view',

            // إعدادات الشركة
            'company.view',
            'company.edit',

            // الموظفين وإدارة الصلاحيات
            'employees.view',
            'employees.create',
            'employees.edit',
            'employees.delete',
            'permissions.manage',

            // المندوبين
            'delegates.view',
            'delegates.create',
            'delegates.edit',
            'delegates.delete',

            // الكفلاء
            'sponsors.view',
            'sponsors.create',
            'sponsors.edit',
            'sponsors.delete',

            // التأشيرات
            'visas.view',
            'visas.create',
            'visas.edit',
            'visas.delete',

            // العملاء
            'customers.view',
            'customers.create',
            'customers.edit',
            'customers.export',
            'customers.delegate_history',
            'customers.search',

            // المجموعات
            'groups.view',
            'groups.create',
            'groups.edit',
            'groups.delete',
            'groups.archive',
            'groups.customers.manage',

            // الحقائب (Bags)
            'bags.view',
            'bags.create',
            'bags.edit',
            'bags.delete',

            // المالية والحسابات
            'payment_methods.view',
            'payment_methods.manage',
            'treasuries.view',
            'treasuries.manage',
            'entries.view',
            'entries.manage',
            'dues.view',
            'dues.manage',

            // التقارير والعقود
            'reports.view',
            'contracts.ministry',
            'contracts.company',
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        // دور المدير العام (كل الصلاحيات)
        $superAdmin = Role::findOrCreate('super-admin', 'web');
        $superAdmin->syncPermissions($permissions);

        // دور مدير النظام (أغلب الصلاحيات ما عدا إدارة الصلاحيات العليا إن رغبت)
        $admin = Role::findOrCreate('admin', 'web');
        $admin->syncPermissions($permissions);

        // دور موظف افتراضي (صلاحيات أساسية)
        $staff = Role::findOrCreate('staff', 'web');
        $staff->syncPermissions([
            'dashboard.view',
            'customers.view',
            'customers.create',
            'groups.view',
            'bags.view',
        ]);

        // ربط المستخدمين الحاليين حسب عمود role الموجود في جدول users
        User::query()->whereNotNull('role')->chunkById(100, function ($users) {
            foreach ($users as $user) {
                $roleName = trim((string) $user->role);
                if ($roleName !== '') {
                    Role::findOrCreate($roleName, 'web');
                    $user->syncRoles([$roleName]);
                }
            }
        });
    }
}
