import { useState } from "react";
import { usePage, Link } from "@inertiajs/react";
import AppLayout from "@/Layouts/AppLayout";

type Customer = {
    id: number;
    name_ar?: string;
    name_en?: string;
    total_dues?: number | string;
    total_debit?: number | string;
    total_credit?: number | string;
};
type Option = { id: number; name: string };
type Props = {
    visa: Option;
    customers: Customer[];
};

const card =
    "rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950";
const field =
    "w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:ring-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white";

const STATUS = {
    unpaid: {
        label: "لم يسدد",
        tone: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:ring-rose-800",
        bar: "bg-rose-500",
    },
    partial: {
        label: "مدفوع جزئي",
        tone: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-800",
        bar: "bg-amber-500",
    },
    paid: {
        label: "خالص",
        tone: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-800",
        bar: "bg-emerald-500",
    },
    over: {
        label: "زيادة دفع",
        tone: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:ring-blue-800",
        bar: "bg-blue-500",
    },
    none: {
        label: "لا استحقاقات",
        tone: "bg-zinc-100 text-zinc-600 ring-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
        bar: "bg-zinc-400",
    },
};
type Status = keyof typeof STATUS;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const fmt = (n: number) =>
    n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
const nameOf = (c: Customer) => c.name_ar || c.name_en || "عميل بدون اسم";

// أمبول نسبة السداد
function Ampoule({ percent, color }: { percent: number; color: string }) {
    return (
        <div className="flex items-center gap-2">
            <div className="flex items-center">
                <div className="relative h-5 w-28 overflow-hidden rounded-full border-2 border-zinc-300 bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-900">
                    <div
                        className={`absolute inset-y-0 right-0 transition-all duration-500 ${color}`}
                        style={{ width: `${percent}%` }}
                    />
                    <div className="absolute inset-x-2 top-0.5 h-1 rounded-full bg-white/50" />
                </div>
                <div className="h-2 w-1.5 bg-zinc-300 dark:bg-zinc-600" />
                <div className="h-3 w-1.5 rounded-l-full bg-zinc-300 dark:bg-zinc-600" />
            </div>
            <span className="w-10 text-xs font-bold tabular-nums">
                {percent.toFixed(0)}%
            </span>
        </div>
    );
}

