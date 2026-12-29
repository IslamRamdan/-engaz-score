import { useState } from "react";
import AppLayout from "@/Layouts/AppLayout";
import { Head, Link, useForm } from "@inertiajs/react";
import * as XLSX from "xlsx";
import {
    BarChart3,
    BookUser,
    Car,
    Check,
    FileBadge,
    Fingerprint,
    FlaskConical,
    GraduationCap,
    HeartPulse,
    MonitorCheck,
    PlaneTakeoff,
    User,
    X,
} from "lucide-react";

type StatusPivot = {
    id: number;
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
    has_personal_photo?: boolean | number;
    has_passport?: boolean | number;
    has_travel_cancellation?: boolean | number;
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

function Badge({
    tone,
    label,
    done,
}: {
    tone: string;
    label: string;
    done?: boolean; // لو متبعت: ✓ أو ✗ بدل النقطة
}) {
    return (
        <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${tone}`}
        >
            {done === undefined ? (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
            ) : done ? (
                <Check
                    className="h-3.5 w-3.5 text-emerald-600"
                    strokeWidth={3}
                />
            ) : (
                <X className="h-3.5 w-3.5 text-rose-600" strokeWidth={3} />
            )}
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
    customer: { id: number; name_ar: string; pivot?: StatusPivot };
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
        has_personal_photo: boolean;
        has_passport: boolean;
        has_travel_cancellation: boolean;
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
        has_personal_photo: Boolean(pivot?.has_personal_photo),
        has_passport: Boolean(pivot?.has_passport),
        has_travel_cancellation: Boolean(pivot?.has_travel_cancellation),
    });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 backdrop-blur-sm transition-opacity">
            <div
                dir="rtl"
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl p-5 w-full max-w-6xl mx-4 max-h-[95vh] overflow-y-auto"
            >
                {/* الهيدر */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                            الاوراق والحجوزات الخاصة بالعميل
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            <h2 className="break-words text-xl font-black text-zinc-900 dark:text-zinc-50">
                                {customer.name_ar}
                            </h2>
                            <span className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 font-mono text-xs text-zinc-500">
                                #{customer.pivot?.id}
                            </span>
                        </div>
                    </div>

                    <div className="ms-auto flex shrink-0 items-center gap-2">
                        <label
                            className={`flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-bold transition ${
                                data.has_travel_cancellation
                                    ? "border-red-600 bg-red-600 text-white"
                                    : "border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={data.has_travel_cancellation}
                                onChange={(e) =>
                                    setData(
                                        "has_travel_cancellation",
                                        e.target.checked,
                                    )
                                }
                                className="sr-only peer"
                            />
                            <PlaneTakeoff className="h-4 w-4 peer-focus-visible:animate-pulse" />
                            {data.has_travel_cancellation
                                ? "تم إلغاء السفر"
                                : "إلغاء السفر"}
                        </label>
                        <button
                            type="button"
                            onClick={() => onClose()}
                            aria-label="إغلاق"
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
                        >
                            ✕
                        </button>
                    </div>
                </div>

                {/* كل البيانات تتقفل لو السفر اتلغى */}
                <fieldset
                    disabled={data.has_travel_cancellation}
                    className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-2 disabled:opacity-50 disabled:[&_*]:cursor-not-allowed"
                >
                    <div className="min-w-0">
                        {/* المستندات المستلمة */}
                        <p className="mb-3 text-base font-bold text-zinc-900 dark:text-zinc-100">
                            المستندات المستلمة
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {(
                                [
                                    [
                                        "has_criminal_record",
                                        "فيش جنائي",
                                        Fingerprint,
                                    ],
                                    [
                                        "has_declaration",
                                        "إقرار الشهر العقاري",
                                        FileBadge,
                                    ],
                                    [
                                        "has_qualification",
                                        "المؤهل الدراسي",
                                        GraduationCap,
                                    ],
                                    ["has_license", "رخصة القيادة", Car],
                                    ["has_personal_photo", "صورة شخصية", User],
                                    ["has_passport", "جواز السفر", BookUser],
                                ] as const
                            ).map(([key, label, Icon]) => (
                                <label
                                    key={key}
                                    className={`relative flex items-center gap-3 rounded-xl border px-3 py-3 cursor-pointer transition ${
                                        data[key]
                                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                                            : "border-zinc-200 dark:border-zinc-700 hover:border-emerald-300 dark:hover:border-emerald-700"
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={!!data[key]}
                                        onChange={(e) =>
                                            setData(key, e.target.checked)
                                        }
                                        className="w-6 h-6 shrink-0 rounded-md border-zinc-200 dark:border-zinc-600 dark:bg-zinc-800 text-emerald-600 accent-emerald-600 focus:ring-emerald-500/30"
                                    />
                                    <span className="flex-1">
                                        <span className="block text-base font-bold text-zinc-900 dark:text-zinc-100">
                                            {label}
                                        </span>
                                        <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                                            {data[key] ? "مستلم" : "لسه ناقص"}
                                        </span>
                                    </span>
                                    <Icon
                                        className="w-10 h-10 shrink-0 text-zinc-400"
                                        strokeWidth={1.5}
                                    />
                                    {/* الطرف المطوي */}
                                    <span className="absolute bottom-0 left-0 w-3.5 h-3.5 rounded-bl-xl rounded-tr-md bg-zinc-100 dark:bg-zinc-800 border-t border-r border-zinc-200 dark:border-zinc-700"></span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="min-w-0">
                        {/* الكشف والتحاليل والحجز */}
                        <p className="mb-3 text-base font-bold text-zinc-900 dark:text-zinc-100">
                            الكشف والتحاليل والحجز
                        </p>
                        <div className="space-y-2.5">
                            {[
                                {
                                    key: "medical",
                                    title: "الكشف الطبي",
                                    hint: "الورقة بتتستلم لما النتيجة تبقى لائق طبياً",
                                    Icon: HeartPulse,
                                    showBox: true,
                                    done: data.medical_status === "fit",
                                    value: data.medical_status ?? "",
                                    options: [
                                        ["", "في انتظار الحجز"],
                                        ["booked", "تم الحجز"],
                                        ["fit", "لائق طبياً"],
                                        ["unfit", "غير لائق"],
                                    ],
                                    onSelect: (value: string) =>
                                        setData(
                                            "medical_status",
                                            value === ""
                                                ? null
                                                : (value as
                                                      | "booked"
                                                      | "fit"
                                                      | "unfit"),
                                        ),
                                },
                                {
                                    key: "lab",
                                    title: "تحليل المعامل",
                                    hint: "الورقة بتتستلم لما النتيجة تبقى سلبي",
                                    Icon: FlaskConical,
                                    showBox: true,
                                    done: data.lab_status === "negative",
                                    value: data.lab_status ?? "",
                                    options: [
                                        ["", "غير محدد"],
                                        ["booked", "في انتظار النتيجة"],
                                        ["negative", "سلبي"],
                                        ["positive", "إيجابي"],
                                    ],
                                    onSelect: (value: string) =>
                                        setData("lab_status", value),
                                },
                                {
                                    key: "enet",
                                    title: "إنجاز (النت)",
                                    hint: "حجز بس، من غير ورق ولا ملصق",
                                    Icon: MonitorCheck,
                                    showBox: false,
                                    done: false,
                                    value: data.enet_status || "not_booked",
                                    options: [
                                        ["not_booked", "غير محجوز"],
                                        ["booked", "تم الحجز"],
                                    ],
                                    onSelect: (value: string) =>
                                        setData("enet_status", value),
                                },
                            ].map(
                                ({
                                    key,
                                    title,
                                    hint,
                                    Icon,
                                    showBox,
                                    done,
                                    value,
                                    options,
                                    onSelect,
                                }) => (
                                    <div
                                        key={key}
                                        className="relative rounded-xl border border-zinc-200 dark:border-zinc-700 px-3 py-3"
                                    >
                                        <div className="flex flex-wrap items-center gap-3">
                                            {showBox && (
                                                <span
                                                    className={`flex items-center justify-center w-6 h-6 shrink-0 rounded-md border border-dashed ${
                                                        done
                                                            ? "border-emerald-500 bg-emerald-500 text-white"
                                                            : "border-zinc-200 dark:border-zinc-600"
                                                    }`}
                                                >
                                                    {done && (
                                                        <Check className="w-4 h-4" />
                                                    )}
                                                </span>
                                            )}
                                            <div className="flex-1 min-w-[10rem]">
                                                <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                                                    {title}
                                                </p>
                                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                    {hint}
                                                </p>
                                            </div>
                                            <Icon
                                                className="w-10 h-10 shrink-0 text-zinc-400"
                                                strokeWidth={1.5}
                                            />
                                            <div className="flex w-full overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700 divide-x divide-x-reverse divide-zinc-200 dark:divide-zinc-700">
                                                {options.map(
                                                    ([optionValue, label]) => (
                                                        <button
                                                            key={optionValue}
                                                            type="button"
                                                            aria-pressed={
                                                                value ===
                                                                optionValue
                                                            }
                                                            onClick={() =>
                                                                onSelect(
                                                                    optionValue,
                                                                )
                                                            }
                                                            className={`flex-1 px-2 py-1.5 text-xs sm:text-sm font-semibold transition ${
                                                                value ===
                                                                optionValue
                                                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                                                                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800"
                                                            }`}
                                                        >
                                                            {label}
                                                        </button>
                                                    ),
                                                )}
                                            </div>
                                        </div>

                                        {/* رقم التوكن وعنوان المستشفى */}
                                        {key === "medical" &&
                                            data.medical_status ===
                                                "booked" && (
                                                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <label className="flex flex-col gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                                        رقم التوكن
                                                        <input
                                                            type="text"
                                                            placeholder="أدخل رقم التوكن"
                                                            value={
                                                                data.medical_token ||
                                                                ""
                                                            }
                                                            onChange={(e) =>
                                                                setData(
                                                                    "medical_token",
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full text-sm font-normal border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                                                        />
                                                    </label>
                                                    <label className="flex flex-col gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                                        عنوان المستشفى
                                                        <textarea
                                                            placeholder="أدخل عنوان المستشفى"
                                                            rows={1}
                                                            value={
                                                                data.hospital_address ||
                                                                ""
                                                            }
                                                            onChange={(e) =>
                                                                setData(
                                                                    "hospital_address",
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            className="w-full text-sm font-normal resize-none border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                                                        />
                                                    </label>
                                                </div>
                                            )}

                                        {/* E Number */}
                                        {key === "enet" &&
                                            data.enet_status === "booked" && (
                                                <label className="mt-3 flex flex-col gap-1.5 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                                                    E Number
                                                    <input
                                                        type="text"
                                                        placeholder="E-00000000"
                                                        dir="ltr"
                                                        value={
                                                            data.e_number || ""
                                                        }
                                                        onChange={(e) =>
                                                            setData(
                                                                "e_number",
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="w-full text-sm font-mono font-normal text-left border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                                                    />
                                                </label>
                                            )}

                                        <span className="absolute bottom-0 left-0 w-3.5 h-3.5 rounded-bl-xl rounded-tr-md bg-zinc-100 dark:bg-zinc-800 border-t border-r border-zinc-200 dark:border-zinc-700"></span>
                                    </div>
                                ),
                            )}
                        </div>
                    </div>
                </fieldset>

                {/* أزرار التحكم */}
                <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                    <button
                        type="button"
                        onClick={() => onClose()}
                        className="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl transition-all"
                    >
                        إلغاء
                    </button>
                    <button
                        type="button"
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
                        className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all flex items-center gap-1.5"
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

// أوراق عمود الملفات: الاسم + شرط استلام الورقة
const documents: [string, (p?: StatusPivot) => boolean][] = [
    ["فيش", (p) => !!p?.has_criminal_record],
    ["إقرار", (p) => !!p?.has_declaration],
    ["مؤهل", (p) => !!p?.has_qualification],
    ["رخصة", (p) => !!p?.has_license],
    ["صورة", (p) => !!p?.has_personal_photo],
    ["جواز", (p) => !!p?.has_passport],
];

// الجواز منتهي أو باقي عليه أقل من سنة
const isExpiring = (c: Customer) =>
    !!c.passport_expiry_date &&
    new Date(c.passport_expiry_date).getTime() - Date.now() < 365 * 86400000;

// علامة استلام الورقة
function Mark({ received }: { received: boolean }) {
    const Icon = received ? Check : X;
    return (
        <span
            title={received ? "مستلم" : "ناقص"}
            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ${received ? tones.green : tones.red}`}
        >
            <Icon className="h-3.5 w-3.5" strokeWidth={3} />
            <span className="sr-only">{received ? "مستلم" : "ناقص"}</span>
        </span>
    );
}

// الجواز ليه عمود أصلاً، فعلامته بتتحط فيه
const docColumns = documents.filter(([label]) => label !== "جواز");

// توحيد النص عشان البحث ما يفرقش بين أشكال الحروف
const normalize = (text: string) =>
    text
        .toLowerCase()
        .normalize("NFKD") // بيفصل الهمزة والمدة عن الحرف
        .replace(/[\p{M}ـ]/gu, "") // التشكيل والهمزات والتطويل
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
        .replace(/\s+/g, " ")
        .trim();

export default function Customers({ visa, sponsor, customers }: Props) {
    const [selected, setSelected] = useState<string[]>([]);
    const [groupFilter, setGroupFilter] = useState("");
    const [search, setSearch] = useState("");
    const [statusModal, setStatusModal] = useState<Customer | null>(null);

    const groups = Array.from(
        new Map(customers.map((c) => [c.group_id, c.group_name])),
    );
    const q = normalize(search);
    const visible = customers.filter(
        (c) =>
            (!groupFilter || c.group_id === Number(groupFilter)) &&
            [c.name_ar, c.name_en, c.passport_number, c.phone].some((v) =>
                normalize(v ?? "").includes(q),
            ),
    );
    // العمليات تطبق على المحدد الظاهر فقط
    const rows = visible.filter((c) => selected.includes(rowKey(c)));
    const ids = Array.from(new Set(rows.map((c) => c.id)));
    const allSelected = visible.length > 0 && rows.length === visible.length;

    // تقارير الصفحة (على العملاء الظاهرين بعد البحث والفلترة)
    const count = (test: (c: Customer) => boolean) =>
        visible.filter(test).length;
    const paid = count((c) => Number(c.balance ?? 0) > 0);
    const complete = count((c) => documents.every(([, has]) => has(c.pivot)));
    const good = "text-emerald-600 dark:text-emerald-400";
    const bad = "text-red-600 dark:text-red-400";
    const wait = "text-amber-600 dark:text-amber-400";

    const reports: [string, [string, number, string][]][] = [
        [
            "الأرصدة",
            [
                ["دفع", paid, good],
                ["لم يدفع", visible.length - paid, bad],
            ],
        ],
        [
            "الكشف الطبي",
            [
                ["لائق", count((c) => c.pivot?.medical_status === "fit"), good],
                [
                    "تم الحجز",
                    count((c) => c.pivot?.medical_status === "booked"),
                    wait,
                ],
                [
                    "غير لائق",
                    count((c) => c.pivot?.medical_status === "unfit"),
                    bad,
                ],
                ["غير محدد", count((c) => !c.pivot?.medical_status), ""],
            ],
        ],
        [
            "المعامل",
            [
                [
                    "سلبي",
                    count((c) => c.pivot?.lab_status === "negative"),
                    good,
                ],
                [
                    "تم الحجز",
                    count((c) => c.pivot?.lab_status === "booked"),
                    wait,
                ],
                [
                    "إيجابي",
                    count((c) => c.pivot?.lab_status === "positive"),
                    bad,
                ],
                ["غير محدد", count((c) => !c.pivot?.lab_status), ""],
            ],
        ],
        [
            "إنجاز",
            [
                [
                    "تم الحجز",
                    count((c) => c.pivot?.enet_status === "booked"),
                    good,
                ],
                [
                    "غير محجوز",
                    count((c) => c.pivot?.enet_status !== "booked"),
                    wait,
                ],
            ],
        ],
        [
            "الملفات",
            [
                ["مكتملة", complete, good],
                ["ناقصة", visible.length - complete, bad],
            ],
        ],
        [
            "الأوراق الناقصة",
            documents.map(([label, has]) => [
                label,
                count((c) => !has(c.pivot)),
                bad,
            ]),
        ],
        [
            "تنبيهات",
            [
                ["جواز قرب ينتهي", count(isExpiring), bad],
                [
                    "إلغاء سفر",
                    count((c) => !!c.pivot?.has_travel_cancellation),
                    bad,
                ],
            ],
        ],
    ];

    const toggle = (key: string) =>
        setSelected((prev) =>
            prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
        );

    const exportSelected = () => {
        const data = rows.map((c) => ({
            "اسم العميل": c.name_ar,
            "رقم الهاتف": c.phone ?? "",
            ...Object.fromEntries(
                documents.map(([label, has]) => [
                    label,
                    has(c.pivot) ? "✓" : "✗",
                ]),
            ),
            "الكشف الطبي": `${c.pivot?.medical_status === "fit" ? "✓" : "✗"} ${medicalLabels[c.pivot?.medical_status ?? ""] ?? "غير محدد"}`,
            المعامل: `${c.pivot?.lab_status === "negative" ? "✓" : "✗"} ${labLabels[c.pivot?.lab_status ?? ""] ?? "غير محدد"}`,
        }));

        const sheet = XLSX.utils.json_to_sheet(data);
        sheet["!cols"] = [
            { wch: 30 },
            { wch: 18 },
            ...documents.map(() => ({ wch: 10 })),
            { wch: 18 },
            { wch: 18 },
        ];
        const book = XLSX.utils.book_new();
        book.Workbook = { Views: [{ RTL: true }] };
        XLSX.utils.book_append_sheet(book, sheet, "العملاء");
        XLSX.writeFile(book, `customers-visa-${visa.id}.xlsx`);
    };

    return (
        <AppLayout>
            <Head title={`عملاء تأشيرة ${visa.name}`} />

            <div
                dir="rtl"
                className="w-full p-3 md:p-4 space-y-4 text-zinc-800 dark:text-zinc-200"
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

                {/* تقارير الصفحة */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {reports.map(([title, items]) => (
                        <section
                            key={title}
                            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-5 py-4"
                        >
                            <h2 className="text-sm font-bold">{title}</h2>
                            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
                                {items.map(([label, value, cls]) => (
                                    <div key={label}>
                                        <dt className="text-xs text-zinc-500">
                                            {label}
                                        </dt>
                                        <dd
                                            className={`mt-1 text-2xl font-black ${value ? cls : "text-zinc-400"}`}
                                        >
                                            {value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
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
                    </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                    <table className="w-full text-right text-xs">
                        <thead className="bg-zinc-50 dark:bg-zinc-900 text-xs text-zinc-500 border-b border-zinc-200 dark:border-zinc-800">
                            <tr>
                                <th className="px-1.5 py-2 w-8">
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
                                    ...docColumns.map(([label]) => label),
                                    "الرصيد",
                                    "العمليات",
                                ].map((h) => (
                                    <th
                                        key={h}
                                        className="px-1.5 py-2 font-bold"
                                    >
                                        {h}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                            {visible.map((c) => {
                                const balance = Number(c.balance ?? 0);
                                const expiring = isExpiring(c);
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
                                        <td className="px-1.5 py-2">
                                            <input
                                                type="checkbox"
                                                className={checkbox}
                                                checked={isSelected}
                                                onChange={() =>
                                                    toggle(rowKey(c))
                                                }
                                            />
                                        </td>
                                        <td className="px-1.5 py-2">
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
                                            <span className="inline-block text-[10px] px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 rounded font-mono">
                                                #{c.pivot?.id}
                                            </span>
                                            {!!c.pivot
                                                ?.has_travel_cancellation && (
                                                <p className="text-[11px] font-bold text-red-600 dark:text-red-400">
                                                    تم إلغاء السفر
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-1.5 py-2">
                                            {c.group_name}
                                        </td>
                                        <td className="px-1.5 py-2">
                                            <span
                                                dir="ltr"
                                                className="whitespace-nowrap"
                                            >
                                                {c.phone ?? "—"}
                                            </span>
                                        </td>
                                        <td className="px-1.5 py-2">
                                            <div className="flex items-center gap-2">
                                                <Mark
                                                    received={
                                                        !!c.pivot?.has_passport
                                                    }
                                                />
                                            </div>
                                            <p
                                                className={`whitespace-nowrap text-[11px] ${expiring ? "font-bold text-red-700 dark:text-red-300" : "text-zinc-500"}`}
                                            >
                                                {
                                                    c.passport_expiry_date?.split(
                                                        "T",
                                                    )[0]
                                                }
                                            </p>
                                        </td>
                                        <td className="px-1.5 py-2">
                                            <Badge
                                                done={
                                                    c.pivot?.medical_status ===
                                                    "fit"
                                                }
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
                                        <td className="px-1.5 py-2">
                                            <Badge
                                                done={
                                                    c.pivot?.lab_status ===
                                                    "negative"
                                                }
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
                                        <td className="px-1.5 py-2">
                                            {c.pivot?.enet_status ===
                                            "booked" ? (
                                                <Badge
                                                    tone={tones.green}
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
                                        {docColumns.map(([label, has]) => (
                                            <td
                                                key={label}
                                                className="px-1.5 py-2 text-center"
                                            >
                                                <Mark received={has(c.pivot)} />
                                            </td>
                                        ))}
                                        <td
                                            className={`whitespace-nowrap px-1.5 py-2 font-mono font-bold ${balance < 0 ? "text-red-600 dark:text-red-400" : balance > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-zinc-400"}`}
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
                                        <td className="px-1.5 py-2">
                                            <button
                                                onClick={() =>
                                                    setStatusModal(c)
                                                }
                                                className="block whitespace-nowrap rounded-lg px-1.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                                            >
                                                عرض الحالة
                                            </button>
                                            <Link
                                                href={route(
                                                    "customers.edit",
                                                    c.id,
                                                )}
                                                className="block whitespace-nowrap rounded-lg px-1.5 py-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950"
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
                                        colSpan={15}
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
