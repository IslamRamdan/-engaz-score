import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useForm, usePage, router, Link } from "@inertiajs/react";
import AppLayout from "@/Layouts/AppLayout";

interface Group {
    id: number;
    name?: string;
    name_ar?: string;
}

interface Customer {
    id: number;
    name_ar: string;
    phone?: string | null;
    national_id?: string | null;
    entries_count?: number;
    entries_sum_credit?: number | string | null;
    entries_sum_debit?: number | string | null;
    dues_sum_amount?: number | string | null;
    groups?: Group[];
}

interface Treasury {
    id: number;
    name: string;
}

interface PaymentMethod {
    id: number;
    name: string;
}

interface Entry {
    id: number;
    customer: Customer;
    treasury: Treasury;
    payment_method: PaymentMethod;
    debit: number;
    credit: number;
    description: string;
    receipt?: string | null;
    receipt_url?: string | null;
}

// يبني رابط الإيصال: بيستخدم receipt_url لو راجع من الباك إند،
// وإلا بيبنيه من مسار الملف المحفوظ (receipt) على storage العام
const receiptSrc = (entry: Entry): string | null =>
    entry.receipt_url ||
    (entry.receipt ? `/storage/${entry.receipt.replace(/^\/+/, "")}` : null);

interface Props {
    entries: Entry[];
    customers: Customer[];
    treasuries: Treasury[];
    paymentMethods: PaymentMethod[];
    selectedDate: string;
    [key: string]: any;
}

const card =
    "rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900";

const field =
    "w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 transition placeholder:text-gray-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/60 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white dark:placeholder:text-neutral-500";

const label =
    "mb-1 block text-xs font-medium text-gray-600 dark:text-neutral-400";

const errorText = "mt-1 block text-xs text-red-500";

const fmt = (n: number | string) =>
    Number(n).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });

/* ---------- سليكت العملاء (بحث محلي على القايمة الجاية من الباك) ---------- */

