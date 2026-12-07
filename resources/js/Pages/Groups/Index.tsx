import React, { useState } from "react";
import AppLayout from "@/Layouts/AppLayout";
import { Head, router, Link } from "@inertiajs/react";
import GroupForm from "./Partials/GroupForm";

interface Visa {
    id: number;
    name: string;
}

interface Group {
    id: number;
    name: string;
    visa_id: number;
    notes: string | null;
    archived_at?: string | null;
    visa?: Visa;
    customers_count?: number;
}

export interface Job {
    Value: string | number;
    Text: string;
}

interface Props {
    groups: Group[];
    visas: Visa[];
    jobs: Job[];
}

export default function Index({ groups = [], visas = [], jobs = [] }: Props) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
    const [searchTerm, setSearchTerm] = useState("");

    const filteredGroups = groups.filter(
        (group) =>
            group.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            group.visa?.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    const openCreateModal = () => {
        setSelectedGroup(null);
        setIsModalOpen(true);
    };

    const openEditModal = (group: Group) => {
        setSelectedGroup(group);
        setIsModalOpen(true);
    };

    const archiveGroup = (id: number) => {
        if (confirm("هل أنت متأكد من نقل هذه المجموعة إلى الأرشيف؟")) {
            router.post(route("groups.archiveGroup", id));
        }
    };

    const restoreGroup = (id: number) => {
        if (confirm("هل أنت متأكد من استرجاع هذه المجموعة من الأرشيف؟")) {
            router.post(route("groups.restore", id));
        }
    };

    const deleteGroup = (id: number) => {
        if (
            confirm(
                "هل أنت متأكد من حذف هذه المجموعة؟ سيتم نقلها لسلة المحذوفات ولن يتأثر العملاء.",
            )
        ) {
            router.delete(route("groups.destroy", id));
        }
    };

    return (
        <AppLayout>
            <Head title="إدارة المجموعات" />

            <div className="max-w-7xl mx-auto py-4 px-2 md:py-8" dir="rtl">
                {/* الهيدر العلوي */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                            إدارة المجموعات
                        </h1>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                            إنشاء المجموعات، ربطها بالتأشيرات، ومتابعة كشوفات
                            العملاء الملحقين بها
                        </p>
                    </div>

                    <button
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all shadow-xs hover:shadow-md shadow-emerald-100/50 dark:shadow-none cursor-pointer"
                    >
                        <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M12 4v16m8-8H4"
                            />
                        </svg>
                        إضافة مجموعة جديدة
                    </button>
                </div>

                {/* شريط البحث */}
                <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-xs mb-6">
                    <div className="relative max-w-md">
                        <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-zinc-400">
                            <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                />
                            </svg>
                        </span>
                        <input
                            type="text"
                            placeholder="بحث باسم المجموعة أو نوع التأشيرة المربوطة..."
                            className="w-full pr-10 pl-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-950/50 focus:border-emerald-500 transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                {/* جدول البيانات */}
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-right border-collapse">
                            <thead>
                                <tr className="bg-zinc-50/70 dark:bg-zinc-800/50 border-b border-zinc-100 dark:border-zinc-800">
                                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                        اسم المجموعة
                                    </th>
                                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                        التأشيرة المرتبطة
                                    </th>
                                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider text-center">
                                        عدد العملاء الحاليين
                                    </th>
                                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                                        المهنة
                                    </th>
                                    <th className="px-6 py-4 text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider text-center">
                                        الإجراءات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                {filteredGroups.length > 0 ? (
                                    filteredGroups.map((group) => {
                                        const isArchived = Boolean(
                                            group.archived_at,
                                        );

                                        return (
                                            <tr
                                                key={group.id}
                                                className={
                                                    isArchived
                                                        ? "bg-amber-50/70 hover:bg-amber-100/60 dark:bg-amber-950/20 dark:hover:bg-amber-950/35 transition-colors"
                                                        : "hover:bg-zinc-50/40 dark:hover:bg-zinc-800/40 transition-colors"
                                                }
                                            >
                                                {/* اسم المجموعة */}
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className={
                                                                isArchived
                                                                    ? "w-9 h-9 rounded-full bg-amber-100 border border-amber-200 text-amber-700 dark:bg-amber-900/40 dark:border-amber-800 dark:text-amber-300 flex items-center justify-center font-bold text-sm"
                                                                    : "w-9 h-9 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-400 flex items-center justify-center font-bold text-sm"
                                                            }
                                                        >
                                                            G
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span
                                                                className={
                                                                    isArchived
                                                                        ? "font-bold text-amber-900 dark:text-amber-200 text-sm"
                                                                        : "font-bold text-zinc-800 dark:text-zinc-100 text-sm"
                                                                }
                                                            >
                                                                {group.name}
                                                            </span>
                                                            {isArchived && (
                                                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-200/80 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                                                                    مؤرشفة
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* اسم التأشيرة المربوطة */}
                                                <td className="px-6 py-4 text-sm text-zinc-600 dark:text-zinc-300 font-medium">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-300">
                                                        {group.visa?.name ||
                                                            "غير محددة"}
                                                    </span>
                                                </td>

                                                {/* عدد العملاء */}
                                                <td className="px-6 py-4 text-center">
                                                    <Link
                                                        href={route(
                                                            "groups.show",
                                                            group.id,
                                                        )}
                                                    >
                                                        <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 text-xs font-black bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 rounded-lg cursor-pointer hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                                                            {group.customers_count ??
                                                                0}{" "}
                                                            عملاء
                                                        </span>
                                                    </Link>
                                                </td>

                                                {/* المهنة */}
                                                <td
                                                    className="px-6 py-4 text-sm text-zinc-500 dark:text-zinc-400 max-w-xs truncate"
                                                    title={
                                                        jobs.find(
                                                            (j: Job) =>
                                                                j.Value ===
                                                                group.notes,
                                                        )?.Text ||
                                                        group.notes ||
                                                        ""
                                                    }
                                                >
                                                    {jobs.find(
                                                        (j: Job) =>
                                                            j.Value ===
                                                            group.notes,
                                                    )?.Text || "---"}
                                                </td>

                                                {/* الإجراءات */}
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        {/* زر التعديل */}
                                                        <button
                                                            onClick={() =>
                                                                openEditModal(
                                                                    group,
                                                                )
                                                            }
                                                            className="p-2 text-zinc-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 dark:hover:text-emerald-400 rounded-xl transition-all cursor-pointer"
                                                            title="تعديل المجموعة"
                                                        >
                                                            <svg
                                                                className="w-5 h-5"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                                                />
                                                            </svg>
                                                        </button>

                                                        {/* أرشفة أو استرجاع */}
                                                        {isArchived ? (
                                                            <button
                                                                onClick={() =>
                                                                    restoreGroup(
                                                                        group.id,
                                                                    )
                                                                }
                                                                className="p-2 text-amber-600 hover:text-amber-700 hover:bg-amber-100/70 dark:text-amber-400 dark:hover:bg-amber-950/40 rounded-xl transition-all cursor-pointer"
                                                                title="استرجاع من الأرشيف"
                                                            >
                                                                <svg
                                                                    className="w-5 h-5"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2"
                                                                    viewBox="0 0 24 24"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                                                                    />
                                                                </svg>
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() =>
                                                                    archiveGroup(
                                                                        group.id,
                                                                    )
                                                                }
                                                                className="p-2 text-zinc-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 dark:hover:text-amber-400 rounded-xl transition-all cursor-pointer"
                                                                title="أرشفة المجموعة"
                                                            >
                                                                <svg
                                                                    className="w-5 h-5"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2"
                                                                    viewBox="0 0 24 24"
                                                                >
                                                                    <path
                                                                        strokeLinecap="round"
                                                                        strokeLinejoin="round"
                                                                        d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                                                                    />
                                                                </svg>
                                                            </button>
                                                        )}

                                                        {/* زر الحذف */}
                                                        <button
                                                            onClick={() =>
                                                                deleteGroup(
                                                                    group.id,
                                                                )
                                                            }
                                                            className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-all cursor-pointer"
                                                            title="حذف المجموعة"
                                                        >
                                                            <svg
                                                                className="w-5 h-5"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                                viewBox="0 0 24 24"
                                                            >
                                                                <path
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                                                />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-6 py-12 text-center text-zinc-400 text-sm"
                                        >
                                            لا يوجد مجموعات مسجلة تطابق بحثك
                                            حالياً..
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <GroupForm
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                group={selectedGroup}
                visas={visas}
                jobs={jobs}
            />
        </AppLayout>
    );
}
