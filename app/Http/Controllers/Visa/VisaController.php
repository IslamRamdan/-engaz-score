<?php

namespace App\Http\Controllers\Visa;

use App\Http\Controllers\Controller;
use App\Models\Bag;
use App\Models\Entry;
use App\Models\PaymentMethod;
use App\Models\Visa;
use App\Models\Sponsor;
use App\Models\Treasury;
use Illuminate\Http\Request;
use Inertia\Inertia;

class VisaController extends Controller
{
    /**
     * عرض قائمة التأشيرات الخاصة بشركة المستخدم الحالي مع الكفلاء المرتبطين بها.
     */
    public function index(Request $request)
    {
        $companyId = $request->user()->company_id;

        // جلب التأشيرات التابعة للشركة مع بيانات الكفيل المرتبط بها (Eager Loading)
        $visas = Visa::where('company_id', $companyId)
            ->with('sponsor:id,name') // جلب الاسم والمعرف الخاص بالكفيل فقط لتحسين الأداء
            ->latest()
            ->get();

        // جلب قائمة الكفلاء المتاحين لنفس الشركة لاستخدامهم في القائمة المنسدلة بالفورم
        $sponsors = Sponsor::where('company_id', $companyId)
            ->select('id', 'name')
            ->get();

        return Inertia::render('Visas/Index', [
            'visas' => $visas,
            'sponsors' => $sponsors
        ]);
    }

    /**
     * حفظ تأشيرة جديدة في قاعدة البيانات.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'             => 'required|string|max:255',
            'type'             => 'required|string|max:100',
            'issue_number'     => 'required|string|max:100',
            'consulate'        => 'required|string|max:255',
            'sponsor_id'       => 'required|exists:sponsors,id',
            'issue_date_hijri' => 'required|string|max:20', // التوثيق بالتاريخ الهجري
        ], [
            'name.required'             => 'حقل اسم التأشيرة مطلوب.',
            'type.required'             => 'حقل نوع التأشيرة مطلوب.',
            'issue_number.required'     => 'حقل رقم الصادر مطلوب.',
            'consulate.required'        => 'حقل القنصلية مطلوب.',
            'sponsor_id.required'       => 'حقل اختيار الكفيل مطلوب.',
            'sponsor_id.exists'         => 'الكفيل المحدد غير موجود في النظام.',
            'issue_date_hijri.required' => 'حقل تاريخ الإصدار الهجري مطلوب.',
        ]);

        // حماية أمنية: التأكد أن الكفيل المختار يخص نفس شركة المستخدم لمنع التلاعب بالـ IDs
        $sponsor = Sponsor::where('id', $request->sponsor_id)
            ->where('company_id', $request->user()->company_id)
            ->first();

        if (!$sponsor) {
            return redirect()->back()->withErrors(['sponsor_id' => 'غير مصرح لك بربط هذا الكفيل.']);
        }

        // إرفاق معرّف الشركة تلقائياً
        $validated['company_id'] = $request->user()->company_id;

        Visa::create($validated);

        return redirect()->back()->with('success', 'تم إضافة التأشيرة بنجاح.');
    }

    /**
     * تحديث بيانات تأشيرة حالية.
     */
    public function update(Request $request, Visa $visa)
    {
        // حماية أمنية: التأكد من ملكية التأشيرة للشركة الحالية
        if ($visa->company_id !== $request->user()->company_id) {
            abort(403, 'غير مصرح لك بتعديل هذه التأشيرة.');
        }

        $validated = $request->validate([
            'name'             => 'required|string|max:255',
            'type'             => 'required|string|max:100',
            'issue_number'     => 'required|string|max:100',
            'consulate'        => 'required|string|max:255',
            'sponsor_id'       => 'required|exists:sponsors,id',
            'issue_date_hijri' => 'required|string|max:20',
        ]);

        // التأكد من ملكية الكفيل الجديد المختار للشركة
        $sponsor = Sponsor::where('id', $request->sponsor_id)
            ->where('company_id', $request->user()->company_id)
            ->first();

        if (!$sponsor) {
            return redirect()->back()->withErrors(['sponsor_id' => 'غير مصرح لك بربط هذا الكفيل.']);
        }

        $visa->update($validated);

        return redirect()->back()->with('success', 'تم تحديث بيانات التأشيرة بنجاح.');
    }

