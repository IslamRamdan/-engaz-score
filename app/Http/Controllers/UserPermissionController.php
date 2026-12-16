<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

class UserPermissionController extends Controller
{
    public function index(Request $request): Response
    {
        $authUser = $request->user();

        $usersQuery = User::query()
            ->select(['id', 'name', 'email', 'phone', 'role', 'company_id', 'is_active'])
            ->orderBy('name');

        if ($authUser && $authUser->company_id) {
            $usersQuery->where('company_id', $authUser->company_id);
        }

        $users = $usersQuery->get()->map(function (User $user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $user->role,
                'company_id' => $user->company_id,
                'is_active' => (bool) $user->is_active,
                'direct_permissions' => $user->getDirectPermissions()->pluck('name')->values(),
                'all_permissions' => $user->getAllPermissions()->pluck('name')->values(),
            ];
        });

        $selectedUserId = (int) ($request->integer('user_id') ?: ($users->first()['id'] ?? 0));

        $permissions = Permission::query()
            ->orderBy('name')
            ->pluck('name')
            ->values();

        return Inertia::render('Users/Permissions', [
            'users' => $users,
            'selectedUserId' => $selectedUserId,
            'permissions' => $permissions,
            'permissionLabels' => $this->permissionLabels(),
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $authUser = $request->user();

        if ($authUser && $authUser->company_id && (int) $user->company_id !== (int) $authUser->company_id) {
            abort(403, 'غير مسموح بالتحكم في صلاحيات مستخدم خارج شركتك.');
        }

        $validated = $request->validate([
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', 'exists:permissions,name'],
        ]);

        $targetPermissions = $validated['permissions'] ?? [];

        DB::transaction(function () use ($user, $targetPermissions) {
            // مزامنة الصلاحيات المباشرة للمستخدم (إضافة المحدد وإزالة غير المحدد)
            $user->syncPermissions($targetPermissions);
            app()[PermissionRegistrar::class]->forgetCachedPermissions();
        });

        return back()->with('success', 'تم تحديث صلاحيات المستخدم بنجاح.');
    }

    /**
     * تسميات عربية واضحة للصلاحيات لتسهيل اختيارها في الواجهة
     *
     * @return array<string, string>
     */
    private function permissionLabels(): array
    {
        return [
            'dashboard.view' => 'عرض لوحة التحكم',
            'company.view' => 'عرض بيانات الشركة',
            'company.edit' => 'تعديل إعدادات الشركة',
            'employees.view' => 'عرض الموظفين',
            'employees.create' => 'إضافة موظف',
            'employees.edit' => 'تعديل بيانات موظف',
            'employees.delete' => 'حذف موظف',
            'permissions.manage' => 'إدارة صلاحيات المستخدمين',
            'delegates.view' => 'عرض المندوبين',
            'delegates.create' => 'إضافة مندوب',
            'delegates.edit' => 'تعديل مندوب',
            'delegates.delete' => 'حذف مندوب',
            'sponsors.view' => 'عرض الكفلاء',
            'sponsors.create' => 'إضافة كفيل',
            'sponsors.edit' => 'تعديل كفيل',
            'sponsors.delete' => 'حذف كفيل',
            'visas.view' => 'عرض التأشيرات',
            'visas.create' => 'إضافة تأشيرة',
            'visas.edit' => 'تعديل تأشيرة',
            'visas.delete' => 'حذف تأشيرة',
            'customers.view' => 'عرض العملاء',
            'customers.create' => 'إضافة عميل',
            'customers.edit' => 'تعديل عميل',
            'customers.export' => 'تصدير العملاء Excel',
            'customers.delegate_history' => 'عرض سجل مندوبي العميل',
            'customers.search' => 'البحث في العملاء',
            'groups.view' => 'عرض المجموعات',
            'groups.create' => 'إضافة مجموعة',
            'groups.edit' => 'تعديل مجموعة',
            'groups.delete' => 'حذف مجموعة',
            'groups.archive' => 'أرشفة واستعادة المجموعات',
            'groups.customers.manage' => 'إدارة عملاء المجموعات',
            'bags.view' => 'عرض الحقائب',
            'bags.create' => 'إضافة حقيبة',
            'bags.edit' => 'تعديل حقيبة',
            'bags.delete' => 'حذف حقيبة',
            'payment_methods.view' => 'عرض طرق الدفع',
            'payment_methods.manage' => 'إدارة طرق الدفع',
            'treasuries.view' => 'عرض الخزائن',
            'treasuries.manage' => 'إدارة الخزائن',
            'entries.view' => 'عرض القيود والحسابات',
            'entries.manage' => 'إضافة وحذف القيود',
            'dues.view' => 'عرض المستحقات',
            'dues.manage' => 'إدارة المستحقات',
            'reports.view' => 'عرض التقارير المالية',
            'contracts.ministry' => 'طباعة عقد الوزارة',
            'contracts.company' => 'طباعة عقد الشركة',
        ];
    }
}
