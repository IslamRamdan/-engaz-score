import React, { useEffect, useMemo, useState } from "react";
import AppLayout from "@/Layouts/AppLayout";
import { Head, router, useForm } from "@inertiajs/react";

interface UserItem {
    id: number;
    name: string;
    email: string;
    phone?: string | null;
    role?: string | null;
    company_id?: number | null;
    is_active: boolean;
    direct_permissions: string[];
    all_permissions: string[];
}

interface Props {
    users: UserItem[];
    selectedUserId: number;
    permissions: string[];
    permissionLabels: Record<string, string>;
}

const GROUP_TITLES: Record<string, string> = {
    dashboard: "لوحة التحكم",
    company: "إعدادات الشركة",
    users: "المستخدمين والصلاحيات",
    employees: "الموظفين",
    permissions: "إدارة الصلاحيات",
    delegates: "المندوبين",
    sponsors: "الكفلاء",
    visas: "التأشيرات",
    customers: "العملاء",
    groups: "المجموعات",
    bags: "الحقائب",
    payment_methods: "طرق الدفع",
    treasuries: "الخزائن",
    entries: "القيود والحسابات",
    dues: "المستحقات",
    reports: "التقارير المالية",
    contracts: "العقود",
    other: "صلاحيات أخرى",
};

const DEFAULT_PERMISSION_LABELS: Record<string, string> = {
    "dashboard.view": "عرض لوحة التحكم",
    "company.view": "عرض بيانات الشركة",
    "company.edit": "تعديل إعدادات الشركة",
    "users.view": "عرض المستخدمين",
    "users.create": "إضافة مستخدم",
    "users.edit": "تعديل بيانات مستخدم",
    "users.delete": "حذف مستخدم",
    "users.permissions": "إدارة صلاحيات المستخدمين",
    "employees.view": "عرض الموظفين",
    "employees.create": "إضافة موظف",
    "employees.edit": "تعديل بيانات موظف",
    "employees.delete": "حذف موظف",
    "permissions.manage": "إدارة صلاحيات المستخدمين",
    "delegates.view": "عرض المندوبين",
    "delegates.create": "إضافة مندوب",
    "delegates.edit": "تعديل مندوب",
    "delegates.delete": "حذف مندوب",
    "sponsors.view": "عرض الكفلاء",
    "sponsors.create": "إضافة كفيل",
    "sponsors.edit": "تعديل كفيل",
    "sponsors.delete": "حذف كفيل",
    "visas.view": "عرض التأشيرات",
    "visas.create": "إضافة تأشيرة",
    "visas.edit": "تعديل تأشيرة",
    "visas.delete": "حذف تأشيرة",
    "customers.view": "عرض العملاء",
    "customers.create": "إضافة عميل",
    "customers.edit": "تعديل عميل",
    "customers.delete": "حذف عميل",
    "customers.export": "تصدير العملاء Excel",
    "customers.delegate_history": "عرض سجل مندوبي العميل",
    "customers.search": "البحث في العملاء",
    "groups.view": "عرض المجموعات",
    "groups.create": "إضافة مجموعة",
    "groups.edit": "تعديل مجموعة",
    "groups.delete": "حذف مجموعة",
    "groups.archive": "أرشفة واستعادة المجموعات",
    "groups.customers.manage": "إدارة عملاء المجموعات",
    "bags.view": "عرض الحقائب",
    "bags.create": "إضافة حقيبة",
    "bags.edit": "تعديل حقيبة",
    "bags.delete": "حذف حقيبة",
    "bags.manage": "إدارة الحقائب",
    "payment_methods.view": "عرض طرق الدفع",
    "payment_methods.manage": "إدارة طرق الدفع",
    "treasuries.view": "عرض الخزائن",
    "treasuries.manage": "إدارة الخزائن",
    "entries.view": "عرض القيود والحسابات",
    "entries.manage": "إضافة وحذف القيود",
    "dues.view": "عرض المستحقات",
    "dues.manage": "إدارة المستحقات",
    "reports.view": "عرض التقارير المالية",
    "contracts.ministry": "طباعة عقد الوزارة",
    "contracts.company": "طباعة عقد الشركة",
};

const ACTION_LABELS: Record<string, string> = {
    view: "عرض",
    create: "إضافة",
    edit: "تعديل",
    update: "تحديث",
    delete: "حذف",
    manage: "إدارة",
    export: "تصدير",
    import: "استيراد",
    archive: "أرشفة",
    restore: "استعادة",
    search: "بحث",
};