    /**
     * حذف تأشيرة من النظام.
     */
    public function destroy(Request $request, Visa $visa)
    {
        // حماية أمنية: التأكد من ملكية التأشيرة للشركة الحالية
        if ($visa->company_id !== $request->user()->company_id) {
            abort(403, 'غير مصرح لك بحذف هذه التأشيرة.');
        }

        $visa->delete();

        return redirect()->back()->with('success', 'تم حذف التأشيرة بنجاح.');
    }

    public function customers(Visa $visa)
    {
        $user = auth()->user();

        abort_if($visa->company_id !== $user->company_id, 403);

        $visa->load([
            'sponsor',
            'groups' => function ($query) {
                $query->with([
                    'customers' => function ($q) {
                        $q->select('customers.*')
                            ->withPivot(
                                'id',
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
                            )
                            ->orderByPivot('id')
                            ->withSum('entries as total_credit', 'credit')
                            ->withSum('entries as total_debit', 'debit')
                            ->selectSub(
                                Entry::selectRaw('COALESCE(SUM(debit), 0) - COALESCE(SUM(credit), 0)')
                                    ->whereColumn('entries.customer_id', 'customers.id'),
                                'balance'
                            )
                            ->with('latestDelegate');
                    },
                ]);
            },
        ]);

        $flatCustomers = $visa->groups->flatMap(function ($group) {
            return $group->customers->map(function ($customer) use ($group) {
                $row = clone $customer;

                $row->group_id     = $group->id;
                $row->group_name   = $group->name;
                $row->group_notes  = $group->notes;
                $row->balance      = (float) ($customer->balance ?? 0);
                $row->total_credit = (float) ($customer->total_credit ?? 0);
                $row->total_debit  = (float) ($customer->total_debit ?? 0);

                return $row;
            });
        })
            // ترتيب كل الصفوف حسب ترتيب الإضافة (id الـ pivot)
            ->sortBy(fn($row) => $row->pivot->id)
            ->values();

        // تجميع المجموعات لكل عميل مع الإبقاء على التكرار كصفوف مستقلة
        $groupsByCustomer = $flatCustomers->groupBy('id');

        $customers = $flatCustomers
            ->map(function ($row) use ($groupsByCustomer) {
                $rows = $groupsByCustomer->get($row->id, collect());

                $row->groups_list = $rows->map(fn($item) => [
                    'id'    => $item->group_id,
                    'name'  => $item->group_name,
                    'notes' => $item->group_notes,
                    'pivot' => $item->pivot,
                ])->values();

                $row->group_names = $rows->pluck('group_name')->unique()->implode('، ');

                return $row;
            })
            ->values();

        return Inertia::render('Visas/Show-customer', [
            'visa'      => $visa,
            'sponsor'   => $visa->sponsor,
            'customers' => $customers,
            'bags'      => Bag::where('company_id', $user->company_id)->get(['id', 'name']),
            'user'      => $user->only([
                'id',
                'name',
                'email',
                'phone',
                'role',
                'is_active',
                'engaz_email',
                'engaz_password',
                'created_at',
            ]),
        ]);
    }

    public function financialReport(Visa $visa)
    {
        abort_if($visa->company_id !== auth()->user()->company_id, 403);

        $visa->load(['groups.customers' => function ($query) {
            $query->withSum('dues as total_dues', 'amount')
                ->withSum('entries as total_debit', 'debit')
                ->withSum('entries as total_credit', 'credit');
        }]);

        return Inertia::render('Visas/FinancialReport', [
            'visa'           => $visa->only(['id', 'name']),
            'customers'      => $visa->groups->flatMap->customers->unique('id')->values(),
            'treasuries'     => Treasury::all(['id', 'name']),
            'paymentMethods' => PaymentMethod::all(['id', 'name']),
        ]);
    }
}
