// resources/js/Pages/Customers/Search.tsx

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Head, Link } from "@inertiajs/react";
import axios from "axios";
import AppLayout from "@/Layouts/AppLayout";
import {
    Search as SearchIcon,
    X,
    Phone,
    MessageCircle,
    BookUser,
    IdCard,
    UserCircle2,
    Loader2,
    MoreVertical,
    Eye,
    Edit3,
    Landmark,
    Building2,
    Wallet,
    Archive,
} from "lucide-react";

interface CustomerGroupPivot {
    medical_status?: string | null;
    medical_token?: string | null;
    lab_status?: string | null;
    enet_status?: string | null;
    e_number?: string | null;
    hospital_address?: string | null;
    has_criminal_record?: boolean;
    has_declaration?: boolean;
    has_qualification?: boolean;
    has_license?: boolean;
}

interface CustomerGroup {
    id: number;
    name: string;
    pivot?: CustomerGroupPivot;
}

interface Customer {
    id: number;
    name_ar: string;
    name_en: string | null;
    personal_image: string | null;
    passport_number: string | null;
    national_id: string | null;
    phone: string | null;
    whatsapp: string | null;
    groups?: CustomerGroup[];
}

interface SearchApiResponse {
    data: Customer[];
    total: number;
}

interface MenuState {
    customer: Customer;
    top: number;
    left: number;
}

const MENU_WIDTH = 176;
const MENU_HEIGHT = 94;

