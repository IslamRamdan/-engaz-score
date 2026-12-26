<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\Delegate;
use App\Models\Due;
use App\Models\Entry;
use App\Models\Group;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Inertia\Response;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;

class CustomerController extends Controller
{
    /**
     * صفحة إنشاء عميل
     */
    public function create()
    {
        $dues = Due::all(); // جلب الاستحقاقات
        return Inertia::render('Customers/Create', [
            'delegates' => Delegate::where('company_id', auth()->user()->company_id)
                ->get(['id', 'name']),
            'dues' => $dues,
        ]);
    }

    public function store(Request $request)
    {

        try {
            $companyId = auth()->user()->company_id; // جلب معرف الشركة للمستخدم الحالي
            // 1. التحقق من البيانات مباشرة داخل الـ Controller
            $validated = $request->validate([
                // البيانات الأساسية
                'name_ar' => ['required', 'string', 'max:255'],
                'name_en' => ['nullable', 'string', 'max:255'],
                'gender' => ['nullable', 'in:male,female'],
                'birth_date' => ['nullable', 'date'],
                'nationality' => ['nullable', 'string', 'max:100'],
                'marital_status' => ['nullable', 'string', 'max:50'],

                // التواصل والعناوين
                'phone' => [
                    'nullable',
                    'string',
                    'max:20',
                    Rule::unique('customers', 'phone')->where(function ($query) use ($companyId) {
                        return $query->where('company_id', $companyId);
                    }),
                ],
                'whatsapp' => [
                    'nullable',
                    'string',
                    'max:20',
                    Rule::unique('customers', 'whatsapp')->where(function ($query) use ($companyId) {
                        return $query->where('company_id', $companyId);
                    }),
                ],
                'governorate' => ['nullable', 'string', 'max:100'],
                'address' => ['nullable', 'string'],

                // الجواز والهوية
                'passport_number' => [
                    'nullable',
                    'string',
                    'max:50',
                    Rule::unique('customers', 'passport_number')->where(function ($query) use ($companyId) {
                        return $query->where('company_id', $companyId);
                    }),
                ],
                'passport_issue_date' => ['nullable', 'date'],
                'passport_expiry_date' => ['nullable', 'date', 'after_or_equal:passport_issue_date'],
                'passport_issue_place' => ['nullable', 'string', 'max:150'],
                'mrz' => ['nullable', 'string'],
                'national_id' => [
                    'nullable',
                    'string',
                    'max:50',
                    Rule::unique('customers', 'national_id')->where(function ($query) use ($companyId) {
                        return $query->where('company_id', $companyId);
                    }),
                ],
                // التأشيرات
                'visa_number' => ['nullable', 'string', 'max:50'],
                'e_number' => ['nullable', 'string', 'max:50'],

                // الحالات
                'medical_status' => ['nullable', 'in:booked,fit,unfit'],
                'medical_token' => ['nullable', 'string', 'max:255'],
                'lab_status' => ['nullable', 'in:booked,positive,negative'],
                'enet_status' => ['nullable', 'in:booked,not_booked'],

                // ملاحظات
                'notes' => ['nullable', 'string'],

                // الملفات
                'passport_image' => ['nullable', 'file', 'image'],
                'personal_image' => ['nullable', 'file', 'image'],
                'national_id_image' => ['nullable', 'file', 'image'],
                'job_proof_image' => ['nullable', 'file', 'image'],

                // المندوب
                'delegate_id' => ['nullable', 'exists:delegates,id'],
                'due_ids' => 'nullable|array',
                'due_ids.*' => 'exists:dues,id',
            ], [
                // =========================
                // رسائل بالعربي
                // =========================

                'name_ar.required' => 'الاسم بالعربية مطلوب',
                'name_ar.string' => 'الاسم بالعربية يجب أن يكون نص',
                'name_ar.max' => 'الاسم بالعربية طويل جدًا',
                'phone.unique' => 'رقم الهاتف هذا مسجل مسبقاً لعميل آخر في شركتكم.',
                'whatsapp.unique' => 'رقم الواتساب هذا مسجل مسبقاً لعميل آخر في شركتكم.',
                'passport_number.unique' => 'رقم جواز السفر هذا مسجل مسبقاً لعميل آخر في شركتكم.',
                'national_id.unique' => 'الرقم القومي هذا مسجل مسبقاً لعميل آخر في شركتكم.',
                'name_en.string' => 'الاسم بالإنجليزية يجب أن يكون نص',

                'gender.in' => 'النوع يجب أن يكون ذكر أو أنثى',

                'birth_date.date' => 'تاريخ الميلاد غير صحيح',

                'nationality.max' => 'الجنسية طويلة جدًا',

                'phone.max' => 'رقم الهاتف غير صالح',
                'whatsapp.max' => 'رقم الواتساب غير صالح',

                'passport_number.max' => 'رقم الجواز طويل جدًا',
                'passport_issue_date.date' => 'تاريخ إصدار الجواز غير صحيح',
                'passport_expiry_date.date' => 'تاريخ انتهاء الجواز غير صحيح',
                'passport_expiry_date.after_or_equal' => 'تاريخ انتهاء الجواز يجب أن يكون بعد أو يساوي تاريخ الإصدار',

                'national_id.max' => 'الرقم القومي غير صالح',

                'medical_status.in' => 'حالة الكشف الطبي غير صحيحة',
                'lab_status.in' => 'حالة المعمل غير صحيحة',
                'enet_status.in' => 'حالة حجز النت غير صحيحة',

                'passport_image.image' => 'صورة الجواز يجب أن تكون صورة',
                'personal_image.image' => 'الصورة الشخصية يجب أن تكون صورة',
                'national_id_image.image' => 'صورة الهوية يجب أن تكون صورة',
                'job_proof_image.image' => 'إثبات المهنة يجب أن يكون صورة',

                'delegate_id.exists' => 'المندوب المختار غير موجود',
            ]);

            // استخدام الترانزأكشن لحماية كتابة الجداول
            DB::transaction(function () use ($request, &$validated) {

                // 2. معالجة وتخزين الملفات والصور المرفوعة (إن وجدت)
                $fileFields = ['passport_image', 'personal_image', 'national_id_image', 'job_proof_image'];
                foreach ($fileFields as $field) {
                    if ($request->hasFile($field)) {
                        $validated[$field] = $request->file($field)->store('customers/attachments', 'public');
                    }
                }

                // 3. تعيين قيم الشركة والمستخدم الحالي تلقائياً من الجلسة
                $validated['company_id'] = Auth::user()->company_id;
                $validated['created_by'] = Auth::id();

                $customerData = array_diff_key($validated, array_flip(['delegate_id']));
                // 4. إنشاء سجل العميل الأساسي
                $customer = Customer::create($customerData);

                if ($request->has('due_ids')) {
                    $customer->dues()->sync($request->due_ids);
                }

                // 5. ربط المندوب في الجدول الوسيط (customer_delegate) إذا تم اختياره
                if ($request->filled('delegate_id')) {
                    $customer->delegates()->attach($request->delegate_id, [
                        'assigned_at' => now(),
                        'changed_by'  => Auth::id(),
                        'created_at'  => now(),
                        'updated_at'  => now(),
                    ]);
                }
            });

            return redirect()->route('customers.index')->with('success', 'تم حفظ العميل بنجاح');
        } catch (\Exception $e) {
            return back()->withInput()->withErrors([
                'error' => 'حدث خطأ أثناء الحفظ: ' . $e->getMessage()
            ]);
        }
    }