export default function UserPermissions({
    users,
    selectedUserId,
    permissions,
    permissionLabels,
}: Props) {
    const [activeUserId, setActiveUserId] = useState<number>(selectedUserId);
    const [searchUser, setSearchUser] = useState("");

    useEffect(() => {
        if (selectedUserId) {
            setActiveUserId(selectedUserId);
        }
    }, [selectedUserId]);

    const activeUser = useMemo(
        () => users.find((u) => u.id === activeUserId) ?? users[0] ?? null,
        [users, activeUserId],
    );

    const { data, setData, put, processing, recentlySuccessful } = useForm<{
        permissions: string[];
    }>({
        permissions: activeUser?.all_permissions ?? [],
    });

    useEffect(() => {
        if (activeUser) {
            setData("permissions", activeUser.all_permissions ?? []);
        } else {
            setData("permissions", []);
        }
    }, [activeUser?.id, activeUser?.all_permissions]);

    const getGroupTitle = (groupKey: string): string => {
        if (GROUP_TITLES[groupKey]) return GROUP_TITLES[groupKey];
        return `قسم ${groupKey}`;
    };

    const getPermissionTitle = (perm: string): string => {
        if (permissionLabels?.[perm]) return permissionLabels[perm];
        if (DEFAULT_PERMISSION_LABELS[perm])
            return DEFAULT_PERMISSION_LABELS[perm];

        const [groupKey, actionKey] = perm.split(".");
        const groupArabic = GROUP_TITLES[groupKey] || groupKey;
        const actionArabic = actionKey
            ? ACTION_LABELS[actionKey] || actionKey
            : "";

        return actionArabic ? `${actionArabic} - ${groupArabic}` : groupArabic;
    };

    const groupedPermissions = useMemo(() => {
        const groups: Record<string, string[]> = {};
        permissions.forEach((perm) => {
            const prefix = perm.split(".")[0] || "other";
            if (!groups[prefix]) {
                groups[prefix] = [];
            }
            groups[prefix].push(perm);
        });
        return groups;
    }, [permissions]);

    const filteredUsers = useMemo(() => {
        const q = searchUser.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                u.name.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q) ||
                (u.phone && u.phone.includes(q)),
        );
    }, [users, searchUser]);

    const togglePermission = (perm: string) => {
        if (data.permissions.includes(perm)) {
            setData(
                "permissions",
                data.permissions.filter((item) => item !== perm),
            );
        } else {
            setData("permissions", [...data.permissions, perm]);
        }
    };

    const toggleGroup = (groupPerms: string[]) => {
        const allSelected = groupPerms.every((p) =>
            data.permissions.includes(p),
        );
        if (allSelected) {
            setData(
                "permissions",
                data.permissions.filter((p) => !groupPerms.includes(p)),
            );
        } else {
            const merged = Array.from(
                new Set([...data.permissions, ...groupPerms]),
            );
            setData("permissions", merged);
        }
    };

    const selectAll = () => setData("permissions", [...permissions]);
    const clearAll = () => setData("permissions", []);

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeUser) return;

        put(`/users/${activeUser.id}/permissions`, {
            preserveScroll: true,
            onSuccess: () => {
                router.reload({ only: ["users"] });
            },
        });
    };

    return (
        <AppLayout>
            <Head title="إدارة صلاحيات المستخدمين" />

            <div className="max-w-7xl mx-auto py-4 px-2 md:py-8" dir="rtl">
                {/* الرأس والإجراءات */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl font-black text-zinc-900 dark:text-zinc-100">
                            إدارة صلاحيات المستخدمين
                        </h1>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                            اختر المستخدم وحدد الصفحات والعمليات المسموح له
                            بالوصول إليها أو منعها عنه
                        </p>
                    </div>

                    {recentlySuccessful && (
                        <div className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/50">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            تم حفظ الصلاحيات بنجاح
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* قائمة المستخدمين */}
                    <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm lg:col-span-4">
                        <h2 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-3">
                            المستخدمون ({users.length})
                        </h2>

                        <div className="relative mb-4">
                            <span className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                                <svg
                                    className="w-4 h-4 text-zinc-400"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                    />
                                </svg>
                            </span>
                            <input
                                type="text"
                                value={searchUser}
                                onChange={(e) => setSearchUser(e.target.value)}
                                placeholder="بحث بالاسم، البريد، أو الهاتف..."
                                className="w-full pr-9 pl-3 py-2 bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm focus:ring-blue-500 focus:border-blue-500 transition-all"
                            />
                        </div>

                        <div className="max-h-[65vh] space-y-2 overflow-y-auto">
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map((user) => {
                                    const isSelected =
                                        activeUser?.id === user.id;
                                    return (
                                        <button
                                            key={user.id}
                                            type="button"
                                            onClick={() =>
                                                setActiveUserId(user.id)
                                            }
                                            className={`w-full rounded-xl border p-3 text-right transition-all cursor-pointer ${
                                                isSelected
                                                    ? "border-indigo-500/60 bg-indigo-50/50 dark:bg-indigo-950/30 dark:border-indigo-700/60"
                                                    : "border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40"
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <div className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-sm shrink-0">
                                                        👤
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-zinc-800 dark:text-zinc-100 text-sm truncate">
                                                            {user.name}
                                                        </div>
                                                        <div
                                                            className="text-xs text-zinc-400 dark:text-zinc-500 truncate"
                                                            dir="ltr"
                                                        >
                                                            {user.email}
                                                        </div>
                                                    </div>
                                                </div>

                                                {user.is_active ? (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/50 shrink-0">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                        نشط
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border border-red-200/50 dark:border-red-800/50 shrink-0">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                                                        معطل
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-2 flex items-center justify-between text-xs">
                                                <span className="inline-flex items-center px-2 py-0.5 font-bold rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200/50 dark:border-zinc-700/50">
                                                    {user.role || "مستخدم"}
                                                </span>
                                                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                                                    {
                                                        user.all_permissions
                                                            .length
                                                    }{" "}
                                                    صلاحية
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })
                            ) : (
                                <div className="py-10 text-center text-zinc-400 text-sm italic">
                                    لا يوجد مستخدمون مطابقون للبحث..
                                </div>
                            )}
                        </div>
                    </div>

                    {/* صلاحيات المستخدم المحدد */}
                    <div className="bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-100 dark:border-zinc-800 shadow-sm lg:col-span-8">
                        {activeUser ? (
                            <form onSubmit={handleSave}>
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-6 border-b border-zinc-100 dark:border-zinc-800">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h2 className="text-lg font-black text-zinc-900 dark:text-zinc-100">
                                                {activeUser.name}
                                            </h2>
                                            <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-bold rounded-lg bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border border-purple-200/50 dark:border-purple-800/50">
                                                {data.permissions.length} محددة
                                            </span>
                                        </div>
                                        <p
                                            className="text-xs text-zinc-500 dark:text-zinc-400 mt-1"
                                            dir="ltr"
                                        >
                                            {activeUser.email}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={selectAll}
                                            className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-xl font-bold text-xs transition-all cursor-pointer"
                                        >
                                            تحديد الكل
                                        </button>
                                        <button
                                            type="button"
                                            onClick={clearAll}
                                            className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-xl font-bold text-xs transition-all cursor-pointer"
                                        >
                                            إلغاء الكل
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-sm transition-all shadow-xs hover:shadow-md shadow-emerald-100/50 dark:shadow-none disabled:opacity-50 cursor-pointer"
                                        >
                                            {processing
                                                ? "جاري الحفظ..."
                                                : "حفظ الصلاحيات"}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    {Object.entries(groupedPermissions).map(
                                        ([groupKey, groupPerms]) => {
                                            const allGroupChecked =
                                                groupPerms.every((p) =>
                                                    data.permissions.includes(
                                                        p,
                                                    ),
                                                );

                                            return (
                                                <div
                                                    key={groupKey}
                                                    className="rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50/40 dark:bg-zinc-800/20 p-4"
                                                >
                                                    <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-zinc-100 dark:border-zinc-800">
                                                        <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">
                                                            {getGroupTitle(
                                                                groupKey,
                                                            )}
                                                        </h3>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                toggleGroup(
                                                                    groupPerms,
                                                                )
                                                            }
                                                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                                                        >
                                                            {allGroupChecked
                                                                ? "إلغاء القسم"
                                                                : "تحديد القسم"}
                                                        </button>
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        {groupPerms.map(
                                                            (perm) => (
                                                                <label
                                                                    key={perm}
                                                                    className="flex items-center gap-2.5 rounded-lg p-1.5 hover:bg-white dark:hover:bg-zinc-800/60 transition-colors cursor-pointer"
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={data.permissions.includes(
                                                                            perm,
                                                                        )}
                                                                        onChange={() =>
                                                                            togglePermission(
                                                                                perm,
                                                                            )
                                                                        }
                                                                        className="w-4 h-4 rounded border-zinc-300 dark:border-zinc-600 text-emerald-600 focus:ring-emerald-500"
                                                                    />
                                                                    <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                                                                        {getPermissionTitle(
                                                                            perm,
                                                                        )}
                                                                    </span>
                                                                </label>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        },
                                    )}
                                </div>
                            </form>
                        ) : (
                            <div className="py-12 text-center text-zinc-400 text-sm italic">
                                لا يوجد مستخدمون مسجلون حالياً..
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