// توحيد الحروف العربية عشان البحث يتجاهل الهمزات والتشكيل
const normalize = (s: string) =>
    s
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, "") // التشكيل
        .replace(/[أإآ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .trim();

function CustomerCombobox({
    customers,
    value,
    onChange,
    hasError,
}: {
    customers: Customer[];
    value: string;
    onChange: (id: string) => void;
    hasError?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const wrapRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLUListElement>(null);

    const selected = useMemo(
        () => customers.find((c) => String(c.id) === value) ?? null,
        [customers, value],
    );

    // الفلترة محليًا مع الحفاظ على ترتيب الباك إند
    const results = useMemo(() => {
        const q = normalize(query);
        const list = q
            ? customers.filter((c) => normalize(c.name_ar).includes(q))
            : customers;
        return list;
    }, [customers, query]);

    useEffect(() => {
        setActive(0);
    }, [query, open]);

    // قفل القايمة لما تضغط بره
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (
                wrapRef.current &&
                !wrapRef.current.contains(e.target as Node)
            ) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // خلي العنصر النشط ظاهر وانت بتنزل بالأسهم
    useEffect(() => {
        if (!open) return;
        listRef.current
            ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [active, open]);

    const choose = (c: Customer) => {
        onChange(String(c.id));
        setQuery("");
        setOpen(false);
    };

    const clear = () => onChange("");

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((i) => Math.min(i + 1, results.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter") {
            if (open && results[active]) {
                e.preventDefault();
                choose(results[active]);
            }
        } else if (e.key === "Escape") {
            setOpen(false);
        }
    };

    return (
        <div ref={wrapRef} className="relative">
            <div className="relative">
                <svg
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-neutral-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
                    />
                </svg>
                <input
                    type="text"
                    role="combobox"
                    aria-expanded={open}
                    autoComplete="off"
                    value={open ? query : (selected?.name_ar ?? "")}
                    placeholder="ابحث عن عميل..."
                    onFocus={() => {
                        setOpen(true);
                        setQuery("");
                    }}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    className={`${field} pr-9 ${selected && !open ? "pl-9" : ""} ${
                        hasError ? "border-red-500 focus:ring-red-500/60" : ""
                    }`}
                />
                {selected && !open && (
                    <button
                        type="button"
                        onClick={clear}
                        aria-label="مسح العميل"
                        className="absolute left-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
                    >
                        <svg
                            className="h-3.5 w-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>
                )}
            </div>

            {open && (
                <ul
                    ref={listRef}
                    role="listbox"
                    className="absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-xl border border-gray-200 bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-800"
                >
                    {results.length === 0 ? (
                        <li className="px-3 py-3 text-center text-xs text-gray-400 dark:text-neutral-500">
                            مفيش عميل بالاسم ده
                        </li>
                    ) : (
                        results.map((c, i) => {
                            const credit = Number(c.entries_sum_credit || 0);
                            const count = Number(c.entries_count || 0);
                            return (
                                <li
                                    key={c.id}
                                    data-index={i}
                                    role="option"
                                    aria-selected={String(c.id) === value}
                                    onMouseEnter={() => setActive(i)}
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        choose(c);
                                    }}
                                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition ${
                                        i === active
                                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                            : "text-gray-800 dark:text-neutral-200"
                                    }`}
                                >
                                    <span className="flex min-w-0 items-center gap-2">
                                        <span className="truncate">
                                            {c.name_ar}
                                        </span>
                                        {String(c.id) === value && (
                                            <svg
                                                className="h-4 w-4 shrink-0 text-emerald-500"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                                stroke="currentColor"
                                                strokeWidth={2.5}
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    d="M4.5 12.75l6 6 9-13.5"
                                                />
                                            </svg>
                                        )}
                                    </span>
                                    {count > 0 && (
                                        <span className="flex shrink-0 items-center gap-1.5 text-[11px] tabular-nums">
                                            {credit > 0 && (
                                                <span className="font-semibold text-blue-600 dark:text-blue-400">
                                                    {fmt(credit)}
                                                </span>
                                            )}
                                            <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-gray-500 dark:bg-neutral-700 dark:text-neutral-300">
                                                {count} قيد
                                            </span>
                                        </span>
                                    )}
                                </li>
                            );
                        })
                    )}
                </ul>
            )}
        </div>
    );
}

/* ---------- أزرار أيقونة جنب اسم العميل: تعديل + كشف حساب ---------- */
function CustomerActions({ id, name }: { id: number; name: string }) {
    const btn =
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-neutral-500 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-400";

    return (
        <span className="inline-flex items-center gap-0.5">
            <Link
                href={`/customers/${id}/edit`}
                title="تعديل العميل"
                aria-label={`تعديل ${name}`}
                className={btn}
            >
                <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                    />
                </svg>
            </Link>
            <Link
                href={`/customers/${id}/statement`}
                target="_blank"
                title="كشف حساب العميل"
                aria-label={`كشف حساب ${name}`}
                className={btn}
            >
                <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                </svg>
            </Link>
        </span>
    );
}

/* ---------- بوب أب عرض الإيصال ---------- */
function ReceiptModal({
    src,
    title = "الإيصال",
    onClose,
}: {
    src: string;
    title?: string;
    onClose: () => void;
}) {
    const [broken, setBroken] = useState(false);
    const [copyState, setCopyState] = useState<"idle" | "done" | "error">(
        "idle",
    );

    // تحويل الصورة لـ PNG عشان الكليبورد بيقبل PNG بشكل مضمون
    const toPngBlob = async (): Promise<Blob> => {
        const res = await fetch(src);
        const blob = await res.blob();
        if (blob.type === "image/png") return blob;
        const bitmap = await createImageBitmap(blob);
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
        return new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
                (b) => (b ? resolve(b) : reject(new Error("toBlob failed"))),
                "image/png",
            ),
        );
    };

    const copyImage = async () => {
        try {
            await navigator.clipboard.write([
                new ClipboardItem({ "image/png": toPngBlob() }),
            ]);
            setCopyState("done");
        } catch {
            setCopyState("error");
        }
        setTimeout(() => setCopyState("idle"), 2000);
    };

    const downloadImage = async () => {
        try {
            const res = await fetch(src);
            const blob = await res.blob();
            let name = decodeURIComponent(
                src.split("?")[0].split("/").pop() || "",
            );
            if (!/\.[a-z0-9]+$/i.test(name)) {
                const ext = blob.type.split("/")[1] || "jpg";
                name = `receipt.${ext}`;
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            window.open(src, "_blank");
        }
    };

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", onKey);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [onClose]);

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            dir="rtl"
            onClick={onClose}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
            >
                <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-neutral-800">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                        {title}
                    </h4>
                    <div className="flex items-center gap-1">
                        {!broken && (
                            <>
                                <button
                                    type="button"
                                    onClick={copyImage}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                                        copyState === "done"
                                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                            : copyState === "error"
                                              ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                                              : "text-gray-600 hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                                    }`}
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={1.8}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d={
                                                copyState === "done"
                                                    ? "M4.5 12.75l6 6 9-13.5"
                                                    : "M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75"
                                            }
                                        />
                                    </svg>
                                    {copyState === "done"
                                        ? "تم النسخ"
                                        : copyState === "error"
                                          ? "تعذّر النسخ"
                                          : "نسخ الصورة"}
                                </button>
                                <button
                                    type="button"
                                    onClick={downloadImage}
                                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={1.8}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                                        />
                                    </svg>
                                    تنزيل
                                </button>
                            </>
                        )}
                        <a
                            href={src}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                        >
                            فتح في تبويب جديد
                        </a>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="إغلاق"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                        >
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-auto bg-gray-50 p-3 dark:bg-black/30">
                    {broken ? (
                        <p className="py-16 text-center text-sm text-gray-500 dark:text-neutral-400">
                            تعذّر تحميل صورة الإيصال
                        </p>
                    ) : (
                        <img
                            src={src}
                            alt={title}
                            onError={() => setBroken(true)}
                            className="mx-auto max-h-[75vh] w-auto max-w-full rounded-lg object-contain"
                        />
                    )}
                </div>
            </div>
        </div>,
        document.body,
    );
}

/* صورة مصغرة بتفتح البوب أب لما تضغط عليها */
function ReceiptThumb({
    src,
    alt = "إيصال",
    className = "",
}: {
    src: string;
    alt?: string;
    className?: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="عرض الإيصال"
                className="block shrink-0 cursor-zoom-in"
            >
                <img
                    src={src}
                    alt={alt}
                    className={`rounded-lg object-cover transition hover:scale-110 ${className}`}
                />
            </button>
            {open && <ReceiptModal src={src} onClose={() => setOpen(false)} />}
        </>
    );
}

/* زرار عرض الإيصال في الجدول (بيتعطل لو مفيش إيصال) */
function ReceiptButton({
    src,
    title,
}: {
    src?: string | null;
    title?: string;
}) {
    const [open, setOpen] = useState(false);

    if (!src) {
        return (
            <span
                title="مفيش إيصال للقيد ده"
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-dashed border-gray-200 px-2.5 py-1.5 text-xs text-gray-400 dark:border-neutral-700 dark:text-neutral-600"
            >
                مفيش إيصال
            </span>
        );
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-300 dark:hover:bg-emerald-500/30"
            >
                <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.8}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                    />
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                </svg>
                عرض الإيصال
            </button>
            {open && (
                <ReceiptModal
                    src={src}
                    title={title}
                    onClose={() => setOpen(false)}
                />
            )}
        </>
    );
}

/* ---------- رفع الإيصال (اختيار / سحب وإفلات / لصق) ---------- */
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

function ReceiptUpload({
    value,
    onChange,
    error,
}: {
    value: File | null;
    onChange: (file: File | null) => void;
    error?: string;
}) {
    const [dragging, setDragging] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [localError, setLocalError] = useState<string | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const dragDepth = useRef(0);

    // معاينة الصورة + تنضيف الـ URL
    useEffect(() => {
        if (!value) {
            setPreview(null);
            if (inputRef.current) inputRef.current.value = "";
            return;
        }
        const url = URL.createObjectURL(value);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [value]);

    const accept = (file: File | undefined | null) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setLocalError("لازم الملف يكون صورة");
            return;
        }
        if (file.size > MAX_SIZE) {
            setLocalError("حجم الصورة لازم يكون أقل من 5 ميجا");
            return;
        }
        setLocalError(null);
        onChange(file);
    };

    // اللصق (Ctrl+V) من أي مكان في الصفحة
    useEffect(() => {
        const handler = (e: ClipboardEvent) => {
            const file = Array.from(e.clipboardData?.files ?? []).find((f) =>
                f.type.startsWith("image/"),
            );
            if (!file) return; // لو نص عادي سيبه يتلصق طبيعي
            e.preventDefault();
            accept(file);
        };
        document.addEventListener("paste", handler);
        return () => document.removeEventListener("paste", handler);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        dragDepth.current = 0;
        setDragging(false);
        accept(e.dataTransfer.files?.[0]);
    };

    const shownError = localError || error;

    return (
        <div>
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => accept(e.target.files?.[0])}
            />

            {preview ? (
                <div className="flex items-center gap-3 rounded-xl border border-gray-300 bg-white p-2 dark:border-neutral-700 dark:bg-neutral-800">
                    <ReceiptThumb
                        src={preview}
                        alt="الإيصال"
                        className="h-14 w-14"
                    />
                    <div className="min-w-0 flex-1 text-xs">
                        <p className="truncate font-medium text-gray-800 dark:text-neutral-200">
                            {value?.name}
                        </p>
                        <p className="text-gray-500 dark:text-neutral-400">
                            {value ? (value.size / 1024).toFixed(0) : 0} ك.ب
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        aria-label="إزالة الصورة"
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                    >
                        <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>
                </div>
            ) : (
                <div
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            inputRef.current?.click();
                        }
                    }}
                    onDragEnter={(e) => {
                        e.preventDefault();
                        dragDepth.current++;
                        setDragging(true);
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDragLeave={() => {
                        dragDepth.current--;
                        if (dragDepth.current <= 0) setDragging(false);
                    }}
                    onDrop={onDrop}
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 py-3 text-center text-xs transition ${
                        dragging
                            ? "border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : shownError
                              ? "border-red-400 text-red-500"
                              : "border-gray-300 text-gray-500 hover:border-emerald-500 hover:bg-emerald-500/5 dark:border-neutral-700 dark:text-neutral-400"
                    }`}
                >
                    <svg
                        className="h-5 w-5 shrink-0"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.6}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v13.5A1.5 1.5 0 003.75 21z"
                        />
                    </svg>
                    <span>
                        {dragging
                            ? "سيب الصورة هنا"
                            : "اسحب الصورة هنا، أو الصقها (Ctrl+V)، أو اضغط للاختيار"}
                    </span>
                </div>
            )}

            {shownError && <span className={errorText}>{shownError}</span>}
        </div>
    );
}

/* ---------- تفاصيل حسابات العملاء (بعرض الصفحة كاملة) ---------- */
type Status = "unpaid" | "partial" | "settled" | "over";

const STATUS_META: Record<
    Status,
    { label: string; badge: string; bar: string }
> = {
    unpaid: {
        label: "لم يسدد",
        badge: "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400",
        bar: "bg-red-500",
    },
    partial: {
        label: "مدفوع جزئي",
        badge: "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
        bar: "bg-amber-500",
    },
    settled: {
        label: "خالص",
        badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
        bar: "bg-emerald-500",
    },
    over: {
        label: "زيادة دفع",
        badge: "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
        bar: "bg-blue-500",
    },
};

const FILTERS: { key: "all" | Status; label: string }[] = [
    { key: "all", label: "الكل" },
    { key: "unpaid", label: "لم يسدد" },
    { key: "partial", label: "جزئي" },
    { key: "settled", label: "خالص" },
    { key: "over", label: "زيادة دفع" },
];

function CustomersAccounts({ customers }: { customers: Customer[] }) {
    const [q, setQ] = useState("");
    const [filter, setFilter] = useState<"all" | Status>("all");
    const [exporting, setExporting] = useState(false);

    const all = useMemo(
        () =>
            customers
                .map((c) => {
                    const due = Number(c.dues_sum_amount || 0);
                    // صافي المدفوع = مدين - دائن
                    const paid =
                        Number(c.entries_sum_debit || 0) -
                        Number(c.entries_sum_credit || 0);
                    const remaining = due - paid;

                    let status: Status;
                    if (remaining < 0) status = "over";
                    else if (remaining === 0) status = "settled";
                    else if (paid <= 0) status = "unpaid";
                    else status = "partial";

                    const percent =
                        due > 0
                            ? Math.max(
                                  0,
                                  Math.min(100, Math.round((paid / due) * 100)),
                              )
                            : paid > 0
                              ? 100
                              : 0;

                    return { c, due, paid, remaining, status, percent };
                })
                // اللي دافع فوق
                .sort(
                    (a, b) =>
                        b.paid - a.paid ||
                        a.c.name_ar.localeCompare(b.c.name_ar, "ar"),
                ),
        [customers],
    );

    const searched = useMemo(() => {
        const n = normalize(q);
        const digits = q.trim();
        return n
            ? all.filter(
                  (r) =>
                      normalize(r.c.name_ar).includes(n) ||
                      (r.c.phone ?? "").includes(digits) ||
                      (r.c.national_id ?? "").includes(digits),
              )
            : all;
    }, [all, q]);

    const counts = useMemo(() => {
        const base: Record<"all" | Status, number> = {
            all: searched.length,
            unpaid: 0,
            partial: 0,
            settled: 0,
            over: 0,
        };
        searched.forEach((r) => base[r.status]++);
        return base;
    }, [searched]);

    const rows =
        filter === "all"
            ? searched
            : searched.filter((r) => r.status === filter);

    // إجمالي الصفوف الظاهرة
    const totalDue = rows.reduce((s, r) => s + r.due, 0);
    const totalPaid = rows.reduce((s, r) => s + r.paid, 0);
    const totalRemaining = rows.reduce(
        (s, r) => s + Math.max(r.remaining, 0),
        0,
    );

    // تصدير كل العملاء لملف Excel (مش متأثر بالبحث أو الفلتر الحالي)
    const exportExcel = async () => {
        setExporting(true);
        try {
            // تحميل المكتبة وقت الحاجة بس عشان ما تتقلش الـ bundle
            const XLSX = await import("xlsx");

            const data: Record<string, string | number>[] = all.map(
                ({ c, due, paid, remaining, status, percent }) => ({
                    "اسم العميل": c.name_ar,
                    "رقم الهاتف": c.phone ?? "",
                    "الرقم القومي": c.national_id ?? "",
                    المجموعات: (c.groups ?? [])
                        .map((g) => g.name ?? g.name_ar ?? "")
                        .join("، "),
                    "إجمالي الاستحقاق": due,
                    "صافي المدفوع (مدين - دائن)": paid,
                    المتبقي: remaining > 0 ? remaining : 0,
                    "رصيد للعميل": remaining < 0 ? Math.abs(remaining) : 0,
                    "نسبة السداد %": percent,
                    الحالة: STATUS_META[status].label,
                }),
            );

            // صف الإجمالي
            data.push({
                "اسم العميل": "الإجمالي",
                "رقم الهاتف": "",
                "الرقم القومي": "",
                المجموعات: "",
                "إجمالي الاستحقاق": all.reduce((s, r) => s + r.due, 0),
                "صافي المدفوع (مدين - دائن)": all.reduce(
                    (s, r) => s + r.paid,
                    0,
                ),
                المتبقي: all.reduce((s, r) => s + Math.max(r.remaining, 0), 0),
                "رصيد للعميل": all.reduce(
                    (s, r) => s + Math.max(-r.remaining, 0),
                    0,
                ),
                "نسبة السداد %": "",
                الحالة: "",
            });

            const ws = XLSX.utils.json_to_sheet(data);
            ws["!cols"] = [
                { wch: 28 },
                { wch: 16 },
                { wch: 20 },
                { wch: 28 },
                { wch: 18 },
                { wch: 24 },
                { wch: 14 },
                { wch: 14 },
                { wch: 14 },
                { wch: 14 },
            ];

            const wb = XLSX.utils.book_new();
            wb.Workbook = { Views: [{ RTL: true }] }; // الشيت يفتح من اليمين
            XLSX.utils.book_append_sheet(wb, ws, "حسابات العملاء");

            const date = new Date().toISOString().slice(0, 10);
            XLSX.writeFile(wb, `حسابات-العملاء-${date}.xlsx`);
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className={`${card} overflow-hidden`}>
            <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-5 py-4 dark:border-neutral-800">
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {all.length} عميل
                </span>

                <div className="relative w-full sm:w-72">
                    <svg
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-neutral-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 21l-4.35-4.35M17 10.5a6.5 6.5 0 11-13 0 6.5 6.5 0 0113 0z"
                        />
                    </svg>
                    <input
                        type="text"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="بحث بالاسم أو الهاتف أو الرقم القومي..."
                        className={`${field} rounded-full pl-9`}
                    />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {FILTERS.map((f) => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => setFilter(f.key)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                                filter === f.key
                                    ? "bg-emerald-600 text-white"
                                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                            }`}
                        >
                            {f.label} {counts[f.key]}
                        </button>
                    ))}
                </div>

                <button
                    type="button"
                    onClick={exportExcel}
                    disabled={exporting || all.length === 0}
                    className="ms-auto inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                        />
                    </svg>
                    {exporting ? "جاري التصدير..." : "تصدير Excel"}
                </button>
            </div>

            {rows.length === 0 ? (
                <p className="py-16 text-center text-sm text-gray-400 dark:text-neutral-500">
                    مفيش عملاء مطابقين
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-right text-sm">
                        <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-black/30 dark:text-neutral-400">
                            <tr>
                                <th className="px-5 py-3 font-medium">
                                    اسم العميل
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    رقم الهاتف
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    الرقم القومي
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    المجموعات
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    إجمالي الاستحقاق
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    صافي المدفوع (مدين - دائن)
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    المتبقي
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    نسبة السداد
                                </th>
                                <th className="px-3 py-3 font-medium">
                                    الحالة
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                            {rows.map(
                                ({
                                    c,
                                    due,
                                    paid,
                                    remaining,
                                    status,
                                    percent,
                                }) => (
                                    <tr
                                        key={c.id}
                                        className="transition hover:bg-gray-50 dark:hover:bg-neutral-800/50"
                                    >
                                        <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                                            <div className="flex items-center gap-2">
                                                <span>{c.name_ar}</span>
                                                <CustomerActions
                                                    id={c.id}
                                                    name={c.name_ar}
                                                />
                                            </div>
                                        </td>
                                        <td className="px-3 py-3.5">
                                            {c.phone ? (
                                                <a
                                                    href={`tel:${c.phone}`}
                                                    dir="ltr"
                                                    className="inline-block tabular-nums text-gray-700 hover:text-emerald-600 dark:text-neutral-300 dark:hover:text-emerald-400"
                                                >
                                                    {c.phone}
                                                </a>
                                            ) : (
                                                <span className="text-gray-300 dark:text-neutral-600">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5">
                                            {c.national_id ? (
                                                <span
                                                    dir="ltr"
                                                    className="inline-block tabular-nums text-gray-700 dark:text-neutral-300"
                                                >
                                                    {c.national_id}
                                                </span>
                                            ) : (
                                                <span className="text-gray-300 dark:text-neutral-600">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5">
                                            {c.groups && c.groups.length > 0 ? (
                                                <div className="flex max-w-[260px] flex-wrap gap-1">
                                                    {c.groups.map((g) => (
                                                        <span
                                                            key={g.id}
                                                            className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-700 dark:bg-neutral-800 dark:text-neutral-300"
                                                        >
                                                            {g.name ??
                                                                g.name_ar}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-300 dark:text-neutral-600">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5 tabular-nums text-gray-800 dark:text-neutral-200">
                                            {fmt(due)}
                                        </td>
                                        <td className="px-3 py-3.5 font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                            {fmt(paid)}
                                        </td>
                                        <td className="px-3 py-3.5 tabular-nums">
                                            {remaining > 0 ? (
                                                <span className="font-semibold text-red-600 dark:text-red-400">
                                                    {fmt(remaining)}
                                                </span>
                                            ) : remaining < 0 ? (
                                                <span className="inline-flex items-baseline gap-1.5 font-semibold text-blue-600 dark:text-blue-400">
                                                    <span className="text-[10px] font-normal">
                                                        رصيد للعميل
                                                    </span>
                                                    {fmt(Math.abs(remaining))}
                                                </span>
                                            ) : (
                                                <span className="text-gray-300 dark:text-neutral-600">
                                                    —
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-3.5">
                                            <div className="flex items-center gap-2">
                                                <div
                                                    dir="ltr"
                                                    className="h-1.5 w-28 overflow-hidden rounded-full bg-gray-200 dark:bg-neutral-700"
                                                >
                                                    <div
                                                        className={`h-full rounded-full ${STATUS_META[status].bar}`}
                                                        style={{
                                                            width: `${percent}%`,
                                                        }}
                                                    />
                                                </div>
                                                <span className="w-9 text-[11px] tabular-nums text-gray-500 dark:text-neutral-400">
                                                    {percent}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3.5">
                                            <span
                                                className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_META[status].badge}`}
                                            >
                                                {STATUS_META[status].label}
                                            </span>
                                        </td>
                                    </tr>
                                ),
                            )}
                        </tbody>
                        <tfoot className="border-t border-gray-200 bg-gray-50 text-sm font-bold dark:border-neutral-800 dark:bg-black/30">
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-5 py-3.5 text-gray-700 dark:text-neutral-300"
                                >
                                    الإجمالي
                                </td>
                                <td className="px-3 py-3.5 tabular-nums text-gray-900 dark:text-white">
                                    {fmt(totalDue)}
                                </td>
                                <td className="px-3 py-3.5 tabular-nums text-emerald-700 dark:text-emerald-400">
                                    {fmt(totalPaid)}
                                </td>
                                <td className="px-3 py-3.5 tabular-nums text-red-700 dark:text-red-400">
                                    {fmt(totalRemaining)}
                                </td>
                                <td colSpan={2} />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </div>
    );
}

export default function Index({
    entries,
    customers,
    treasuries,
    paymentMethods,
    selectedDate,
}: Props) {
    const { data, setData, post, processing, errors, reset } = useForm<{
        customer_id: string;
        treasury_id: string;
        payment_method_id: string;
        debit: string;
        credit: string;
        description: string;
        receipt: File | null;
    }>({
        customer_id: "",
        treasury_id: "",
        payment_method_id: "",
        debit: "0",
        credit: "0",
        description: "",
        receipt: null,
    });

    const { flash } = usePage<any>().props;

    const totalDebit = entries.reduce((s, e) => s + Number(e.debit || 0), 0);
    const totalCredit = entries.reduce((s, e) => s + Number(e.credit || 0), 0);

    const todayStr = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD بتوقيت الجهاز

    const [exportingEntries, setExportingEntries] = useState(false);

    // تصدير قيود اليوم المختار لملف Excel
    const exportEntriesExcel = async () => {
        setExportingEntries(true);
        try {
            // تحميل المكتبة وقت الحاجة بس
            const XLSX = await import("xlsx");

            const data: Record<string, string | number>[] = entries.map((e) => {
                const src = receiptSrc(e);
                return {
                    العميل: e.customer?.name_ar ?? "",
                    "الرقم القومي": e.customer?.national_id ?? "",
                    الخزنة: e.treasury?.name ?? "",
                    "طريقة الاستلام": e.payment_method?.name ?? "",
                    مدين: Number(e.debit || 0),
                    دائن: Number(e.credit || 0),
                    الوصف: e.description ?? "",
                    الإيصال: src
                        ? src.startsWith("http")
                            ? src
                            : `${window.location.origin}${src}`
                        : "",
                };
            });

            // صف الإجمالي
            data.push({
                العميل: "الإجمالي",
                "الرقم القومي": "",
                الخزنة: "",
                "طريقة الاستلام": "",
                مدين: totalDebit,
                دائن: totalCredit,
                الوصف: "",
                الإيصال: "",
            });

            const ws = XLSX.utils.json_to_sheet(data);
            ws["!cols"] = [
                { wch: 28 },
                { wch: 20 },
                { wch: 18 },
                { wch: 18 },
                { wch: 14 },
                { wch: 14 },
                { wch: 32 },
                { wch: 40 },
            ];

            const wb = XLSX.utils.book_new();
            wb.Workbook = { Views: [{ RTL: true }] }; // الشيت يفتح من اليمين
            XLSX.utils.book_append_sheet(wb, ws, "القيود");

            XLSX.writeFile(wb, `القيود-${selectedDate}.xlsx`);
        } finally {
            setExportingEntries(false);
        }
    };

    const changeDate = (date: string) => {
        if (!date) return;
        router.get(
            "/entries",
            { date },
            {
                only: ["entries", "selectedDate"], // بيجيب القيود بس من غير ما يعيد تحميل العملاء
                preserveState: true, // الفورم ما يتمسحش
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post("/entries", {
            preserveScroll: true,
            forceFormData: true, // مهم لرفع الملفات
            onSuccess: () =>
                reset(
                    "customer_id",
                    "treasury_id",
                    "payment_method_id",
                    "debit",
                    "credit",
                    "description",
                    "receipt",
                ),
        });
    };

    const handleDelete = (id: number) => {
        if (confirm("هل أنت متأكد من حذف هذا القيد؟")) {
            router.delete(`/entries/${id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title="إدارة القيود المحاسبية">
            <div className="px-4 py-6" dir="rtl">
                <div className="mx-auto max-w-6xl space-y-5">
                    {/* ===== الجزء العلوي: العنوان + الفورم في كارد واحد صغير ===== */}
                    <div className={`${card} p-4 sm:p-5`}>
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={1.8}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                    />
                                </svg>
                            </div>
                            <div>
                                <h1 className="text-base font-bold text-gray-900 dark:text-white">
                                    القيود المحاسبية
                                </h1>
                                <p className="text-xs text-gray-500 dark:text-neutral-400">
                                    سجّل قيد جديد وتابع القيود المرتبطة بالعملاء
                                    والخزائن
                                </p>
                            </div>
                        </div>

                        {flash?.success && (
                            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-950/60 dark:text-emerald-300">
                                <svg
                                    className="h-4 w-4 shrink-0"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M4.5 12.75l6 6 9-13.5"
                                    />
                                </svg>
                                {flash.success}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                                <div>
                                    <label className={label}>العميل</label>
                                    <CustomerCombobox
                                        customers={customers}
                                        value={data.customer_id}
                                        onChange={(id) =>
                                            setData("customer_id", id)
                                        }
                                        hasError={!!errors.customer_id}
                                    />
                                    {errors.customer_id && (
                                        <span className={errorText}>
                                            {errors.customer_id}
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <label className={label}>الخزنة</label>
                                    <select
                                        value={data.treasury_id}
                                        onChange={(e) =>
                                            setData(
                                                "treasury_id",
                                                e.target.value,
                                            )
                                        }
                                        className={field}
                                    >
                                        <option value="">اختر الخزنة</option>
                                        {treasuries.map((t) => (
                                            <option key={t.id} value={t.id}>
                                                {t.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.treasury_id && (
                                        <span className={errorText}>
                                            {errors.treasury_id}
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <label className={label}>
                                        طريقة الاستلام
                                    </label>
                                    <select
                                        value={data.payment_method_id}
                                        onChange={(e) =>
                                            setData(
                                                "payment_method_id",
                                                e.target.value,
                                            )
                                        }
                                        className={field}
                                    >
                                        <option value="">اختر الطريقة</option>
                                        {paymentMethods.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.payment_method_id && (
                                        <span className={errorText}>
                                            {errors.payment_method_id}
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <label className={label}>مدين</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={data.debit}
                                        onChange={(e) =>
                                            setData("debit", e.target.value)
                                        }
                                        className={`${field} tabular-nums`}
                                    />
                                    {errors.debit && (
                                        <span className={errorText}>
                                            {errors.debit}
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <label className={label}>دائن</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={data.credit}
                                        onChange={(e) =>
                                            setData("credit", e.target.value)
                                        }
                                        className={`${field} tabular-nums`}
                                    />
                                    {errors.credit && (
                                        <span className={errorText}>
                                            {errors.credit}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className={label}>
                                    صورة الإيصال (اختياري)
                                </label>
                                <ReceiptUpload
                                    value={data.receipt}
                                    onChange={(file) =>
                                        setData("receipt", file)
                                    }
                                    error={errors.receipt}
                                />
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                                <div className="flex-1">
                                    <label className={label}>
                                        الوصف / البيان
                                    </label>
                                    <input
                                        type="text"
                                        value={data.description}
                                        onChange={(e) =>
                                            setData(
                                                "description",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="وصف مختصر للقيد..."
                                        className={field}
                                    />
                                    {errors.description && (
                                        <span className={errorText}>
                                            {errors.description}
                                        </span>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-xl bg-emerald-600 px-8 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing ? "جاري الحفظ..." : "حفظ القيد"}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* ===== سجل القيود ===== */}
                    <div className={`${card} overflow-hidden`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-neutral-800">
                            <div className="flex items-center gap-3">
                                <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                                    سجل القيود
                                </h3>
                                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                                    {entries.length} قيد
                                </span>
                            </div>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={exportEntriesExcel}
                                    disabled={
                                        exportingEntries || entries.length === 0
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-emerald-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <svg
                                        className="h-4 w-4"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth={1.8}
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
                                        />
                                    </svg>
                                    {exportingEntries
                                        ? "جاري التصدير..."
                                        : "تصدير Excel"}
                                </button>
                                {selectedDate !== todayStr && (
                                    <button
                                        type="button"
                                        onClick={() => changeDate(todayStr)}
                                        className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-600 transition hover:bg-gray-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                                    >
                                        اليوم
                                    </button>
                                )}
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(e) => changeDate(e.target.value)}
                                    className={`${field} !w-auto tabular-nums [color-scheme:light] dark:[color-scheme:dark]`}
                                />
                            </div>
                        </div>

                        {entries.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-14 text-gray-400 dark:text-neutral-500">
                                <svg
                                    className="mb-3 h-10 w-10 opacity-60"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={1.5}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                                    />
                                </svg>
                                <p className="text-sm">
                                    {selectedDate === todayStr
                                        ? "مفيش قيود متسجلة النهارده لحد دلوقتي."
                                        : "مفيش قيود متسجلة في اليوم ده."}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-right text-sm">
                                    <thead className="bg-gray-50 text-xs text-gray-500 dark:bg-black/30 dark:text-neutral-400">
                                        <tr>
                                            <th className="px-5 py-3 font-medium">
                                                العميل
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                الرقم القومي
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                الخزنة
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                طريقة الاستلام
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                مدين
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                دائن
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                الوصف
                                            </th>
                                            <th className="px-3 py-3 font-medium">
                                                الإيصال
                                            </th>
                                            <th className="w-16 px-3 py-3" />
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-neutral-800">
                                        {entries.map((entry) => (
                                            <tr
                                                key={entry.id}
                                                className="transition hover:bg-gray-50 dark:hover:bg-neutral-800/50"
                                            >
                                                <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-gray-100">
                                                    <div className="flex items-center gap-2">
                                                        <span>
                                                            {
                                                                entry.customer
                                                                    ?.name_ar
                                                            }
                                                        </span>
                                                        {entry.customer && (
                                                            <CustomerActions
                                                                id={
                                                                    entry
                                                                        .customer
                                                                        .id
                                                                }
                                                                name={
                                                                    entry
                                                                        .customer
                                                                        .name_ar
                                                                }
                                                            />
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3.5">
                                                    {entry.customer
                                                        ?.national_id ? (
                                                        <span
                                                            dir="ltr"
                                                            className="inline-block tabular-nums text-gray-700 dark:text-neutral-300"
                                                        >
                                                            {
                                                                entry.customer
                                                                    .national_id
                                                            }
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-300 dark:text-neutral-600">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-3 py-3.5 text-gray-700 dark:text-neutral-300">
                                                    {entry.treasury?.name}
                                                </td>
                                                <td className="px-3 py-3.5">
                                                    <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-700 dark:bg-neutral-800 dark:text-neutral-300">
                                                        {
                                                            entry.payment_method
                                                                ?.name
                                                        }
                                                    </span>
                                                </td>
                                                <td
                                                    className={`px-3 py-3.5 font-semibold tabular-nums ${
                                                        Number(entry.debit) > 0
                                                            ? "text-emerald-600 dark:text-emerald-400"
                                                            : "text-gray-300 dark:text-neutral-600"
                                                    }`}
                                                >
                                                    {Number(entry.debit) > 0
                                                        ? fmt(entry.debit)
                                                        : "—"}
                                                </td>
                                                <td
                                                    className={`px-3 py-3.5 font-semibold tabular-nums ${
                                                        Number(entry.credit) > 0
                                                            ? "text-blue-600 dark:text-blue-400"
                                                            : "text-gray-300 dark:text-neutral-600"
                                                    }`}
                                                >
                                                    {Number(entry.credit) > 0
                                                        ? fmt(entry.credit)
                                                        : "—"}
                                                </td>
                                                <td className="max-w-[220px] truncate px-3 py-3.5 text-xs text-gray-500 dark:text-neutral-400">
                                                    {entry.description || "—"}
                                                </td>
                                                <td className="px-3 py-3.5">
                                                    <ReceiptButton
                                                        src={receiptSrc(entry)}
                                                        title={`إيصال ${entry.customer?.name_ar ?? ""}`.trim()}
                                                    />
                                                </td>
                                                <td className="px-3 py-3.5 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleDelete(
                                                                entry.id,
                                                            )
                                                        }
                                                        aria-label="حذف القيد"
                                                        title="حذف"
                                                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:text-neutral-500 dark:hover:bg-red-500/10 dark:hover:text-red-400"
                                                    >
                                                        <svg
                                                            className="h-4 w-4"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                            strokeWidth={1.8}
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                                                            />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="border-t border-gray-200 bg-gray-50 text-sm font-bold dark:border-neutral-800 dark:bg-black/30">
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="px-5 py-3.5 text-gray-700 dark:text-neutral-300"
                                            >
                                                الإجمالي
                                            </td>
                                            <td className="px-3 py-3.5 tabular-nums text-emerald-600 dark:text-emerald-400">
                                                {fmt(totalDebit)}
                                            </td>
                                            <td className="px-3 py-3.5 tabular-nums text-blue-600 dark:text-blue-400">
                                                {fmt(totalCredit)}
                                            </td>
                                            <td colSpan={3} />
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ===== تفاصيل حسابات العملاء: بعرض الصفحة كاملة ===== */}
            <div className="px-4 pb-8 sm:px-6" dir="rtl">
                <CustomersAccounts customers={customers} />
            </div>
        </AppLayout>
    );
}
