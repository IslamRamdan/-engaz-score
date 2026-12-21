import AppLayout from "@/Layouts/AppLayout";
import { Link } from "@inertiajs/react";
import { ReactNode } from "react";
import { Users, FileCheck, Briefcase } from "lucide-react";

type Group = {
    id: number;
    name: string;
    visa?: { id: number; name: string } | null;
    customers_count?: number;
    paid_customers_count?: number;
    unpaid_customers_count?: number;
};
type Sponsor = {
    id: number;
    name: string;
    address?: string | null;
    id_number?: string | null;
    country?: string | null;
};
type Visa = {
    id: number;
    name: string;
    type?: string | null;
    issue_number?: string | null;
    consulate?: string | null;
    issue_date_hijri?: string | null;
    created_at: string;
    sponsor?: Sponsor | null;
    customers_count?: number;
    paid_customers_count?: number;
    unpaid_customers_count?: number;
};
type Bag = { id: number; name: string; customers_count?: number };

type Row = { label: string | null; total: number | string };

type Stats = {
    customers: number;
    newThisMonth: number;
    expired: number;
    expiring: number;
    monthly: Row[];
    passports: {
        id: number;
        name: string;
        image: string | null;
        date: string;
        days: number;
    }[];
    oldest: {
        id: number;
        name: string;
        image: string | null;
        age: number;
        birth_date: string;
    }[];
    gender: Row[];
    status: Row[];
    marital: Row[];
    nationality: Row[];
    governorate: Row[];
    delegates: Row[];
};

const box =
    "bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5";
const num = (n: number | string) => Number(n).toLocaleString("ar-EG");

