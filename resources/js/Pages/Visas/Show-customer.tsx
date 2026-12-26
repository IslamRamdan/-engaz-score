import { useState } from "react";
import AppLayout from "@/Layouts/AppLayout";
import { Head, Link, useForm } from "@inertiajs/react";
import Swal from "sweetalert2";
import { BarChart3 } from "lucide-react";

type StatusPivot = {
    medical_status: string | null;
    medical_token?: string | null;
    lab_status: string | null;
    enet_status: string | null;
    e_number: string | null;
    hospital_address?: string | null;
    has_criminal_record?: boolean | number;
    has_declaration?: boolean | number;
    has_qualification?: boolean | number;
    has_license?: boolean | number;
};

type Customer = {
    id: number;
    group_id: number;
    group_name: string;
    name_ar: string;
    name_en: string | null;
    phone: string | null;
    passport_number: string | null;
    passport_expiry_date: string | null;
    balance?: number | string | null;
    pivot?: StatusPivot;
};

type Props = {
    visa: { id: number; name: string; issue_number: string; job: string };
    sponsor: { name: string; id_number: string } | null;
    customers: Customer[];
};

const rowKey = (c: Customer) => `${c.group_id}-${c.id}`;

const medicalLabels: Record<string, string> = {
    booked: "تم الحجز",
    fit: "لائق",
    unfit: "غير لائق",
};
const labLabels: Record<string, string> = {
    booked: "تم الحجز",
    positive: "إيجابي",
    negative: "سلبي",
};

// لون مستقل لكل حالة
const tones = {
    gray: "bg-zinc-100 text-zinc-600 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
    blue: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-800",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800",
    red: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800",
    violet: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:ring-violet-800",
    teal: "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950 dark:text-teal-300 dark:ring-teal-800",
    orange: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:ring-orange-800",
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-800",
    amber: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800",
};

const medicalTones: Record<string, string> = {
    booked: tones.blue,
    fit: tones.green,
    unfit: tones.red,
};
const labTones: Record<string, string> = {
    booked: tones.violet,
    positive: tones.orange,
    negative: tones.teal,
};

