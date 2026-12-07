<?php

use App\Http\Controllers\Auth\CompanyRegisterController;
use App\Http\Controllers\Company\UserController;
use App\Http\Controllers\Customer\CustomerController;
use App\Http\Controllers\Delegate\DelegateController;
use App\Http\Controllers\Group\GroupController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Sponsor\SponsorController;
use App\Http\Controllers\Visa\VisaController;
use App\Models\Group;
use App\Models\Visa;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\BagController;
use App\Http\Controllers\DueController;
use App\Http\Controllers\EmployeeController;
use App\Http\Controllers\EntryController;
use App\Http\Controllers\PaymentMethodController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\TreasuryController;
use App\Models\Bag;
use App\Models\Customer;
use App\Models\Delegate;
use App\Models\Entry;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});
Route::middleware(['auth'])->group(function () {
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
        'groups' => Group::where('company_id', $companyId)->active()
            ->withCount([
                'customers',
                'customers as paid_customers_count' => fn($q) => $q->whereRaw("$net > 0"),
                'customers as unpaid_customers_count' => fn($q) => $q->whereRaw("$net <= 0"),
            ])->latest()->get(),
        'visas' => Visa::where('company_id', $companyId)->latest()->get(),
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
})->middleware(['auth', 'verified'])->name('dashboard');





Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

// تسجيل دخول الشركة والاونر
Route::get('/register', [CompanyRegisterController::class, 'create']);

Route::post('/company/register', [CompanyRegisterController::class, 'store'])->name('company.register');
Route::middleware(['auth'])->group(function () {
    Route::get('/company/settings', [CompanyRegisterController::class, 'edit'])->name('company.edit');
    Route::put('/company/{company}', [CompanyRegisterController::class, 'update'])->name('company.update');
});



Route::middleware(['auth'])->group(function () {

    Route::get('/employees', [UserController::class, 'index']);
    Route::post('/employees', [UserController::class, 'store']);
    Route::delete('/employees/{user}', [UserController::class, 'destroy']);
});

Route::middleware(['auth', 'verified'])->group(function () {
    // مسارات المندوبين
    Route::get('/delegates', [DelegateController::class, 'index'])->name('delegates.index');
    Route::post('/delegates', [DelegateController::class, 'store'])->name('delegates.store');
    Route::put('/delegates/{delegate}', [DelegateController::class, 'update'])->name('delegates.update');
    Route::delete('/delegates/{delegate}', [DelegateController::class, 'destroy'])->name('delegates.destroy');
});

Route::middleware(['auth', 'verified'])->group(function () {

    // مسارات إدارة الكفلاء
    Route::get('/sponsors', [SponsorController::class, 'index'])->name('sponsors.index');
    Route::post('/sponsors', [SponsorController::class, 'store'])->name('sponsors.store');
    Route::put('/sponsors/{sponsor}', [SponsorController::class, 'update'])->name('sponsors.update');
    Route::delete('/sponsors/{sponsor}', [SponsorController::class, 'destroy'])->name('sponsors.destroy');
});

Route::middleware(['auth', 'verified'])->group(function () {

    // مسارات إدارة التأشيرات
    Route::get('/visas', [VisaController::class, 'index'])->name('visas.index');
    Route::post('/visas', [VisaController::class, 'store'])->name('visas.store');
    Route::put('/visas/{visa}', [VisaController::class, 'update'])->name('visas.update');
    Route::delete('/visas/{visa}', [VisaController::class, 'destroy'])->name('visas.destroy');
});


Route::middleware(['auth'])->group(function () {

    Route::get('/customers/search', [CustomerController::class, 'search_name'])->name('customers.search_name');

    // استخراج اكسيل للعملاء المحددين
    Route::get('/customers/export', [CustomerController::class, 'export'])
        ->name('customers.export')
        ->middleware('auth');

    // عرض كل العملاء
    Route::get('/customers', [CustomerController::class, 'index'])
        ->name('customers.index');

    // صفحة إنشاء عميل
    Route::get('/customers/create', [CustomerController::class, 'create'])
        ->name('customers.create');

    // حفظ عميل
    Route::post('/customers', [CustomerController::class, 'store'])
        ->name('customers.store');

    // صفحة تعديل عميل
    Route::get('/customers/{customer}/edit', [CustomerController::class, 'edit'])
        ->name('customers.edit');

    // تحديث عميل
    Route::put('/customers/{customer}', [CustomerController::class, 'update'])
        ->name('customers.update');

    Route::get('/customers/{customer}', [CustomerController::class, 'show'])
        ->name('customers.show');

    // تاريخ المندوبين لكل عميل
    Route::get('/customers/delegate/{id}', [CustomerController::class, 'delegate_history'])
        ->name('customer.delegate_history');

    Route::get('/search', [CustomerController::class, 'search'])
        ->name('customers.search');

    // فنكشن البحث نفسه (بيرجع JSON)
    Route::get('/customers/search/results', [CustomerController::class, 'search_results'])
        ->name('customers.search.results');
});


