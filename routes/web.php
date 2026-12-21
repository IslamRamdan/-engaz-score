<?php

use App\Http\Controllers\Auth\CompanyRegisterController;
use App\Http\Controllers\BagController;
use App\Http\Controllers\Company\UserController;
use App\Http\Controllers\Customer\CustomerController;
use App\Http\Controllers\Delegate\DelegateController;
use App\Http\Controllers\DueController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EntryController;
use App\Http\Controllers\Group\GroupController;
use App\Http\Controllers\PaymentMethodController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\Sponsor\SponsorController;
use App\Http\Controllers\TreasuryController;
use App\Http\Controllers\UserPermissionController;
use App\Http\Controllers\Visa\VisaController;
use App\Models\Bag;
use App\Models\Customer;
use App\Models\Delegate;
use App\Models\Entry;
use App\Models\Group;
use App\Models\Visa;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::middleware(['auth', 'permission:customers.view'])->group(function () {
    Route::get('/customer-test', [CustomerController::class, 'testCustomers'])
        ->name('customers.test');
});

Route::get('/dashboard', function () {
    $companyId = auth()->user()->company_id;
    $customers = fn() => Customer::where('customers.company_id', $companyId);

    // دفعوا / لم يدفعوا في كروت المجموعات
    $net = '(SELECT COALESCE(SUM(debit),0) - COALESCE(SUM(credit),0) FROM entries WHERE entries.customer_id = customers.id)';

    // توزيع العملاء حسب عمود معين
    $by = fn(string $column) => $customers()
        ->selectRaw("$column as label, COUNT(*) as total")
        ->groupBy($column)->orderByDesc('total')->take(6)->get();

    // العملاء الجدد في آخر 6 شهور
    $monthly = collect(range(5, 0))->map(function ($i) use ($customers) {
        $month = now()->startOfMonth()->subMonths($i);

        return [
            'label' => $month->locale('ar')->translatedFormat('F'),
            'total' => $customers()->whereBetween('created_at', [$month, $month->copy()->endOfMonth()])->count(),
        ];
    });

    return Inertia::render('Dashboard', [
        'groups' => Group::where('company_id', $companyId)
            ->active()
            ->with('visa:id,name')
            ->withCount([
                'customers',
                'customers as paid_customers_count' => fn($q) => $q->whereRaw("$net > 0"),
                'customers as unpaid_customers_count' => fn($q) => $q->whereRaw("$net <= 0"),
            ])
            ->latest()
            ->get(),
        'visas' => Visa::where('company_id', $companyId)
            ->with([
                'sponsor',
                'groups.customers' => fn($q) => $q
                    ->select('customers.id')
                    ->selectRaw("($net) as balance"),
            ])
            ->latest()->get()
            ->map(function ($visa) {
                // العميل بيتعد مرة واحدة حتى لو في أكتر من مجموعة في نفس التأشيرة
                $customers = $visa->groups->flatMap->customers->unique('id');
                $paid = $customers->where('balance', '>', 0)->count();

                $visa->customers_count = $customers->count();
                $visa->paid_customers_count = $paid;
                $visa->unpaid_customers_count = $customers->count() - $paid;
                $visa->unsetRelation('groups'); // عشان ما تتبعتش للصفحة

                return $visa;
            }),
        'bags' => Bag::where('company_id', $companyId)->withCount('customers')->latest()->get(),
        'stats' => [
            'customers' => $customers()->count(),
            'newThisMonth' => $customers()->where('created_at', '>=', now()->startOfMonth())->count(),
            'expired' => $customers()->whereDate('passport_expiry_date', '<', today())->count(),
            'expiring' => $customers()
                ->whereDate('passport_expiry_date', '>=', today())
                ->whereDate('passport_expiry_date', '<=', today()->addMonths(6))->count(),
            'monthly' => $monthly,
            // أقرب 5 جوازات للانتهاء (من غير المنتهية)
            'passports' => $customers()->whereDate('passport_expiry_date', '>=', today())
                ->orderBy('passport_expiry_date')->take(5)->get()
                ->map(fn($c) => [
                    'id' => $c->id,
                    'name' => $c->full_name,
                    'image' => $c->personal_image ? asset('storage/' . $c->personal_image) : null,
                    'date' => $c->passport_expiry_date->format('Y-m-d'),
                    'days' => (int) today()->diffInDays($c->passport_expiry_date),
                ]),
            // أقدم تاريخ ميلاد = أكبر سناً
            'oldest' => $customers()->whereNotNull('birth_date')
                ->orderBy('birth_date')->take(5)->get()
                ->map(fn($c) => [
                    'id' => $c->id,
                    'name' => $c->full_name,
                    'image' => $c->personal_image ? asset('storage/' . $c->personal_image) : null,
                    'age' => (int) $c->birth_date->diffInYears(today()),
                    'birth_date' => $c->birth_date->format('Y-m-d'),
                ]),
            'gender' => $by('gender'),
            'status' => $by('status'),
            'marital' => $by('marital_status'),
            'nationality' => $by('nationality'),
            'governorate' => $by('governorate'),
            'delegates' => Delegate::where('company_id', $companyId)
                ->withCount(['customers' => fn($q) => $q->whereNull('customer_delegate.ended_at')])
                ->orderByDesc('customers_count')->take(5)->get()
                ->map(fn($d) => ['label' => $d->name, 'total' => $d->customers_count]),
        ],
    ]);
})->middleware(['auth', 'verified', 'permission:dashboard.view'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// تسجيل دخول الشركة والأونر
Route::get('/register', [CompanyRegisterController::class, 'create']);
Route::post('/company/register', [CompanyRegisterController::class, 'store'])->name('company.register');

Route::middleware(['auth'])->group(function () {
    Route::get('/company/settings', [CompanyRegisterController::class, 'edit'])
        ->middleware('permission:company.view')->name('company.edit');
    Route::put('/company/{company}', [CompanyRegisterController::class, 'update'])
        ->middleware('permission:company.edit')->name('company.update');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/employees', [UserController::class, 'index'])
        ->middleware('permission:employees.view');
    Route::post('/employees', [UserController::class, 'store'])
        ->middleware('permission:employees.create');
    Route::delete('/employees/{user}', [UserController::class, 'destroy'])
        ->middleware('permission:employees.delete');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // مسارات المندوبين
    Route::get('/delegates', [DelegateController::class, 'index'])
        ->middleware('permission:delegates.view')->name('delegates.index');
    Route::post('/delegates', [DelegateController::class, 'store'])
        ->middleware('permission:delegates.create')->name('delegates.store');
    Route::put('/delegates/{delegate}', [DelegateController::class, 'update'])
        ->middleware('permission:delegates.edit')->name('delegates.update');
    Route::delete('/delegates/{delegate}', [DelegateController::class, 'destroy'])
        ->middleware('permission:delegates.delete')->name('delegates.destroy');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // مسارات إدارة الكفلاء
    Route::get('/sponsors', [SponsorController::class, 'index'])
        ->middleware('permission:sponsors.view')->name('sponsors.index');
    Route::post('/sponsors', [SponsorController::class, 'store'])
        ->middleware('permission:sponsors.create')->name('sponsors.store');
    Route::put('/sponsors/{sponsor}', [SponsorController::class, 'update'])
        ->middleware('permission:sponsors.edit')->name('sponsors.update');
    Route::delete('/sponsors/{sponsor}', [SponsorController::class, 'destroy'])
        ->middleware('permission:sponsors.delete')->name('sponsors.destroy');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // مسارات إدارة التأشيرات
    Route::get('/visas', [VisaController::class, 'index'])
        ->middleware('permission:visas.view')->name('visas.index');
    Route::post('/visas', [VisaController::class, 'store'])
        ->middleware('permission:visas.create')->name('visas.store');
    Route::put('/visas/{visa}', [VisaController::class, 'update'])
        ->middleware('permission:visas.edit')->name('visas.update');
    Route::delete('/visas/{visa}', [VisaController::class, 'destroy'])
        ->middleware('permission:visas.delete')->name('visas.destroy');
    Route::get('visas/{visa}/financial-report', [VisaController::class, 'financialReport'])
        ->name('visas.financial_report');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/customers/search', [CustomerController::class, 'search_name'])
        ->middleware('permission:customers.search')->name('customers.search_name');

    // استخراج إكسيل للعملاء المحددين
    Route::get('/customers/export', [CustomerController::class, 'export'])
        ->middleware('permission:customers.export')->name('customers.export');

    // عرض كل العملاء
    Route::get('/customers', [CustomerController::class, 'index'])
        ->middleware('permission:customers.view')->name('customers.index');

    // صفحة إنشاء عميل
    Route::get('/customers/create', [CustomerController::class, 'create'])
        ->middleware('permission:customers.create')->name('customers.create');

    // حفظ عميل
    Route::post('/customers', [CustomerController::class, 'store'])
        ->middleware('permission:customers.create')->name('customers.store');

    // صفحة تعديل عميل
    Route::get('/customers/{customer}/edit', [CustomerController::class, 'edit'])
        ->middleware('permission:customers.edit')->name('customers.edit');

    // تحديث عميل
    Route::put('/customers/{customer}', [CustomerController::class, 'update'])
        ->middleware('permission:customers.edit')->name('customers.update');

    Route::get('/customers/{customer}', [CustomerController::class, 'show'])
        ->middleware('permission:customers.view')->name('customers.show');

    // تاريخ المندوبين لكل عميل
    Route::get('/customers/delegate/{id}', [CustomerController::class, 'delegate_history'])
        ->middleware('permission:customers.delegate_history')->name('customer.delegate_history');

    Route::get('/search', [CustomerController::class, 'search'])
        ->middleware('permission:customers.search')->name('customers.search');

    // فنكشن البحث نفسه (بيرجع JSON)
    Route::get('/customers/search/results', [CustomerController::class, 'search_results'])
        ->middleware('permission:customers.search')->name('customers.search.results');

    Route::post('/customers/extract-passport', [CustomerController::class, 'extractPassport'])
        ->middleware('permission:customers.create')->name('customers.extract-passport');

    Route::get('/visas/{visa}/customers', [VisaController::class, 'customers'])->name('visas.customers');
});

Route::middleware(['auth'])->prefix('groups')->name('groups.')->group(function () {
    Route::get('/archive', [GroupController::class, 'archive'])
        ->middleware('permission:groups.archive')->name('archive');
    Route::post('/{group}/archive', [GroupController::class, 'archiveGroup'])
        ->middleware('permission:groups.archive')->name('archiveGroup');
    Route::post('/{group}/restore', [GroupController::class, 'restore'])
        ->middleware('permission:groups.archive')->name('restore');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/groups', [GroupController::class, 'index'])
        ->middleware('permission:groups.view')->name('groups.index');
    Route::get('/groups/create', [GroupController::class, 'create'])
        ->middleware('permission:groups.create')->name('groups.create');
    Route::post('/groups', [GroupController::class, 'store'])
        ->middleware('permission:groups.create')->name('groups.store');
    Route::get('/groups/{id}', [GroupController::class, 'show'])
        ->middleware('permission:groups.view')->name('groups.show');
    Route::get('/groups/{group}/edit', [GroupController::class, 'edit'])
        ->middleware('permission:groups.edit')->name('groups.edit');
    Route::put('/groups/{group}', [GroupController::class, 'update'])
        ->middleware('permission:groups.edit')->name('groups.update');
    Route::delete('/groups/{group}', [GroupController::class, 'destroy'])
        ->middleware('permission:groups.delete')->name('groups.destroy');

    Route::post('groups/{id}/sync-customers', [GroupController::class, 'syncCustomers'])
        ->middleware('permission:groups.customers.manage')->name('groups.sync-customers');

    Route::post('/groups/{groupId}/customers/add', [GroupController::class, 'addCustomers'])
        ->middleware('permission:groups.customers.manage')->name('groups.customers.add');

    Route::post('/groups/{group}/customers/remove', [GroupController::class, 'removeCustomers'])
        ->middleware('permission:groups.customers.manage')->name('groups.remove-customers');

    Route::delete('/groups/{group}/customers/remove', [GroupController::class, 'removeCustomers'])
        ->middleware('permission:groups.customers.manage');

    Route::put('/groups/{group}/customers/{customer}/status', [GroupController::class, 'updateCustomerStatus'])
        ->middleware('permission:groups.customers.manage')->name('groups.customers.status.update');

    Route::get('/groups/customers/download-data', [GroupController::class, 'downloadData'])
        ->middleware('permission:groups.view')->name('groups.customers.download-data');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/bags', [BagController::class, 'index'])
        ->middleware('permission:bags.view')->name('bags.index');
    Route::get('/bags/create', [BagController::class, 'create'])
        ->middleware('permission:bags.create')->name('bags.create');
    Route::post('/bags', [BagController::class, 'store'])
        ->middleware('permission:bags.create')->name('bags.store');
    Route::get('/bags/{bag}', [BagController::class, 'show'])
        ->middleware('permission:bags.view')->name('bags.show');
    Route::get('/bags/{bag}/edit', [BagController::class, 'edit'])
        ->middleware('permission:bags.edit')->name('bags.edit');
    Route::put('/bags/{bag}', [BagController::class, 'update'])
        ->middleware('permission:bags.edit')->name('bags.update');
    Route::delete('/bags/{bag}', [BagController::class, 'destroy'])
        ->middleware('permission:bags.delete')->name('bags.destroy');

    Route::post('/bags/add-customers-bulk', [BagController::class, 'addCustomersBulk'])
        ->middleware('permission:bags.edit')->name('bags.add-customers-bulk');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/net/{customer}/group/{group}', [ReportController::class, 'netReservation'])
        ->middleware('permission:reports.view')->name('netReservation');

    Route::get('/nomination/{customer_id}/{group_id}', [ReportController::class, 'nomination'])
        ->middleware('permission:reports.view')->name('nomination');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/employees', [EmployeeController::class, 'index'])
        ->middleware('permission:employees.view')->name('employees.index');

    Route::post('/employees', [EmployeeController::class, 'store'])
        ->middleware('permission:employees.create')->name('employees.store');

    Route::put('/employees/{id}', [EmployeeController::class, 'update'])
        ->middleware('permission:employees.edit')->name('employees.update');

    Route::delete('/employees/{id}', [EmployeeController::class, 'destroy'])
        ->middleware('permission:employees.delete')->name('employees.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/payment-methods', [PaymentMethodController::class, 'index'])
        ->middleware('permission:payment_methods.view')->name('payment-methods.index');
    Route::post('/payment-methods', [PaymentMethodController::class, 'store'])
        ->middleware('permission:payment_methods.manage')->name('payment-methods.store');
    Route::delete('/payment-methods/{paymentMethod}', [PaymentMethodController::class, 'destroy'])
        ->middleware('permission:payment_methods.manage')->name('payment-methods.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/treasuries', [TreasuryController::class, 'index'])
        ->middleware('permission:treasuries.view')->name('treasuries.index');
    Route::post('/treasuries', [TreasuryController::class, 'store'])
        ->middleware('permission:treasuries.manage')->name('treasuries.store');
    Route::delete('/treasuries/{treasury}', [TreasuryController::class, 'destroy'])
        ->middleware('permission:treasuries.manage')->name('treasuries.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/entries', [EntryController::class, 'index'])
        ->middleware('permission:entries.view')->name('entries.index');
    Route::post('/entries', [EntryController::class, 'store'])
        ->middleware('permission:entries.manage')->name('entries.store');
    Route::delete('/entries/{entry}', [EntryController::class, 'destroy'])
        ->middleware('permission:entries.manage')->name('entries.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/dues', [DueController::class, 'index'])
        ->middleware('permission:dues.view')->name('dues.index');
    Route::post('/dues', [DueController::class, 'store'])
        ->middleware('permission:dues.manage')->name('dues.store');
    Route::delete('/dues/{due}', [DueController::class, 'destroy'])
        ->middleware('permission:dues.manage')->name('dues.destroy');

    // حساب التقرير المالي لكل مجموعة
    Route::get('/groups/{group}/financial-report', [EntryController::class, 'financialReport'])
        ->middleware('permission:reports.view')->name('groups.financial_report');

    // عرض كشف حساب العميل
    Route::get('/customers/{customer}/statement', [EntryController::class, 'statement'])
        ->middleware('permission:entries.view')->name('customers.statement');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // مسار عقد الوزارة
    Route::get('/clients/{client}/contracts/ministry', [ReportController::class, 'ministry'])
        ->middleware('permission:contracts.ministry')->name('contracts.ministry');

    // مسار عقد الشركة
    Route::get('/clients/{client}/contracts/company', [ReportController::class, 'company'])
        ->middleware('permission:contracts.company')->name('contracts.company');
});

Route::middleware(['auth', 'verified', 'permission:permissions.manage'])->group(function () {
    Route::get('/users/permissions', [UserPermissionController::class, 'index'])
        ->name('users.permissions.index');
    Route::put('/users/{user}/permissions', [UserPermissionController::class, 'update'])
        ->name('users.permissions.update');
});

require __DIR__ . '/auth.php';