    /**
     * صفحة عرض العملاء (اختياري)
     */
    public function index()
    {
        $customers = Customer::with(['latestDelegate', 'groups'])
            ->where('company_id', auth()->user()->company_id)
            ->latest()
            ->get();

        $groups = Group::where('company_id', auth()->user()->company_id)->get();


        return Inertia::render('Customers/Index', [
            'customers' => $customers,
            'groups' => $groups,
        ]);
    }

    public function edit(Customer $customer)
    {
        $customer->load('dues'); // تحميل الاستحقاقات المرتبطة بالعميل
        // التأكد أن العميل تابع لنفس الشركة (أمان إضافي)
        if ($customer->company_id !== auth()->user()->company_id) {
            abort(403, 'غير مصرح لك بتعديل بيانات هذا العميل.');
        }
        $dues = Due::all(); // جلب كل الاستحقاقات المتاحة
        // جلب معرف آخر مندوب تم تعيينه للعميل إن وجد
        $currentDelegateId = $customer->latestDelegate()->first()?->id;

        // جلب قائمة المندوبين المتاحين للشركة لعرضهم في قائمة الاختيار (Dropdown)
        $delegates = Delegate::where('company_id', auth()->user()->company_id)->get(['id', 'name']);

        return Inertia::render('Customers/Edit', [
            'customer' => $customer,
            'current_delegate_id' => $currentDelegateId,
            'delegates' => $delegates,
            'dues' => $dues,
        ]);
    }