Route::post('/customers/extract-passport', [CustomerController::class, 'extractPassport'])
    ->name('customers.extract-passport');


Route::middleware(['auth'])->prefix('groups')->name('groups.')->group(function () {
    Route::get('/archive', [GroupController::class, 'archive'])->name('archive');
    Route::post('/{group}/archive', [GroupController::class, 'archiveGroup'])->name('archiveGroup');
    Route::post('/{group}/restore', [GroupController::class, 'restore'])->name('restore');
});
Route::middleware(['auth', 'verified'])->group(function () {


    Route::resource('groups', GroupController::class);

    Route::post('groups/{id}/sync-customers', [GroupController::class, 'syncCustomers'])
        ->name('groups.sync-customers');

    Route::post('/groups/{groupId}/customers/add', [GroupController::class, 'addCustomers'])
        ->name('groups.customers.add');

    Route::get('/groups/{id}', [GroupController::class, 'show'])
        ->name('groups.show');

    Route::post(
        '/groups/{group}/customers/remove',
        [GroupController::class, 'removeCustomers']
    )->name('groups.remove-customers');

    Route::delete(
        '/groups/{group}/customers/remove',
        [GroupController::class, 'removeCustomers']
    )->name('groups.remove-customers');

    Route::put('/groups/{group}/customers/{customer}/status', [GroupController::class, 'updateCustomerStatus'])
        ->name('groups.customers.status.update');

    Route::get('/groups/customers/download-data', [GroupController::class, 'downloadData'])
        ->name('groups.customers.download-data');
});

Route::middleware(['auth'])->group(function () {
    Route::resource('bags', BagController::class);

    Route::post('/bags/add-customers-bulk', [BagController::class, 'addCustomersBulk'])
        ->name('bags.add-customers-bulk');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/bags/{bag}', [BagController::class, 'show'])->name('bags.show');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/net/{customer}/group/{group}', [ReportController::class, 'netReservation'])->name('netReservation')
        ->middleware(['auth']);

    Route::get('/nomination/{customer_id}/{group_id}', [ReportController::class, 'nomination'])->name('nomination');
});

Route::middleware(['auth'])->group(function () {

    Route::get('/employees', [EmployeeController::class, 'index'])->name('employees.index');

    Route::post('/employees', [EmployeeController::class, 'store'])->name('employees.store');

    Route::put('/employees/{id}', [EmployeeController::class, 'update'])->name('employees.update');

    Route::delete('/employees/{id}', [EmployeeController::class, 'destroy'])->name('employees.destroy');
});


Route::middleware(['auth'])->group(function () {
    Route::get('/payment-methods', [PaymentMethodController::class, 'index'])->name('payment-methods.index');
    Route::post('/payment-methods', [PaymentMethodController::class, 'store'])->name('payment-methods.store');
    Route::delete('/payment-methods/{paymentMethod}', [PaymentMethodController::class, 'destroy'])->name('payment-methods.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/treasuries', [TreasuryController::class, 'index'])->name('treasuries.index');
    Route::post('/treasuries', [TreasuryController::class, 'store'])->name('treasuries.store');
    Route::delete('/treasuries/{treasury}', [TreasuryController::class, 'destroy'])->name('treasuries.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/entries', [EntryController::class, 'index'])->name('entries.index');
    Route::post('/entries', [EntryController::class, 'store'])->name('entries.store');
    Route::delete('/entries/{entry}', [EntryController::class, 'destroy'])->name('entries.destroy');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/dues', [DueController::class, 'index'])->name('dues.index');
    Route::post('/dues', [DueController::class, 'store'])->name('dues.store');
    Route::delete('/dues/{due}', [DueController::class, 'destroy'])->name('dues.destroy');

    // حساب التقرير المالي لكل مجموعة
    Route::get('/groups/{group}/financial-report', [EntryController::class, 'financialReport'])
        ->name('groups.financial_report');

    // عرض كشف حساب العميل
    Route::get('/customers/{customer}/statement', [EntryController::class, 'statement'])->name('customers.statement');
});

Route::middleware(['auth', 'verified'])->group(function () {
    // مسار عقد الوزارة
    Route::get('/clients/{client}/contracts/ministry', [ReportController::class, 'ministry'])
        ->name('contracts.ministry');

    // مسار عقد الشركة
    Route::get('/clients/{client}/contracts/company', [ReportController::class, 'company'])
        ->name('contracts.company');
});


// Route::get('/customers/export', [CustomerController::class, 'export'])
//     ->name('customers.export');



require __DIR__ . '/auth.php';