export default function Search() {
    const [search, setSearch] = useState("");
    const [results, setResults] = useState<Customer[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const requestIdRef = useRef(0);

    // قايمة الإجراءات المنسدلة
    const [menu, setMenu] = useState<MenuState | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);

    const toggleMenu = (
        e: React.MouseEvent<HTMLButtonElement>,
        customer: Customer,
    ) => {
        e.preventDefault();
        e.stopPropagation();

        if (menu?.customer.id === customer.id) {
            setMenu(null);
            return;
        }

        const r = e.currentTarget.getBoundingClientRect();
        const openUp = window.innerHeight - r.bottom < MENU_HEIGHT + 12;

        setMenu({
            customer,
            top: openUp ? r.top - MENU_HEIGHT - 4 : r.bottom + 4,
            left: Math.min(
                Math.max(8, r.left),
                window.innerWidth - MENU_WIDTH - 8,
            ),
        });
    };

    useEffect(() => {
        if (!menu) return;

        const close = () => setMenu(null);

        const onClickOutside = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (
                menuRef.current?.contains(target) ||
                target.closest("[data-menu-btn]")
            )
                return;
            close();
        };

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
        };

        document.addEventListener("mousedown", onClickOutside);
        document.addEventListener("keydown", onKey);
        window.addEventListener("scroll", close, true);
        window.addEventListener("resize", close);

        return () => {
            document.removeEventListener("mousedown", onClickOutside);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("resize", close);
        };
    }, [menu]);

    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);

        const term = search.trim();

        if (term === "") {
            setResults([]);
            setTotal(0);
            setHasSearched(false);
            setLoading(false);
            setErrorMsg(null);
            setMenu(null);
            return;
        }

        setLoading(true);
        setErrorMsg(null);

        debounceRef.current = setTimeout(() => {
            const currentRequestId = ++requestIdRef.current;
            const url = route("customers.search.results");

            axios
                .get<SearchApiResponse>(url, { params: { search: term } })
                .then((res) => {
                    if (currentRequestId !== requestIdRef.current) return;

                    setResults(res.data?.data ?? []);
                    setTotal(res.data?.total ?? 0);
                    setHasSearched(true);
                    setMenu(null);
                })
                .catch((err) => {
                    if (currentRequestId !== requestIdRef.current) return;

                    setErrorMsg(
                        `حصل خطأ (${err.response?.status ?? "network"}) - افتح الكونسول للتفاصيل`,
                    );
                    setResults([]);
                    setTotal(0);
                    setHasSearched(true);
                })
                .finally(() => {
                    if (currentRequestId !== requestIdRef.current) return;
                    setLoading(false);
                });
        }, 400);

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [search]);

    const clearSearch = () => {
        setSearch("");
        setResults([]);
        setTotal(0);
        setHasSearched(false);
        setErrorMsg(null);
        setMenu(null);
    };

    return (
        <AppLayout>
            <Head title="البحث عن العملاء" />

            <div className="py-6" dir="rtl">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                            البحث عن العملاء
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            ابحث بالاسم (عربي / إنجليزي)، رقم الجواز، الرقم
                            القومي، أو رقم العميل
                        </p>
                    </div>

                    {/* Search Box */}
                    <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="relative">
                            {loading ? (
                                <Loader2 className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 animate-spin text-emerald-500" />
                            ) : (
                                <SearchIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
                            )}
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="اكتب الاسم أو رقم الجواز أو الرقم القومي أو ID..."
                                className="w-full rounded-lg border border-zinc-300 bg-zinc-50 py-2.5 pr-10 pl-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:focus:border-emerald-500 dark:focus:bg-zinc-800"
                                autoFocus
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={clearSearch}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-700 dark:hover:text-zinc-300"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {hasSearched && !loading && !errorMsg && (
                            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                                عدد النتائج:{" "}
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    {total}
                                </span>
                            </p>
                        )}

                        {errorMsg && (
                            <p className="mt-3 text-xs font-medium text-red-500">
                                {errorMsg}
                            </p>
                        )}
                    </div>

                    {/* Results */}
                    {!hasSearched ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white py-16 dark:border-zinc-700 dark:bg-zinc-900">
                            <SearchIcon className="mb-3 h-10 w-10 text-zinc-300 dark:text-zinc-600" />
                            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                                ابدأ بكتابة كلمة للبحث
                            </p>
                        </div>
                    ) : results.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white py-16 dark:border-zinc-700 dark:bg-zinc-900">
                            <SearchIcon className="mb-3 h-10 w-10 text-zinc-300 dark:text-zinc-600" />
                            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                                لا توجد نتائج مطابقة لـ "{search}"
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {results.map((customer) => (
                                <div
                                    key={customer.id}
                                    className="flex flex-wrap items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-700 lg:flex-nowrap"
                                >
                                    {/* الصورة الشخصية */}
                                    <Link
                                        href={route(
                                            "customers.show",
                                            customer.id,
                                        )}
                                        className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-full border border-zinc-200 bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800"
                                    >
                                        {customer.personal_image ? (
                                            <img
                                                src={`/storage/${customer.personal_image}`}
                                                alt={customer.name_ar}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <UserCircle2 className="h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                                            </div>
                                        )}
                                    </Link>

                                    {/* الاسم + ID + المجموعات */}
                                    <div className="min-w-[190px] flex-1">
                                        <div className="flex items-center gap-2">
                                            <Link
                                                href={route(
                                                    "customers.show",
                                                    customer.id,
                                                )}
                                                className="text-sm font-semibold text-zinc-900 transition-colors hover:text-blue-600 dark:text-zinc-100 dark:hover:text-blue-400"
                                            >
                                                {customer.name_ar}
                                            </Link>
                                            <span
                                                title="رقم العميل"
                                                className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                                            >
                                                #{customer.id}
                                            </span>
                                        </div>

                                        {customer.name_en && (
                                            <p className="text-xs text-zinc-400">
                                                {customer.name_en}
                                            </p>
                                        )}

                                        {/* المجموعات المرتبطة */}
                                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                            {customer.groups &&
                                            customer.groups.length > 0 ? (
                                                customer.groups.map((group) => (
                                                    <Link
                                                        key={group.id}
                                                        href={route(
                                                            "groups.show",
                                                            group.id,
                                                        )}
                                                        onClick={(e) =>
                                                            e.stopPropagation()
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60"
                                                    >
                                                        <Archive className="h-3 w-3" />
                                                        {group.name}
                                                    </Link>
                                                ))
                                            ) : (
                                                <span className="text-[11px] text-zinc-400">
                                                    غير مرتبط بمجموعة
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* رقم الجواز */}
                                    <div className="hidden w-36 flex-shrink-0 sm:block">
                                        <div className="flex items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                                            <BookUser className="h-3.5 w-3.5 text-zinc-400" />
                                            {customer.passport_number ?? "—"}
                                        </div>
                                        <p className="mt-0.5 text-[11px] text-zinc-400">
                                            رقم الجواز
                                        </p>
                                    </div>

                                    {/* الرقم القومي */}
                                    <div className="hidden w-36 flex-shrink-0 md:block">
                                        <div className="flex items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                                            <IdCard className="h-3.5 w-3.5 text-zinc-400" />
                                            {customer.national_id ?? "—"}
                                        </div>
                                        <p className="mt-0.5 text-[11px] text-zinc-400">
                                            الرقم القومي
                                        </p>
                                    </div>

                                    {/* التواصل */}
                                    <div className="mr-auto flex flex-shrink-0 flex-col gap-1">
                                        <div className="flex items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                                            <Phone className="h-3.5 w-3.5 text-zinc-400" />
                                            {customer.phone ?? "—"}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                                            <MessageCircle className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                            {customer.whatsapp ? (
                                                <a
                                                    href={`https://wa.me/${customer.whatsapp.replace(/[^0-9]/g, "")}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) =>
                                                        e.stopPropagation()
                                                    }
                                                    className="transition-colors hover:text-emerald-500 hover:underline"
                                                >
                                                    {customer.whatsapp}
                                                </a>
                                            ) : (
                                                <span>—</span>
                                            )}
                                        </div>
                                    </div>

                                    {/* زرار الإجراءات */}
                                    <button
                                        type="button"
                                        data-menu-btn
                                        onClick={(e) => toggleMenu(e, customer)}
                                        title="الإجراءات"
                                        aria-haspopup="menu"
                                        aria-expanded={
                                            menu?.customer.id === customer.id
                                        }
                                        className={`inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg transition ${
                                            menu?.customer.id === customer.id
                                                ? "bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-100"
                                                : "bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-700"
                                        }`}
                                    >
                                        <MoreVertical className="h-4 w-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* قايمة الإجراءات */}
            {menu &&
                createPortal(
                    <div
                        ref={menuRef}
                        dir="rtl"
                        role="menu"
                        style={{
                            position: "fixed",
                            top: menu.top,
                            left: menu.left,
                            width: MENU_WIDTH,
                        }}
                        className="z-[60] overflow-hidden rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900"
                    >
                        <Link
                            href={route(
                                "customers.statement",
                                menu.customer.id,
                            )}
                            role="menuitem"
                            onClick={() => setMenu(null)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-right text-sm font-medium text-zinc-700 transition hover:bg-emerald-50 hover:text-emerald-700 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-emerald-400"
                        >
                            <Wallet className="h-4 w-4" /> الحسابات
                        </Link>
                        <Link
                            href={route("customers.show", menu.customer.id)}
                            role="menuitem"
                            onClick={() => setMenu(null)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-right text-sm font-medium text-zinc-700 transition hover:bg-emerald-50 hover:text-emerald-700 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-emerald-400"
                        >
                            <Eye className="h-4 w-4" />
                            عرض
                        </Link>

                        <Link
                            href={route("customers.edit", menu.customer.id)}
                            role="menuitem"
                            onClick={() => setMenu(null)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-right text-sm font-medium text-zinc-700 transition hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-blue-400"
                        >
                            <Edit3 className="h-4 w-4" />
                            تعديل
                        </Link>
                        <a
                            href={route("contracts.ministry", menu.customer.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            role="menuitem"
                            onClick={() => setMenu(null)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-right text-sm font-medium text-zinc-700 transition hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-blue-400"
                        >
                            <Landmark className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                            عقد الوزارة
                        </a>

                        <a
                            href={route("contracts.company", menu.customer.id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            role="menuitem"
                            onClick={() => setMenu(null)}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-right text-sm font-medium text-zinc-700 transition hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-blue-400"
                        >
                            <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                            عقد الشركة
                        </a>
                    </div>,
                    document.body,
                )}
        </AppLayout>
    );
}