    /**
     * تحديث بيانات العميل في قاعدة البيانات
     */
    public function update(Request $request, Customer $customer)
    {
        // جلب معرف الشركة للمستخدم الحالي
        $companyId = auth()->user()->company_id;

        // حماية: التأكد من أن العميل يخص نفس الشركة
        if ($customer->company_id !== $companyId) {
            abort(403);
        }

        // 1. الفاليديشن مع منع التكرار على مستوى النظام كاملاً باستثناء العميل الحالي (Ignore)
        $validated = $request->validate([
            'name_ar'              => ['required', 'string', 'max:255'],
            'name_en'              => ['nullable', 'string', 'max:255'],
            'gender'               => ['nullable', 'in:male,female'],
            'birth_date'           => ['nullable', 'date'],
            'nationality'          => ['nullable', 'string', 'max:100'],
            'marital_status'       => ['nullable', 'string', 'max:50'],

            // منع تكرار الهاتف والواتساب في النظام كله عدا العميل الحالي
            'phone'                => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('customers', 'phone')->ignore($customer->id)
            ],
            'whatsapp'             => [
                'nullable',
                'string',
                'max:20',
                Rule::unique('customers', 'whatsapp')->ignore($customer->id)
            ],

            'governorate'          => ['nullable', 'string', 'max:100'],
            'address'              => ['nullable', 'string'],

            // منع تكرار جواز السفر والرقم القومي في النظام كله عدا العميل الحالي
            'passport_number'      => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('customers', 'passport_number')->ignore($customer->id)
            ],
            'passport_issue_date'  => ['nullable', 'date'],
            'passport_expiry_date' => ['nullable', 'date', 'after_or_equal:passport_issue_date'],
            'passport_issue_place' => ['nullable', 'string', 'max:150'],
            'mrz'                  => ['nullable', 'string'],

            'national_id'          => [
                'nullable',
                'string',
                'max:50',
                Rule::unique('customers', 'national_id')->ignore($customer->id)
            ],

            'visa_number'          => ['nullable', 'string', 'max:50'],
            'e_number'             => ['nullable', 'string', 'max:50'],
            'notes'                => ['nullable', 'string'],

            // المندوب
            'delegate_id'          => ['nullable', 'exists:delegates,id'],

            // الملفات والصور
            'passport_image'       => ['nullable', 'file', 'image'],
            'personal_image'       => ['nullable', 'file', 'image'],
            'national_id_image'    => ['nullable', 'file', 'image'],
            'job_proof_image'      => ['nullable', 'file', 'image'],
            'due_ids' => 'nullable|array',
            'due_ids.*' => 'exists:dues,id',
        ], [
            // رسائل الخطأ بالعربية المحدثة لتناسب المنع العام
            'phone.unique'           => 'رقم الهاتف هذا مسجل مسبقاً لعميل آخر في النظام.',
            'whatsapp.unique'        => 'رقم الواتساب هذا مسجل مسبقاً لعميل آخر في النظام.',
            'passport_number.unique' => 'رقم جواز السفر هذا مسجل مسبقاً لعميل آخر في النظام.',
            'national_id.unique'     => 'الالرقم القومي هذا مسجل مسبقاً لعميل آخر في النظام.',
        ]);

        DB::transaction(function () use ($request, $customer, &$validated) {

            // 2. معالجة وتحديث الملفات والصور (حذف القديم من السيرفر فوراً إذا تم رفع جديد)
            $fileFields = ['passport_image', 'personal_image', 'national_id_image', 'job_proof_image'];
            foreach ($fileFields as $field) {
                if ($request->hasFile($field)) {
                    // إذا كان الحقل يحتوي على مسار صورة قديمة، يتم حذفها من القرص تماماً
                    if ($customer->$field) {
                        Storage::disk('public')->delete($customer->$field);
                    }
                    // تخزين الصورة الجديدة في مجلد المرفقات
                    $validated[$field] = $request->file($field)->store('customers/attachments', 'public');
                } else {
                    // في حال عدم رفع ملف جديد، نحذف الحقل من مصفوفة التحديث ليبقى القديم مخزناً كما هو
                    unset($validated[$field]);
                }
            }

            // 3. عزل الـ delegate_id لمنع خطأ الـ SQL الحاد
            $newDelegateId = $validated['delegate_id'] ?? null;
            $customerData = array_diff_key($validated, array_flip(['delegate_id']));

            // 4. تحديث سجل العميل في جدول قاعدة البيانات الرئيسي
            $customer->update($customerData);

            if ($request->has('due_ids')) {
                $customer->dues()->sync($request->due_ids);
            } else {
                $customer->dues()->detach(); // لو لم يتم اختيار شيء يتم مسح القديم
            }

            // 5. تحديث المندوب في الجدول الوسيط إذا تغير عن المندوب الأخير للعميل
            $oldDelegateId = $customer->latestDelegate()->first()?->id;

            if ($newDelegateId != $oldDelegateId) {
                // إنهاء علاقة المندوب القديم عن طريق وضع تاريخ ended_at
                if ($oldDelegateId) {
                    $customer->delegates()->updateExistingPivot($oldDelegateId, [
                        'ended_at' => now(),
                        'changed_by' => Auth::id()
                    ]);
                }

                // إنشاء علاقة مع المندوب الجديد في سطر جديد بالجدول الوسيط
                if ($newDelegateId) {
                    $customer->delegates()->attach($newDelegateId, [
                        'assigned_at' => now(),
                        'changed_by'  => Auth::id(),
                        'created_at'  => now(),
                        'updated_at'  => now(),
                    ]);
                }
            }
        });

        return redirect()->back()->with('success', 'تم تحديث بيانات العميل بنجاح ');
    }
    public function show(Customer $customer)
    {
        // جلب المندوب الحالي المرتبط بالعميل (آخر مندوب مسند إليه)
        $currentDelegateId = $customer->delegates()
            ->orderByDesc('customer_delegate.created_at') // عدّلي اسم عمود التاريخ لو مختلف
            ->value('delegates.id');

        return Inertia::render('Customers/Show', [
            'customer' => $customer->only([
                'id',
                'name_ar',
                'name_en',
                'gender',
                'birth_date',
                'nationality',
                'marital_status',
                'phone',
                'whatsapp',
                'governorate',
                'address',
                'passport_number',
                'passport_issue_date',
                'passport_expiry_date',
                'passport_issue_place',
                'mrz',
                'national_id',
                'visa_number',
                'notes',
                'passport_image',
                'personal_image',
                'national_id_image',
                'job_proof_image',
                'created_at',
                'updated_at',
            ]),
            'current_delegate_id' => $currentDelegateId,
            'delegates' => Delegate::select('id', 'name')->orderBy('name')->get(),
        ]);
    }

    public function delegate_history($customer)
    {
        # code...
        $history = DB::table('customer_delegate')
            ->join('delegates', 'delegates.id', '=', 'customer_delegate.delegate_id')
            ->leftJoin('users', 'users.id', '=', 'customer_delegate.changed_by')
            ->where('customer_delegate.customer_id', $customer)
            ->select(
                'delegates.name as delegate_name',
                'delegates.phone',
                'users.name as changed_by_name',
                'customer_delegate.assigned_at',
                'customer_delegate.ended_at'
            )
            ->orderByDesc('customer_delegate.assigned_at')
            ->get();

        $customer = Customer::find($customer);

        return Inertia::render('Customers/DelegateHistory', [
            'customer_id'   => $customer->id,
            'customer_name' => $customer->name_ar ?: $customer->name_en,
            'history' => $history,
        ]);
    }

    //     public function extractPassport(Request $request)
    //     {
    //         $request->validate([
    //             'passport_image' => 'required|image', // 8MB
    //         ]);

    //         $file = $request->file('passport_image');
    //         $base64Image = base64_encode(file_get_contents($file->getRealPath()));
    //         $mimeType = $file->getMimeType();

    //         $prompt = <<<PROMPT
    // أنت أداة استخراج بيانات من صور جوازات السفر. افحص الصورة المرفقة واستخرج البيانات التالية بدقة.
    // أعد فقط كائن JSON صالح بدون أي نص إضافي أو علامات markdown، بهذا الشكل بالضبط:

    // {
    //   "name_ar": "الاسم الكامل بالعربية إن وجد أو فارغ",
    //   "name_en": "الاسم كما هو مكتوب بالإنكليزية في الجواز (Given Names + Surname)",
    //   "gender": "male أو female أو فارغ",
    //   "birth_date": "YYYY-MM-DD أو فارغ",
    //   "nationality": "الجنسية بالعربية إن أمكن استنتاجها (مثال: يمني، مصري) أو الكود الموجود في الجواز",
    //   "passport_number": "رقم الجواز",
    //   "passport_issue_date": "YYYY-MM-DD أو فارغ",
    //   "passport_expiry_date": "YYYY-MM-DD أو فارغ",
    //   "passport_issue_place": "جهة الإصدار إن وجدت أو فارغ",
    //   "address": "العنوان باللغة العربية إن أمكن استنتاجه أو فارغ لو غير موجودة حط مكان الميلاد",
    //   "governorate": "باللغة العربية إن أمكن استنتاجها أو فارغ او مكان الميلاد",
    //   "national_id": "الرقم القومي انجليزي إن وجد أو فارغ",
    //   "mrz": "سطرا الـ MRZ كاملين كما هما مطبوعين، مفصولين بـ \\n"
    // }

    // إذا كان أي حقل غير واضح أو غير موجود في الصورة، اجعل قيمته سلسلة نصية فارغة "".
    // لا تخترع بيانات غير موجودة في الصورة.
    // PROMPT;

    //         try {
    //             // جلب المفتاح بأمان عبر الكومبوننت config وليس env مباشرة
    //             $apiKey = config('services.gemini.key');

    //             $response = Http::timeout(30)->post(
    //                 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=' . $apiKey,
    //                 [
    //                     'contents' => [[
    //                         'parts' => [
    //                             ['text' => $prompt],
    //                             [
    //                                 'inline_data' => [
    //                                     'mime_type' => $mimeType,
    //                                     'data' => $base64Image,
    //                                 ],
    //                             ],
    //                         ],
    //                     ]],
    //                     'generationConfig' => [
    //                         'temperature' => 0,
    //                         'responseMimeType' => 'application/json', // يضمن إرجاع JSON نظيف من الموديل
    //                     ],
    //                 ]
    //             );

    //             if (!$response->successful()) {
    //                 Log::error('Gemini API error', ['body' => $response->body()]);
    //                 return response()->json(['error' => 'فشل الاتصال بخدمة الاستخراج من المزود'], 502);
    //             }

    //             $text = data_get($response->json(), 'candidates.0.content.parts.0.text', '{}');

    //             // فك النص مباشرة لأن الاستجابة نقية بدون علامات ماردكاوم
    //             $data = json_decode($text, true);

    //             if (!is_array($data)) {
    //                 Log::error('Gemini returned invalid JSON structure', ['returned_text' => $text]);
    //                 return response()->json(['error' => 'تعذر تحليل وتنسيق بيانات الجواز المرجوعة'], 422);
    //             }

    //             // JSON_UNESCAPED_UNICODE تمنع تحول اللغة العربية لرموز مشفرة مثل \u0627\u0644
    //             return response()->json(['data' => $data], 200, [], JSON_UNESCAPED_UNICODE);
    //         } catch (\Throwable $e) {
    //             Log::error('Passport extraction failed', ['message' => $e->getMessage()]);
    //             return response()->json(['error' => 'حدث خطأ غير متوقع أثناء استخراج البيانات'], 500);
    //         }
    //     }


    public function extractPassport(Request $request)
    {
        $request->validate([
            'passport_image' => 'required|image|max:8192', // 8MB
        ]);

        $file = $request->file('passport_image');
        $base64Image = base64_encode(file_get_contents($file->getRealPath()));
        $mimeType = $file->getMimeType();

        $apiKey = config('services.gemini.key');

        if (empty($apiKey)) {
            Log::error('Gemini API key is missing in config/services.php');
            return response()->json(['error' => 'إعداد مفتاح Gemini غير مكتمل على السيرفر'], 500);
        }

        // رتّب الموديلات من الأسرع/الأفضل إلى البدائل المتاحة لديك
        $models = [
            'gemini-3.1-flash-lite',
            'gemini-3.5-flash-lite',
            'gemini-2.5-flash',
        ];

        $prompt = <<<PROMPT
أنت أداة استخراج بيانات من صور جوازات السفر. افحص الصورة المرفقة واستخرج البيانات التالية بدقة.
أعد فقط كائن JSON صالح بدون أي نص إضافي أو علامات markdown، بهذا الشكل بالضبط:

{
  "name_ar": "الاسم الكامل بالعربية إن وجد أو فارغ",
  "name_en": "الاسم كما هو مكتوب بالإنكليزية في الجواز (Given Names + Surname)",
  "gender": "male أو female أو فارغ",
  "birth_date": "YYYY-MM-DD أو فارغ",
  "nationality": "الجنسية بالعربية إن أمكن استنتاجها (مثال: يمني، مصري) أو الكود الموجود في الجواز",
  "passport_number": "رقم الجواز",
  "passport_issue_date": "YYYY-MM-DD أو فارغ",
  "passport_expiry_date": "YYYY-MM-DD أو فارغ",
  "passport_issue_place": "جهة الإصدار إن وجدت أو فارغ",
  "address": "العنوان باللغة العربية إن أمكن استنتاجه أو فارغ لو غير موجودة حط مكان الميلاد",
  "governorate": "باللغة العربية إن أمكن استنتاجها أو فارغ او مكان الميلاد",
  "national_id": "الرقم القومي انجليزي إن وجد أو فارغ",
  "mrz": "سطرا الـ MRZ كاملين كما هما مطبوعين، مفصولين بـ \\n"
}

إذا كان أي حقل غير واضح أو غير موجود في الصورة، اجعل قيمته سلسلة نصية فارغة "".
لا تخترع بيانات غير موجودة في الصورة.
PROMPT;

        $payload = [
            'contents' => [[
                'parts' => [
                    ['text' => $prompt],
                    [
                        'inline_data' => [
                            'mime_type' => $mimeType,
                            'data' => $base64Image,
                        ],
                    ],
                ],
            ]],
            'generationConfig' => [
                'temperature' => 0,
                'responseMimeType' => 'application/json',
            ],
        ];

        try {
            $successfulResponse = null;
            $lastFailedResponse = null;
            $attemptedModels = [];

            foreach ($models as $model) {
                $attemptedModels[] = $model;
                $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";

                try {
                    $response = Http::withHeaders([
                        'x-goog-api-key' => $apiKey,
                        'Content-Type' => 'application/json',
                    ])
                        ->timeout(45)
                        ->retry(1, 800, function ($exception) {
                            if ($exception instanceof \Illuminate\Http\Client\RequestException) {
                                return in_array($exception->response->status(), [429, 500, 502, 503, 504], true);
                            }
                            return true;
                        })
                        ->post($url, $payload);
                } catch (\Throwable $modelException) {
                    Log::warning('Gemini model request threw exception, trying next model', [
                        'model' => $model,
                        'message' => $modelException->getMessage(),
                    ]);
                    continue;
                }

                if ($response->successful()) {
                    $successfulResponse = $response;
                    break;
                }

                $lastFailedResponse = $response;

                Log::warning('Gemini model failed, trying fallback model', [
                    'model' => $model,
                    'status' => $response->status(),
                    'body' => $response->body(),
                ]);

                // إذا كان الخطأ 401 أو 403 (مشكلة مفتاح/صلاحيات) فغالباً سيؤثر على كل الموديلات
                if (in_array($response->status(), [401, 403], true)) {
                    break;
                }
            }

            if (!$successfulResponse) {
                $status = $lastFailedResponse ? $lastFailedResponse->status() : 503;

                Log::error('All Gemini models failed for passport extraction', [
                    'attempted_models' => $attemptedModels,
                    'last_status' => $status,
                    'last_body' => $lastFailedResponse?->body(),
                ]);

                return response()->json([
                    'error' => in_array($status, [401, 403], true)
                        ? 'مفتاح API غير صالح أو يفتقر للصلاحيات المطلوبة'
                        : 'جميع الموديلات مضغوطة مؤقتاً، يرجى المحاولة بعد قليل',
                    'provider_status' => $status,
                    'attempted_models' => $attemptedModels,
                ], in_array($status, [401, 403, 429, 503], true) ? $status : 502);
            }

            $text = data_get($successfulResponse->json(), 'candidates.0.content.parts.0.text', '{}');
            $data = json_decode($text, true);

            if (!is_array($data)) {
                Log::error('Gemini returned invalid JSON structure', ['returned_text' => $text]);
                return response()->json(['error' => 'تعذر تحليل وتنسيق بيانات الجواز المرجوعة'], 422);
            }

            return response()->json(['data' => $data], 200, [], JSON_UNESCAPED_UNICODE);
        } catch (\Throwable $e) {
            Log::error('Passport extraction failed', ['message' => $e->getMessage()]);
            return response()->json(['error' => 'حدث خطأ غير متوقع أثناء استخراج البيانات'], 500);
        }
    }

    public function search(): Response
    {
        return Inertia::render('Customers/Search');
    }

    public function search_results(Request $request)
    {
        $search = trim((string) $request->input('search', ''));

        if ($search === '') {
            return response()->json(['data' => [], 'total' => 0]);
        }

        $companyId = auth()->user()->company_id;

        $cleanSearch = preg_replace('/\s+/', '', $search);
        $isNumericId = ctype_digit($search);

        // كلمات البحث بعد التطبيع (كل كلمة لازم تكون موجودة في الاسم بأي ترتيب)
        $normalized = $this->normalizeArabic($search);
        $tokens = $normalized === '' ? [] : array_values(array_unique(explode(' ', $normalized)));

        // الاسم العربي + الإنجليزي بعد التطبيع داخل الـ SQL
        $nameSql = $this->sqlNormalizeArabic("CONCAT_WS(' ', name_ar, name_en)");

        $customers = Customer::query()
            ->where('company_id', $companyId)
            ->select([
                'id',
                'name_ar',
                'name_en',
                'personal_image',
                'passport_number',
                'national_id',
                'phone',
                'whatsapp',
                'mrz',
            ])
            ->with([
                'groups' => function ($q) {
                    $q->select('groups.id', 'groups.name');
                },
            ])
            ->where(function ($q) use ($search, $cleanSearch, $tokens, $nameSql, $isNumericId) {
                if ($isNumericId) {
                    $q->orWhere('id', (int) $search);
                }

                if ($tokens) {
                    $q->where(function ($names) use ($tokens, $nameSql) {
                        foreach ($tokens as $token) {
                            $names->whereRaw(
                                "{$nameSql} LIKE ?",
                                ['%' . addcslashes($token, '\\%_') . '%']
                            );
                        }
                    });
                }

                $q->orWhere('passport_number', 'like', "%{$search}%")
                    ->orWhere('national_id', 'like', "%{$search}%")
                    ->orWhereRaw(
                        "REPLACE(REPLACE(REPLACE(mrz, '\\n', ''), '\\r', ''), ' ', '') LIKE ?",
                        ["%{$cleanSearch}%"]
                    );
            })
            ->when($isNumericId, function ($q) use ($search) {
                $q->orderByRaw('CASE WHEN id = ? THEN 0 ELSE 1 END', [(int) $search]);
            })
            ->latest()
            ->limit(30)
            ->get();

        // تشخيص مؤقت لمشكلة عدم ظهور العميل #13 — احذفه بعد التأكد من السبب
        $debug13 = Customer::withoutGlobalScopes()
            ->select('id', 'company_id', 'name_ar', 'deleted_at')
            ->find(13);

        return response()->json([
            'debug_company_id' => $companyId,
            'debug_customer_13' => $debug13,
            'data' => $customers,
            'total' => $customers->count(),
        ]);
    }




    /** الحروف اللي بتتوحّد (القيمة الفاضية = الحرف بيتشال) */
    private function arabicMap(): array
    {
        return [
            'أ' => 'ا',
            'إ' => 'ا',
            'آ' => 'ا',
            'ٱ' => 'ا',
            'ى' => 'ي',
            'ئ' => 'ي',
            'ؤ' => 'و',
            'ة' => 'ه',
            'ء' => '',
            "\u{0640}" => '',                                      // التطويل
            "\u{064B}" => '',
            "\u{064C}" => '',
            "\u{064D}" => '',  // التشكيل
            "\u{064E}" => '',
            "\u{064F}" => '',
            "\u{0650}" => '',
            "\u{0651}" => '',
            "\u{0652}" => '',
        ];
    }

    /** تطبيع نص البحث في PHP */
    private function normalizeArabic(string $text): string
    {
        // حروف مخفية، والمسافة الغريبة (NBSP) تبقى مسافة عادية
        $text = preg_replace('/[\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2066}-\x{2069}\x{FEFF}]/u', '', $text);
        $text = str_replace("\u{00A0}", ' ', $text);

        $text = strtr($text, $this->arabicMap());

        return trim(preg_replace('/\s+/u', ' ', mb_strtolower($text)));
    }

    /** نفس التطبيع بس كتعبير SQL على عمود (MySQL) */
    private function sqlNormalizeArabic(string $expression): string
    {
        foreach ($this->arabicMap() as $from => $to) {
            $expression = "REPLACE({$expression}, '{$from}', '{$to}')";
        }

        return $expression;
    }

    public function export(Request $request)
    {
        $request->validate([
            'customer_ids'   => 'sometimes|array',
            'customer_ids.*' => 'integer|exists:customers,id',
            'group_id'       => 'sometimes|integer|exists:groups,id',
        ]);

        $companyId = auth()->user()->company_id;

        $query = Customer::query()->where('company_id', $companyId);

        if ($request->filled('customer_ids')) {
            $query->whereIn('id', $request->input('customer_ids'));
            $fileName = 'customers_selected_' . now()->format('Y-m-d_H-i') . '.xlsx';
        } elseif ($request->filled('group_id')) {
            $groupId = $request->input('group_id');
            $query->whereHas('groups', fn($q) => $q->where('groups.id', $groupId));
            $fileName = 'customers_group_' . $groupId . '_' . now()->format('Y-m-d_H-i') . '.xlsx';
        } else {
            $fileName = 'customers_all_' . now()->format('Y-m-d_H-i') . '.xlsx';
        }

        $customers = $query->orderBy('id')->get();

        // ===== إنشاء ملف الإكسل =====
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setRightToLeft(true);

        $headings = [
            'الاسم بالعربي',
            'الاسم بالإنجليزي',
            'رقم الهاتف',
            'واتساب',
            'الجنس',
            'الجنسية',
            'الرقم القومي',
            'تاريخ الميلاد',
            'المحافظة',
            'العنوان',
            'رقم الجواز',
            'مكان إصدار الجواز',
            'تاريخ إصدار الجواز',
            'تاريخ انتهاء الجواز',
            'رقم التأشيرة',
            'رقم إنجاز (E Number)',
            'الحالة الاجتماعية',
            'ملاحظات',
        ];

        // كتابة الهيدر
        $sheet->fromArray($headings, null, 'A1');

        // تنسيق الهيدر (بولد + خلفية)
        $lastCol = chr(ord('A') + count($headings) - 1); // آخر عمود حرفياً
        $sheet->getStyle("A1:{$lastCol}1")->getFont()->setBold(true);
        $sheet->getStyle("A1:{$lastCol}1")->getFill()
            ->setFillType(Fill::FILL_SOLID)
            ->getStartColor()->setRGB('D9F2E6');
        $sheet->getStyle("A1:{$lastCol}1")->getAlignment()
            ->setHorizontal(Alignment::HORIZONTAL_CENTER);

        // كتابة البيانات
        $row = 2;
        foreach ($customers as $customer) {
            $sheet->fromArray([
                $customer->name_ar,
                $customer->name_en,
                $customer->phone,
                $customer->whatsapp,
                $customer->gender,
                $customer->nationality,
                $customer->national_id,
                $customer->birth_date ? $customer->birth_date->format('Y-m-d') : '',
                $customer->governorate,
                $customer->address,
                $customer->passport_number,
                $customer->passport_issue_place,
                $customer->passport_issue_date ? $customer->passport_issue_date->format('Y-m-d') : '',
                $customer->passport_expiry_date ? $customer->passport_expiry_date->format('Y-m-d') : '',
                $customer->visa_number,
                $customer->e_number,
                $customer->marital_status,
                $customer->notes,
            ], null, "A{$row}");
            $row++;
        }

        // ضبط عرض الأعمدة تلقائيًا
        foreach (range('A', $lastCol) as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        // ===== إخراج الملف مباشرة للمتصفح =====
        $writer = new Xlsx($spreadsheet);

        return response()->streamDownload(function () use ($writer) {
            $writer->save('php://output');
        }, $fileName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    public function search_name(Request $request)
    {
        $q = trim($request->query('q', ''));

        return Customer::query()
            ->select('id', 'name_ar')
            ->when($q !== '', fn($query) => $query->where('name_ar', 'like', "%{$q}%"))
            ->orderBy('name_ar')
            ->limit(20)
            ->get();
    }

    public function testCustomers(Request $request)
    {
        $companyId = auth()->user()->company_id;

        $search = trim((string) $request->query('search', ''));

        $customers = Customer::query()
            ->with(['latestDelegate', 'groups'])
            ->withSum('entries as total_credit', 'credit')
            ->withSum('entries as total_debit', 'debit')
            ->selectSub(
                Entry::selectRaw('COALESCE(SUM(debit), 0) - COALESCE(SUM(credit), 0)')
                    ->whereColumn('entries.customer_id', 'customers.id'),
                'balance'
            )
            ->where('company_id', $companyId)
            ->where('status', 'test')
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($q) use ($search) {
                    $q->where('name_ar', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhereHas('latestDelegate', fn($d) =>
                        $d->where('name', 'like', "%{$search}%"));
                });
            })
            ->latest()
            ->paginate(20)
            ->withQueryString();

        $groups = Group::where('company_id', $companyId)->get();

        return Inertia::render('Customers/TestCustomers', [
            'customers' => $customers,
            'groups' => $groups,
        ]);
    }
}