function Badge({ tone, label }: { tone: string; label: string }) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset ${tone}`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {label}
        </span>
    );
}

const btn =
    "px-4 py-2 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition disabled:opacity-40 disabled:cursor-not-allowed";

const checkbox =
    "h-4 w-4 rounded border-zinc-300 dark:border-zinc-600 dark:bg-zinc-900 text-blue-600 focus:ring-blue-500 cursor-pointer";

// ===== مودال الحالة =====
type StatusModalProps = {
    customer: { id: number; pivot?: StatusPivot };
    groupId: number;
    onClose: () => void;
};

function CustomerStatusModal({ customer, groupId, onClose }: StatusModalProps) {
    const pivot = customer.pivot;
    const { data, setData, put, processing } = useForm<{
        medical_status: "booked" | "fit" | "unfit" | null;
        medical_token: string | null;
        lab_status: string | null;
        enet_status: string | null;
        e_number: string | null;
        hospital_address: string | null;
        has_criminal_record: boolean;
        has_declaration: boolean;
        has_qualification: boolean;
        has_license: boolean;
    }>({
        medical_status: (pivot?.medical_status ?? null) as
            | "booked"
            | "fit"
            | "unfit"
            | null,
        medical_token: pivot?.medical_token || "",
        lab_status: pivot?.lab_status || "",
        enet_status: pivot?.enet_status || "not_booked",
        e_number: pivot?.e_number || "",
        hospital_address: pivot?.hospital_address || "",
        has_criminal_record: Boolean(pivot?.has_criminal_record),
        has_declaration: Boolean(pivot?.has_declaration),
        has_qualification: Boolean(pivot?.has_qualification),
        has_license: Boolean(pivot?.has_license),
    });

    return (
        <div
            dir="rtl"
            className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 backdrop-blur-sm transition-opacity"
        >
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl p-6 w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto transform transition-all">
                {/* الهيدر */}
                <div className="flex items-center justify-between mb-6 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></span>
                        تحديث بيانات العميل الطبية
                    </h2>
                    <button
                        onClick={() => onClose()}
                        className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
                    >
                        ✕
                    </button>
                </div>

                {/* الحقول الإدخالية */}
                <div className="space-y-5">
                    {/* قسم الكشف الطبي */}
                    <div className="bg-zinc-50 dark:bg-zinc-800/60 p-4 rounded-xl border border-zinc-100 dark:border-zinc-800/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                الكشف الطبي
                            </label>
                            <select
                                value={data.medical_status ?? ""}
                                onChange={(e) =>
                                    setData(
                                        "medical_status",
                                        e.target.value === ""
                                            ? null
                                            : (e.target.value as
                                                  | "booked"
                                                  | "fit"
                                                  | "unfit"),
                                    )
                                }
                                className="w-full text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition text-zinc-800 dark:text-zinc-200"
                            >
                                <option value="">في انتظار الحجز</option>
                                <option value="booked">تم الحجز</option>
                                <option value="fit">لائق طبياً</option>
                                <option value="unfit">غير لائق</option>
                            </select>
                        </div>

                        {data.medical_status === "booked" && (
                            <div className="flex flex-col gap-1.5">
                                <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                    رقم التوكن
                                </label>
                                <input
                                    type="text"
                                    placeholder="أدخل رقم التوكن"
                                    value={data.medical_token || ""}
                                    onChange={(e) =>
                                        setData("medical_token", e.target.value)
                                    }
                                    className="w-full text-sm border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition text-zinc-800 dark:text-zinc-200"
                                />
                            </div>
                        )}
                    </div>

                    {/* قسم المعامل والنت */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                المعامل
                            </label>
                            <select
                                value={data.lab_status ?? ""}
                                onChange={(e) =>
                                    setData("lab_status", e.target.value)
                                }
                                className="w-full text-sm border border-zinc-200 dark:border-zinc-750 bg-white dark:bg-zinc-900 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition text-zinc-800 dark:text-zinc-200"
                            >
                                <option value="">-- غير محدد --</option>
                                <option value="booked">
                                    في انتظار النتيجة
                                </option>
                                <option value="negative">سلبي</option>
                                <option value="positive">إيجابي</option>
                            </select>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                إنجاز (النت)
                            </label>
                            <select
                                value={data.enet_status || "not_booked"}
                                onChange={(e) =>
                                    setData("enet_status", e.target.value)
                                }
                                className="w-full text-sm border border-zinc-200 dark:border-zinc-750 bg-white dark:bg-zinc-900 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition text-zinc-800 dark:text-zinc-200"
                            >
                                <option value="not_booked">غير محجوز</option>
                                <option value="booked">تم الحجز</option>
                            </select>
                        </div>
                    </div>

                    {/* حقل E Number */}
                    {data.enet_status === "booked" && (
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                E Number
                            </label>
                            <input
                                type="text"
                                placeholder="E-00000000"
                                value={data.e_number || ""}
                                onChange={(e) =>
                                    setData("e_number", e.target.value)
                                }
                                className="w-full text-sm font-mono border border-zinc-200 dark:border-zinc-750 bg-white dark:bg-zinc-900 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition text-zinc-800 dark:text-zinc-200 text-left"
                                dir="ltr"
                            />
                        </div>
                    )}

                    {/* حقل عنوان المستشفى الجديد */}
                    {data.medical_status === "booked" && (
                        <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                عنوان المستشفى
                            </label>
                            <textarea
                                placeholder="أدخل عنوان المستشفى"
                                rows={3} // عدد الأسطر الافتراضية
                                value={data.hospital_address || ""}
                                onChange={(e) =>
                                    setData("hospital_address", e.target.value)
                                }
                                className="w-full text-sm border border-zinc-200 dark:border-zinc-750 bg-white dark:bg-zinc-900 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition text-zinc-800 dark:text-zinc-200 resize-none"
                            />
                        </div>
                    )}

                    {/* المستندات المستلمة */}
                    <div className="space-y-2">
                        <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                            المستندات المستلمة
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            {(
                                [
                                    ["has_criminal_record", "فيش"],
                                    ["has_declaration", "إقرار"],
                                    ["has_qualification", "مؤهل"],
                                    ["has_license", "رخصة"],
                                ] as const
                            ).map(([key, label]) => (
                                <label
                                    key={key}
                                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/60 text-sm font-semibold text-zinc-700 dark:text-zinc-300 cursor-pointer hover:border-emerald-300 dark:hover:border-emerald-700 transition"
                                >
                                    <input
                                        type="checkbox"
                                        checked={data[key]}
                                        onChange={(e) =>
                                            setData(key, e.target.checked)
                                        }
                                        className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 text-emerald-600 accent-emerald-600 focus:ring-emerald-500"
                                    />
                                    <span>{label}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                {/* أزرار التحكم */}
                <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    <button
                        onClick={() => onClose()}
                        className="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl transition-all"
                    >
                        إلغاء
                    </button>

                    <button
                        disabled={processing}
                        onClick={() => {
                            put(
                                route("groups.customers.status.update", [
                                    groupId,
                                    customer.id,
                                ]),
                                {
                                    preserveScroll: true,
                                    onSuccess: () => onClose(),
                                },
                            );
                        }}
                        className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-sm shadow-emerald-500/10 transition-all flex items-center gap-1.5"
                    >
                        {processing ? (
                            <>
                                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                                جاري الحفظ...
                            </>
                        ) : (
                            "حفظ التعديلات"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

export default function Customers({ visa, sponsor, customers }: Props) {
    const [selected, setSelected] = useState<string[]>([]);
    const [groupFilter, setGroupFilter] = useState("");
    const [search, setSearch] = useState("");
    const [statusModal, setStatusModal] = useState<Customer | null>(null);

    const groups = Array.from(
        new Map(customers.map((c) => [c.group_id, c.group_name])),
    );
    const q = search.trim().toLowerCase();
    const visible = customers.filter(
        (c) =>
            (!groupFilter || c.group_id === Number(groupFilter)) &&
            [c.name_ar, c.name_en, c.passport_number, c.phone].some((v) =>
                (v ?? "").toLowerCase().includes(q),
            ),
    );
    // العمليات تطبق على المحدد الظاهر فقط
    const rows = visible.filter((c) => selected.includes(rowKey(c)));
    const ids = Array.from(new Set(rows.map((c) => c.id)));
    const allSelected = visible.length > 0 && rows.length === visible.length;

    // ملخص الأرصدة (على العملاء الظاهرين بعد البحث والفلترة)
    const summary = visible.reduce(
        (acc, c) => {
            if (Number(c.balance ?? 0) > 0) acc.paid++;
            else acc.unpaid++;
            return acc;
        },
        { paid: 0, unpaid: 0 },
    );

    const toggle = (key: string) =>
        setSelected((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );

    const exportSelected = () => {
        const params = new URLSearchParams();
        ids.forEach((id) => params.append("customer_ids[]", String(id)));
        window.location.href = `${route("customers.export")}?${params}`;
    };

    const downloadFiles = () => {
        if (new Set(rows.map((c) => c.group_id)).size > 1) {
            Swal.fire({
                icon: "warning",
                title: "اختر عملاء من مجموعة واحدة لتنزيل الملفات",
            });
            return;
        }
        const params = new URLSearchParams({
            group_id: String(rows[0].group_id),
        });
        ids.forEach((id) => params.append("customer_ids[]", String(id)));
        window.location.href = `${route("groups.customers.download-data")}?${params}`;
    };

    return (
        <AppLayout>
            <Head title={`عملاء تأشيرة ${visa.name}`} />

            <div
                dir="rtl"
                className="max-w-[1600px] mx-auto p-4 md:p-8 space-y-4 text-zinc-800 dark:text-zinc-200"
            >
                {/* رأس الصفحة */}
                <header className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4">
                        <h1 className="min-w-0 text-xl md:text-2xl font-black break-words">
                            عملاء التأشيرة: {visa.name}
                        </h1>
                        <div className="flex shrink-0 items-center gap-2">
                            <Link
                                href={route("visas.financial_report", visa.id)}
                                className="inline-flex h-9 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700 transition"
                            >
                                <BarChart3 className="w-4 h-4" />
                                التقرير المالي
                            </Link>
                            <button
                                onClick={() => window.history.back()}
                                className={`${btn} h-9`}
                            >
                                رجوع
                            </button>
                        </div>
                    </div>
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-px border-t border-zinc-200 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-800">
                        {[
                            ["الكفيل", sponsor?.name ?? "—"],
                            ["رقم الهوية", sponsor?.id_number ?? "—"],
                            ["رقم الإصدار", visa.issue_number || "—"],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="min-w-0 bg-zinc-50 dark:bg-zinc-900 px-5 py-3"
                            >
                                <dt className="text-xs text-zinc-500">
                                    {label}
                                </dt>
                                <dd className="mt-1 text-sm font-bold break-words">
                                    {value}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </header>

                {/* ملخص الأرصدة */}
                <div className="grid grid-cols-2 gap-3">
                    {[
                        {
                            label: "دفع",
                            value: summary.paid,
                            cls: "text-emerald-600 dark:text-emerald-400",
                        },
                        {
                            label: "لم يدفع",
                            value: summary.unpaid,
                            cls: "text-red-600 dark:text-red-400",
                        },
                    ].map((s) => (
                        <div
                            key={s.label}
                            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-5 py-4"
                        >
                            <p className="text-xs text-zinc-500">{s.label}</p>
                            <p className={`mt-1 text-2xl font-black ${s.cls}`}>
                                {s.value}
                            </p>
                        </div>
                    ))}
                </div>

                {/* البحث والعمليات */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="بحث بالاسم أو الجواز أو الهاتف"
                            className="text-sm rounded-xl border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 w-72 max-w-full focus:border-blue-500 focus:ring-blue-500"
                        />
                        <select
                            value={groupFilter}
                            onChange={(e) => setGroupFilter(e.target.value)}
                            className={`${btn} min-w-40`}
                        >
                            <option value="">كل المجموعات</option>
                            {groups.map(([id, name]) => (
                                <option key={id} value={id}>
                                    {name}
                                </option>
                            ))}
                        </select>
                        <span className="text-xs text-zinc-500 mx-2">
                            {visible.length} عميل، المحدد {rows.length}
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            onClick={exportSelected}
                            disabled={!ids.length}
                            className={btn}
                        >
                            تصدير Excel
                        </button>
                        <button
                            onClick={downloadFiles}
                            disabled={!ids.length}
                            className={btn}
                        >
                            تنزيل الملفات
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <table className="w-full text-right text-sm whitespace-nowrap">
                        <thead className="bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
                            <tr>
                                <th className="px-4 py-3 w-10">
                                    <input
                                        type="checkbox"
                                        className={checkbox}
                                        checked={allSelected}
                                        onChange={() =>
                                            setSelected(
                                                allSelected
                                                    ? []
                                                    : visible.map(rowKey),
                                            )
                                        }
                                    />
                                </th>
                                {[
                                    "الاسم",
                                    "المجموعة",
                                    "الهاتف",
                                    "الجواز",
                                    "الكشف الطبي",
                                    "المعامل",
                                    "إنجاز",
                                    "الملفات",
                                    "الرصيد",
                                    "العمليات",
                                ].map((h) => (
                                    <th key={h} className="px-4 py-3 font-bold">
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                            {visible.map((c) => {
                                const balance = Number(c.balance ?? 0);
                                // تنبيه لو الجواز منتهي أو باقي عليه أقل من سنة
                                const expiring =
                                    !!c.passport_expiry_date &&
                                    new Date(c.passport_expiry_date).getTime() -
                                        Date.now() <
                                        365 * 86400000;
                                const isSelected = selected.includes(rowKey(c));
                                return (
                                    <tr
                                        key={rowKey(c)}
                                        className={`transition-colors ${
                                            expiring
                                                ? "bg-red-100/70 dark:bg-red-900/30"
                                                : isSelected
                                                  ? "bg-blue-50 dark:bg-blue-950/40"
                                                  : "hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                                        }`}
                                    >
                                        <td className="px-4 py-3">
                                            <input
                                                type="checkbox"
                                                className={checkbox}
                                                checked={isSelected}
                                                onChange={() =>
                                                    toggle(rowKey(c))
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={route(
                                                    "customers.show",
                                                    c.id,
                                                )}
                                                className="font-bold hover:text-blue-600"
                                            >
                                                {c.name_ar}
                                            </Link>
                                            <p className="text-[11px] text-zinc-400">
                                                {c.name_en}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            {c.group_name}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span dir="ltr">
                                                {c.phone ?? "—"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-mono">
                                                {c.passport_number ?? "—"}
                                            </p>
                                            <p
                                                className={`text-[11px] ${expiring ? "font-bold text-red-700 dark:text-red-300" : "text-zinc-500"}`}
                                            >
                                                {
                                                    c.passport_expiry_date?.split(
                                                        "T",
                                                    )[0]
                                                }
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                tone={
                                                    medicalTones[
                                                        c.pivot
                                                            ?.medical_status ??
                                                            ""
                                                    ] ?? tones.gray
                                                }
                                                label={
                                                    medicalLabels[
                                                        c.pivot
                                                            ?.medical_status ??
                                                            ""
                                                    ] ?? "غير محدد"
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge
                                                tone={
                                                    labTones[
                                                        c.pivot?.lab_status ??
                                                            ""
                                                    ] ?? tones.gray
                                                }
                                                label={
                                                    labLabels[
                                                        c.pivot?.lab_status ??
                                                            ""
                                                    ] ?? "غير محدد"
                                                }
                                            />
                                        </td>
                                        <td className="px-4 py-3">
                                            {c.pivot?.enet_status ===
                                            "booked" ? (
                                                <Badge
                                                    tone={tones.indigo}
                                                    label="تم الحجز"
                                                />
                                            ) : (
                                                <Badge
                                                    tone={tones.amber}
                                                    label="غير محجوز"
                                                />
                                            )}
                                            <p className="mt-1 text-[11px] font-mono text-zinc-500">
                                                <span dir="ltr">
                                                    {c.pivot?.e_number}
                                                </span>
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-0.5">
                                                {(
                                                    [
                                                        [
                                                            "has_criminal_record",
                                                            "فيش",
                                                        ],
                                                        [
                                                            "has_declaration",
                                                            "إقرار",
                                                        ],
                                                        [
                                                            "has_qualification",
                                                            "مؤهل",
                                                        ],
                                                        ["has_license", "رخصة"],
                                                    ] as const
                                                )
                                                    .filter(
                                                        ([key]) =>
                                                            !!c.pivot?.[key],
                                                    )
                                                    .map(([key, label]) => (
                                                        <span
                                                            key={key}
                                                            className={`rounded-md px-1.5 text-[9px] leading-4 font-bold ring-1 ring-inset ${tones.green}`}
                                                        >
                                                            {label}
                                                        </span>
                                                    ))}
                                                {!c.pivot
                                                    ?.has_criminal_record &&
                                                    !c.pivot?.has_declaration &&
                                                    !c.pivot
                                                        ?.has_qualification &&
                                                    !c.pivot?.has_license && (
                                                        <span className="text-xs text-zinc-400">
                                                            —
                                                        </span>
                                                    )}
                                            </div>
                                        </td>
                                        <td
                                            className={`px-4 py-3 font-mono font-bold ${balance < 0 ? "text-red-600 dark:text-red-400" : balance > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"}`}
                                        >
                                            {Math.abs(balance).toLocaleString(
                                                "en-US",
                                                { minimumFractionDigits: 2 },
                                            )}{" "}
                                            {balance > 0
                                                ? "له"
                                                : balance < 0
                                                  ? "عليه"
                                                  : ""}
                                        </td>
                                        <td className="px-4 py-3">
                                            <button
                                                onClick={() =>
                                                    setStatusModal(c)
                                                }
                                                className="inline-block rounded-lg px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                                            >
                                                عرض الحالة
                                            </button>
                                            <Link
                                                href={route(
                                                    "customers.edit",
                                                    c.id,
                                                )}
                                                className="inline-block rounded-lg px-3 py-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950"
                                            >
                                                تعديل
                                            </Link>
                                        </td>
                                    </tr>
                                );
                            })}
                            {!visible.length && (
                                <tr>
                                    <td
                                        colSpan={11}
                                        className="p-10 text-center text-zinc-400"
                                    >
                                        لا يوجد عملاء
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {statusModal && (
                <CustomerStatusModal
                    key={rowKey(statusModal)}
                    customer={statusModal}
                    groupId={statusModal.group_id}
                    onClose={() => setStatusModal(null)}
                />
            )}
        </AppLayout>
    );
}