export default function FinancialReport({ visa, customers = [] }: Props) {
    const { flash } = usePage<any>().props;
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<"all" | Status>("all");

    const rows = customers
        .map((c) => {
            const dues = round2(Number(c.total_dues || 0));
            const paid = round2(
                Number(c.total_debit || 0) - Number(c.total_credit || 0),
            );
            const remaining = round2(dues - paid);
            const status: Status =
                dues === 0 && paid === 0
                    ? "none"
                    : remaining < 0
                      ? "over"
                      : remaining === 0 && dues > 0
                        ? "paid"
                        : paid > 0
                          ? "partial"
                          : "unpaid";
            const percent =
                dues > 0 ? Math.max(0, Math.min(100, (paid / dues) * 100)) : 0;
            return { c, dues, paid, remaining, status, percent };
        })
        .sort((a, b) => b.remaining - a.remaining);

    const sum = (values: number[]) => round2(values.reduce((a, b) => a + b, 0));
    const totalDues = sum(rows.map((r) => r.dues));
    const totalPaid = sum(rows.map((r) => r.paid));
    const totalRemaining = sum(rows.map((r) => Math.max(r.remaining, 0)));
    const paidCount = rows.filter((r) => r.status === "paid").length;
    const countOf = (key: "all" | Status) =>
        key === "all"
            ? rows.length
            : rows.filter((r) => r.status === key).length;
    const visible = rows.filter(
        (r) =>
            (filter === "all" || r.status === filter) &&
            `${r.c.name_ar ?? ""} ${r.c.name_en ?? ""}`
                .toLowerCase()
                .includes(search.trim().toLowerCase()),
    );

    return (
        <AppLayout title={`التقرير المالي للتأشيرة: ${visa.name}`}>
            <div
                dir="rtl"
                className="mx-auto max-w-7xl space-y-4 p-4 text-zinc-800 dark:text-zinc-200 md:p-8"
            >
                <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h1 className="min-w-0 break-words text-xl font-black md:text-2xl">
                        التقرير المالي للتأشيرة:{" "}
                        <span className="text-emerald-600">{visa.name}</span>
                    </h1>
                    <Link
                        href={route("visas.index")}
                        className="shrink-0 self-start rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-bold transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
                    >
                        الرجوع للتأشيرات
                    </Link>
                </header>

                {flash?.success && (
                    <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {flash.success}
                    </p>
                )}

                <dl
                    className={`${card} grid grid-cols-1 gap-px overflow-hidden !bg-zinc-200 dark:!bg-zinc-800 sm:grid-cols-2 lg:grid-cols-4`}
                >
                    {[
                        {
                            title: "إجمالي الاستحقاقات",
                            value: fmt(totalDues),
                            count: rows.filter((r) => r.dues > 0).length,
                            color: "",
                        },
                        {
                            title: "صافي المدفوع",
                            value: fmt(totalPaid),
                            count: rows.filter((r) => r.paid > 0).length,
                            color: "text-emerald-600 dark:text-emerald-400",
                        },
                        {
                            title: "إجمالي المتبقي",
                            value: fmt(totalRemaining),
                            count: rows.filter((r) => r.remaining > 0).length,
                            color: "text-rose-600 dark:text-rose-400",
                        },
                        {
                            title: "عملاء خالصين",
                            value: `${paidCount} / ${rows.length}`,
                            count: paidCount,
                            color: "text-blue-600 dark:text-blue-400",
                        },
                    ].map(({ title, value, count, color }) => (
                        <div
                            key={title}
                            className="bg-white px-5 py-4 dark:bg-zinc-950"
                        >
                            <dt className="text-xs text-zinc-500">{title}</dt>
                            <dd
                                className={`mt-1 text-2xl font-black tabular-nums ${color}`}
                            >
                                {value}
                            </dd>
                            <dd className="mt-1 text-xs font-bold text-zinc-500">
                                عدد العملاء: {count}
                            </dd>
                        </div>
                    ))}
                </dl>

                <div className={`${card} overflow-hidden`}>
                    <div className="flex flex-wrap gap-2 border-b border-zinc-200 p-4 dark:border-zinc-800">
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="بحث بالاسم..."
                            className={`${field} sm:!w-72`}
                        />
                        <div className="flex flex-wrap gap-2">
                            {(
                                ["all", ...Object.keys(STATUS)] as (
                                    | "all"
                                    | Status
                                )[]
                            ).map((key) => (
                                <button
                                    key={key}
                                    type="button"
                                    aria-pressed={filter === key}
                                    onClick={() => setFilter(key)}
                                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset transition ${
                                        key === "all"
                                            ? "bg-zinc-900 text-white ring-zinc-900 dark:bg-zinc-100 dark:text-zinc-900"
                                            : STATUS[key].tone
                                    } ${filter === key ? "" : "opacity-60 hover:opacity-100"}`}
                                >
                                    {key === "all"
                                        ? "كل الحالات"
                                        : STATUS[key].label}
                                    <span className="rounded-full bg-white/70 px-2 tabular-nums text-zinc-900">
                                        {countOf(key)}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full whitespace-nowrap text-right text-sm">
                            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
                                <tr>
                                    {[
                                        "اسم العميل",
                                        "الاستحقاق",
                                        "صافي المدفوع",
                                        "المتبقي",
                                        "نسبة السداد",
                                        "الحالة",
                                    ].map((h) => (
                                        <th
                                            key={h}
                                            className="px-4 py-3 text-right font-bold"
                                        >
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {visible.map((r) => (
                                    <tr
                                        key={r.c.id}
                                        className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                                    >
                                        <td className="px-4 py-3 font-bold">
                                            <Link
                                                href={route(
                                                    "customers.statement",
                                                    r.c.id,
                                                )}
                                                className="hover:text-blue-600"
                                            >
                                                {nameOf(r.c)}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {fmt(r.dues)}
                                        </td>
                                        <td className="px-4 py-3 tabular-nums text-emerald-600 dark:text-emerald-400">
                                            {fmt(r.paid)}
                                        </td>
                                        <td
                                            className={`px-4 py-3 font-bold tabular-nums ${r.remaining > 0 ? "text-rose-600 dark:text-rose-400" : r.remaining < 0 ? "text-blue-600 dark:text-blue-400" : "text-zinc-400"}`}
                                        >
                                            {fmt(Math.abs(r.remaining))}{" "}
                                            {r.status === "over" && "(للعميل)"}
                                        </td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {r.dues > 0 ? (
                                                <Ampoule
                                                    percent={r.percent}
                                                    color={STATUS[r.status].bar}
                                                />
                                            ) : (
                                                "—"
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ring-inset ${STATUS[r.status].tone}`}
                                            >
                                                {STATUS[r.status].label}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {!visible.length && (
                                    <tr>
                                        <td
                                            colSpan={6}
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
            </div>
        </AppLayout>
    );
}