function Bars({ title, rows }: { title: string; rows: Row[] }) {
    const max = Math.max(1, ...rows.map((r) => Math.abs(Number(r.total))));

    return (
        <div className={box}>
            <h3 className="font-black mb-4">{title}</h3>
            {rows.length === 0 && (
                <p className="text-sm text-zinc-400">لا توجد بيانات بعد</p>
            )}
            <ul className="space-y-3">
                {rows.map((r, i) => (
                    <li key={i}>
                        <div className="flex justify-between gap-3 text-sm mb-1">
                            <span className="truncate">
                                {r.label || "غير محدد"}
                            </span>
                            <b>{num(r.total)}</b>
                        </div>
                        <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
                            <div
                                className={`h-2 rounded-full bg-emerald-500`}
                                style={{
                                    width: `${(Math.abs(Number(r.total)) / max) * 100}%`,
                                }}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
}

const visaTypes: Record<string, string> = {
    work_temp_hajj_umrah: "تأشيرة العمل المؤقت للحج والعمرة",
    work: "تأشيرة عمل",
    temporary_work: "تأشيرة عمل مؤقت",
};

const colors = [
    "#10b981",
    "#3b82f6",
    "#f59e0b",
    "#8b5cf6",
    "#ef4444",
    "#71717a",
];

const arabic: Record<string, string> = {
    male: "ذكر",
    female: "أنثى",
    single: "أعزب",
    married: "متزوج",
    divorced: "مطلق",
    widowed: "أرمل",
    test: "قادم من الاختبارات",
};

function Donut({
    title,
    rows,
    empty = "غير محدد",
}: {
    title: string;
    rows: Row[];
    empty?: string;
}) {
    const total = rows.reduce((sum, r) => sum + Number(r.total), 0);
    let end = 0;
    const slices = rows.map((r, i) => {
        const start = end;
        end += (Number(r.total) / (total || 1)) * 100;
        return `${colors[i % colors.length]} ${start}% ${end}%`;
    });

    return (
        <div className={box}>
            <h3 className="font-black mb-4">{title}</h3>
            {total === 0 ? (
                <p className="text-sm text-zinc-400">لا توجد بيانات بعد</p>
            ) : (
                <div className="flex items-center gap-5">
                    <div
                        className="w-32 h-32 shrink-0 rounded-full grid place-items-center"
                        style={{
                            background: `conic-gradient(${slices.join(",")})`,
                        }}
                    >
                        <div className="w-20 h-20 rounded-full bg-white dark:bg-zinc-950 grid place-items-center font-black">
                            {num(total)}
                        </div>
                    </div>
                    <ul className="text-sm space-y-1 min-w-0">
                        {rows.map((r, i) => (
                            <li key={i} className="flex items-center gap-2">
                                <span
                                    className="w-3 h-3 rounded-sm shrink-0"
                                    style={{
                                        background: colors[i % colors.length],
                                    }}
                                />
                                <span className="truncate">
                                    {r.label
                                        ? (arabic[r.label.toLowerCase()] ??
                                          r.label)
                                        : empty}
                                </span>
                                <b>{num(r.total)}</b>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function Columns({ title, rows }: { title: string; rows: Row[] }) {
    const max = Math.max(1, ...rows.map((r) => Number(r.total)));

    return (
        <div className={box}>
            <h3 className="font-black mb-4">{title}</h3>
            <div className="h-56 flex gap-3">
                {rows.map((r, i) => (
                    <div
                        key={i}
                        className="flex-1 flex flex-col items-center gap-2 min-w-0"
                    >
                        <b className="text-sm">{num(r.total)}</b>
                        <div className="flex-1 w-full flex items-end">
                            <div
                                className="w-full bg-emerald-500 rounded-t-lg"
                                style={{
                                    height: `${(Number(r.total) / max) * 100}%`,
                                }}
                            />
                        </div>
                        <span className="text-xs text-zinc-500 truncate max-w-full">
                            {r.label}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

type Person = {
    id: number;
    name: string;
    image: string | null;
    date: string;
    note: string;
};

function People({
    title,
    empty,
    rows,
}: {
    title: string;
    empty: string;
    rows: Person[];
}) {
    return (
        <div className={box}>
            <h3 className="font-black mb-3">{title}</h3>
            {rows.length === 0 && (
                <p className="text-sm text-zinc-400">{empty}</p>
            )}
            <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.map((c, i) => (
                    <li
                        key={c.id}
                        className="flex items-center gap-3 py-3 text-sm"
                    >
                        <b className="text-zinc-400">{num(i + 1)}</b>
                        {c.image ? (
                            <img
                                src={c.image}
                                alt={c.name}
                                className="w-10 h-10 rounded-full object-cover shrink-0"
                            />
                        ) : (
                            <span className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 grid place-items-center shrink-0 font-bold">
                                {c.name?.charAt(0)}
                            </span>
                        )}
                        <Link
                            href={route("customers.edit", c.id)}
                            className="flex-1 min-w-0 font-bold truncate hover:text-emerald-600 hover:underline"
                        >
                            {c.name}
                        </Link>
                        <span
                            dir="ltr"
                            className="text-zinc-500 hidden sm:inline"
                        >
                            {c.date}
                        </span>
                        <b className="whitespace-nowrap">{c.note}</b>
                    </li>
                ))}
            </ol>
        </div>
    );
}

function DashboardStats({ stats }: { stats: Stats }) {
    const cards = [
        ["إجمالي العملاء", stats.customers],
        ["عملاء جدد هذا الشهر", stats.newThisMonth],
        ["جوازات منتهية", stats.expired],
        ["جوازات تنتهي خلال ٦ شهور", stats.expiring],
    ] as const;

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {cards.map(([label, value]) => (
                    <div key={label} className={box}>
                        <p className="text-sm text-zinc-500">{label}</p>
                        <p className="text-2xl font-black mt-2">{num(value)}</p>
                    </div>
                ))}
            </div>
            <Columns title="العملاء الجدد في آخر ٦ شهور" rows={stats.monthly} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <People
                    title="أكبر ٥ عملاء سناً"
                    empty="لا توجد تواريخ ميلاد مسجلة"
                    rows={stats.oldest.map((c) => ({
                        ...c,
                        date: c.birth_date,
                        note: `${num(c.age)} سنة`,
                    }))}
                />
                <People
                    title="أقرب ٥ جوازات للانتهاء"
                    empty="لا توجد جوازات قادمة على الانتهاء"
                    rows={stats.passports.map((c) => ({
                        ...c,
                        note: `متبقي ${num(c.days)} يوم`,
                    }))}
                />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                <Donut title="العملاء حسب النوع" rows={stats.gender} />
                <Donut
                    title="حالة العملاء"
                    rows={stats.status}
                    empty="مسجل مباشر"
                />
                <Donut title="الحالة الاجتماعية" rows={stats.marital} />
                <Bars title="الجنسيات" rows={stats.nationality} />
                <Bars title="المحافظات" rows={stats.governorate} />
                <Bars title="أكثر المناديب عملاءً" rows={stats.delegates} />
            </div>
        </div>
    );
}

type Props = { groups: Group[]; visas: Visa[]; bags: Bag[]; stats: Stats };

const item =
    "block bg-zinc-50 dark:bg-zinc-900/40 border border-zinc-100 dark:border-zinc-800 rounded-xl p-4 hover:shadow-md transition";

function Section({
    title,
    icon,
    count,
    empty,
    children,
}: {
    title: string;
    icon: ReactNode;
    count: number;
    empty: string;
    children: ReactNode;
}) {
    return (
        <div className={box}>
            <div className="flex items-center justify-between mb-5">
                <h3 className="font-black text-lg flex items-center gap-2">
                    {icon}
                    {title}
                </h3>
                <span className="text-sm font-bold text-zinc-500">
                    {num(count)}
                </span>
            </div>
            {count === 0 ? (
                <p className="text-sm text-zinc-400 text-center py-6">
                    {empty}
                </p>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {children}
                </div>
            )}
        </div>
    );
}

function Line({
    label,
    value,
    color = "",
}: {
    label: string;
    value: ReactNode;
    color?: string;
}) {
    return (
        <div className="flex justify-between gap-2 text-xs mt-2">
            <span className="text-zinc-400 shrink-0">{label}</span>
            <b className={`min-w-0 break-words text-left ${color}`}>{value}</b>
        </div>
    );
}

export default function Dashboard({ groups, visas, bags = [], stats }: Props) {
    return (
        <AppLayout>
            <div
                dir="rtl"
                className="space-y-8 p-4 md:p-8 max-w-[1600px] mx-auto text-zinc-800 dark:text-zinc-200"
            >
                <h1 className="text-3xl font-black">لوحة التحكم</h1>

                <DashboardStats stats={stats} />

                <Section
                    title="نظرة عامة على المجموعات"
                    icon={<Users className="w-5 h-5 text-purple-500" />}
                    count={groups.length}
                    empty="لا توجد مجموعات حالية"
                >
                    {groups.map((g) => (
                        <Link
                            key={g.id}
                            href={route("groups.show", g.id)}
                            className={item}
                        >
                            <p className="font-bold truncate">{g.name}</p>
                            <Line
                                label="التأشيرة:"
                                value={g.visa?.name || "غير محددة"}
                            />
                            <Line
                                label="عدد العملاء:"
                                value={g.customers_count ?? 0}
                            />
                            <Line
                                label="دفعوا:"
                                value={g.paid_customers_count ?? 0}
                                color="text-emerald-600"
                            />
                            <Line
                                label="لم يدفعوا:"
                                value={g.unpaid_customers_count ?? 0}
                                color="text-red-600"
                            />
                        </Link>
                    ))}
                </Section>

                <Section
                    title="نظرة عامة على الحقائب"
                    icon={<Briefcase className="w-5 h-5 text-emerald-500" />}
                    count={bags.length}
                    empty="لا توجد حقائب حالية"
                >
                    {bags.map((b) => (
                        <Link
                            key={b.id}
                            href={route("bags.show", b.id)}
                            className={item}
                        >
                            <p className="font-bold truncate">{b.name}</p>
                            <Line
                                label="عدد العملاء:"
                                value={b.customers_count ?? 0}
                            />
                        </Link>
                    ))}
                </Section>

                <Section
                    title="سجل التأشيرات المتاحة"
                    icon={<FileCheck className="w-5 h-5 text-blue-500" />}
                    count={visas.length}
                    empty="لا توجد تأشيرات مسجلة"
                >
                    {visas.map((v) => (
                        <Link
                            key={v.id}
                            href={route("visas.customers", v.id)}
                            className={item}
                        >
                            <p className="font-bold truncate">{v.name}</p>
                            <Line
                                label="النوع:"
                                value={
                                    v.type ? (visaTypes[v.type] ?? v.type) : "—"
                                }
                            />
                            <Line
                                label="رقم الإصدار:"
                                value={v.issue_number || "—"}
                            />
                            <Line
                                label="القنصلية:"
                                value={v.consulate || "—"}
                            />
                            <Line
                                label="تاريخ الإصدار (هجري):"
                                value={v.issue_date_hijri || "—"}
                            />
                            <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                                <Line
                                    label="الكفيل:"
                                    value={v.sponsor?.name || "—"}
                                />
                                <Line
                                    label="رقم هوية الكفيل:"
                                    value={v.sponsor?.id_number || "—"}
                                />
                                <Line
                                    label="عنوان الكفيل:"
                                    value={v.sponsor?.address || "—"}
                                />
                                <Line
                                    label="دولة الكفيل:"
                                    value={v.sponsor?.country || "—"}
                                />
                            </div>
                            <div className="mt-3 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                                <Line
                                    label="عدد العملاء:"
                                    value={v.customers_count ?? 0}
                                />
                                <Line
                                    label="دفعوا:"
                                    value={v.paid_customers_count ?? 0}
                                    color="text-emerald-600"
                                />
                                <Line
                                    label="لم يدفعوا:"
                                    value={v.unpaid_customers_count ?? 0}
                                    color="text-red-600"
                                />
                            </div>
                            <Line
                                label="تاريخ الإضافة:"
                                value={new Date(
                                    v.created_at,
                                ).toLocaleDateString("ar-EG")}
                            />
                        </Link>
                    ))}
                </Section>
            </div>
        </AppLayout>
    );
}
