import React, { useState, useRef, useEffect, FormEvent } from "react";
import { useForm, Head, Link } from "@inertiajs/react";
import AppLayout from "@/Layouts/AppLayout";
import ReactCrop, {
    type Crop,
    type PixelCrop,
    centerCrop,
    makeAspectCrop,
} from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import {
    UploadCloud,
    X,
    User,
    FileImage,
    CreditCard,
    Briefcase,
    MapPin,
    UserCog,
    FileText,
    Plane,
    Scissors,
    Loader2,
    ScanText,
    Download,
} from "lucide-react";

interface Due {
    id: number;
    name: string;
    amount: number;
}

interface Delegate {
    id: number;
    name: string;
}

interface Customer {
    id: number;
    name_ar: string;
    name_en?: string | null;
    gender?: "male" | "female" | "" | null;
    birth_date?: string | null;
    nationality?: string | null;
    marital_status?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    governorate?: string | null;
    address?: string | null;
    passport_number?: string | null;
    passport_issue_date?: string | null;
    passport_expiry_date?: string | null;
    passport_issue_place?: string | null;
    mrz?: string | null;
    national_id?: string | null;
    visa_number?: string | null;
    // e_number?: string | null;
    // medical_status?: "booked" | "fit" | "unfit" | null;
    // medical_token?: string | null;
    // lab_status?: "booked" | "positive" | "negative" | null;
    // enet_status?: "booked" | "not_booked" | null;
    notes?: string | null;
    passport_image?: string | null;
    personal_image?: string | null;
    national_id_image?: string | null;
    job_proof_image?: string | null;
}

interface EditProps {
    customer: Customer & { dues?: Due[] }; // لكي نستقبل الاستحقاقات المرتبطة بالعميل حالياً
    current_delegate_id: number | null;
    delegates: Delegate[];
    dues: Due[]; // قائمة كل الاستحقاقات المتاحة للاختيار
}

interface FormState {
    _method: string;
    name_ar: string;
    name_en: string;
    gender: "male" | "female" | "";
    birth_date: string;
    nationality: string;
    marital_status: string;
    phone: string;
    whatsapp: string;
    governorate: string;
    address: string;
    passport_number: string;
    passport_issue_date: string;
    passport_expiry_date: string;
    passport_issue_place: string;
    mrz: string;
    national_id: string;
    visa_number: string;
    // e_number: string;
    // medical_status: "booked" | "fit" | "unfit";
    // medical_token: string;
    // lab_status: "booked" | "positive" | "negative";
    // enet_status: "booked" | "not_booked";
    notes: string;
    delegate_id: string | number;
    passport_image: File | null;
    personal_image: File | null;
    national_id_image: File | null;
    job_proof_image: File | null;
    due_ids: number[]; // <--- تعريفها بوضوح هنا
}

// ─── شكل رد استخراج بيانات الجواز من الـ API ─────────────────────────────────
interface ExtractedPassportData {
    name_ar?: string;
    name_en?: string;
    gender?: "male" | "female" | "";
    birth_date?: string;
    nationality?: string;
    passport_number?: string;
    passport_issue_date?: string;
    passport_expiry_date?: string;
    passport_issue_place?: string;
    address?: string;
    governorate?: string;
    national_id?: string;
    mrz?: string;
}

// ─── محافظات مصر ──────────────────────────────────────────────────────────────
const GOVERNORATES = [
    "القاهرة",
    "الجيزة",
    "الإسكندرية",
    "القليوبية",
    "الشرقية",
    "الدقهلية",
    "الغربية",
    "المنوفية",
    "كفر الشيخ",
    "البحيرة",
    "دمياط",
    "بورسعيد",
    "الإسماعيلية",
    "السويس",
    "شمال سيناء",
    "جنوب سيناء",
    "الفيوم",
    "بني سويف",
    "المنيا",
    "أسيوط",
    "سوهاج",
    "قنا",
    "الأقصر",
    "أسوان",
    "البحر الأحمر",
    "الوادي الجديد",
    "مطروح",
];

// ─── مطابقة اسم المحافظة مع القائمة (يتجاهل اختلافات الكتابة العربية) ─────────
// بيشيل التشكيل والمسافات و"محافظة" و"ال"، ويوحّد (أ إ آ → ا) و(ى → ي) و(ة → ه)
const normalizeAr = (v: string) =>
    v
        .replace(/[\u064B-\u0652\u0640]/g, "") // تشكيل + تطويل
        .replace(/[أإآٱ]/g, "ا")
        .replace(/ى/g, "ي")
        .replace(/ة/g, "ه")
        .replace(/ئ/g, "ي")
        .replace(/ؤ/g, "و")
        .replace(/محافظ[هة]/g, "")
        .replace(/\s+/g, "")
        .replace(/^ال/, "")
        .toLowerCase();

const GOV_KEYS = GOVERNORATES.map((g) => ({ name: g, key: normalizeAr(g) }));

// أسماء بديلة شائعة
const GOV_ALIASES: Record<string, string> = {
    سيناءالشماليه: "شمال سيناء",
    سيناءالجنوبيه: "جنوب سيناء",
    مرسيمطروح: "مطروح",
    الاسكندريه: "الإسكندرية",
};

// بترجّع اسم المحافظة الصح من القائمة، ولو مفيش تطابق بترجّع القيمة الأصلية زي ما هي
function matchGovernorate(value?: string | null): string {
    const raw = (value ?? "").trim();
    if (!raw) return "";
    const key = normalizeAr(raw);

    // 1) تطابق تام بعد التوحيد
    const exact = GOV_KEYS.find((g) => g.key === key);
    if (exact) return exact.name;

    // 2) أسماء بديلة
    const alias = GOV_ALIASES[key];
    if (alias) return alias;

    // 3) تطابق جزئي (مثلاً "مرسى مطروح") بشرط يكون نتيجة واحدة بس
    if (key.length >= 3) {
        const partial = GOV_KEYS.filter(
            (g) => key.includes(g.key) || g.key.includes(key),
        );
        if (partial.length === 1) return partial[0].name;
    }

    return raw;
}

// ─── تحويل yyyy-mm-dd → dd/mm/yyyy للعرض ─────────────────────────────────────
function toDisplay(iso: string) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
}

// ─── دالة مساعدة: تحويل منطقة الاقتصاص لملف صورة حقيقي ─────────────────────
async function getCroppedFile(
    image: HTMLImageElement,
    pixelCrop: PixelCrop,
    fileName: string,
    mimeType: string,
): Promise<File> {
    // نسبة تحويل من مقاس الصورة المعروضة على الشاشة لمقاسها الحقيقي
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(pixelCrop.width * scaleX);
    canvas.height = Math.floor(pixelCrop.height * scaleY);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context not available");

    ctx.drawImage(
        image,
        pixelCrop.x * scaleX,
        pixelCrop.y * scaleY,
        pixelCrop.width * scaleX,
        pixelCrop.height * scaleY,
        0,
        0,
        canvas.width,
        canvas.height,
    );

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => {
            if (!blob) {
                reject(new Error("فشل إنشاء الصورة"));
                return;
            }
            resolve(new File([blob], fileName, { type: mimeType }));
        }, mimeType);
    });
}

// ─── مودال الاقتصاص الحر بالماوس (react-image-crop) ─────────────────────────
function ImageCropModal({
    file,
    onCancel,
    onConfirm,
}: {
    file: File;
    onCancel: () => void;
    onConfirm: (cropped: File) => void;
}) {
    const [imgUrl, setImgUrl] = useState<string>("");
    const [crop, setCrop] = useState<Crop>();
    const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
    const [aspect, setAspect] = useState<number | undefined>(undefined); // undefined = حرية كاملة بدون نسبة ثابتة
    const [isSaving, setIsSaving] = useState(false);
    const imgRef = useRef<HTMLImageElement | null>(null);

    useEffect(() => {
        const url = URL.createObjectURL(file);
        setImgUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    // عند تحميل الصورة: منطقة اقتصاص افتراضية تغطي 90% منها، والمستخدم يعدّلها بحرية بالماوس
    const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const { width, height } = e.currentTarget;
        setCrop(
            centerCrop(
                { unit: "%", width: 90, height: 90, x: 5, y: 5 },
                width,
                height,
            ),
        );
    };

    // تبديل نسبة العرض للطول (أو "حر" بدون قيد)
    const applyAspect = (newAspect: number | undefined) => {
        setAspect(newAspect);
        if (imgRef.current && newAspect) {
            const { width, height } = imgRef.current;
            setCrop(
                centerCrop(
                    makeAspectCrop(
                        { unit: "%", width: 90 },
                        newAspect,
                        width,
                        height,
                    ),
                    width,
                    height,
                ),
            );
        }
    };

    const handleConfirm = async () => {
        if (!completedCrop || !imgRef.current) return;
        setIsSaving(true);
        try {
            const croppedFile = await getCroppedFile(
                imgRef.current,
                completedCrop,
                file.name,
                file.type || "image/png",
            );
            onConfirm(croppedFile);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    if (!imgUrl) return null;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-6"
            onClick={onCancel}
        >
            <div
                className="bg-white dark:bg-zinc-900 rounded-2xl p-5 space-y-4 max-w-2xl w-full"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-zinc-800 dark:text-zinc-100">
                        اقتصاص الصورة
                    </h3>
                    {/* أزرار اختيار نسبة الاقتصاص */}
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => applyAspect(undefined)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors ${
                                aspect === undefined
                                    ? "bg-emerald-600 text-white"
                                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                            }`}
                        >
                            حر
                        </button>
                        <button
                            type="button"
                            onClick={() => applyAspect(1)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors ${
                                aspect === 1
                                    ? "bg-emerald-600 text-white"
                                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                            }`}
                        >
                            1:1
                        </button>
                        <button
                            type="button"
                            onClick={() => applyAspect(4 / 3)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors ${
                                aspect === 4 / 3
                                    ? "bg-emerald-600 text-white"
                                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                            }`}
                        >
                            4:3
                        </button>
                    </div>
                </div>

                {/* منطقة الكروب - قابلة للسحب والتحجيم بالماوس بحرية كاملة (سحب الحواف والأركان) */}
                {/* منطقة الكروب - الصورة كاملة ظاهرة دايمًا بدون قص أو حاجة لعمل سكرول */}
                <div className="bg-zinc-900 rounded-xl flex items-center justify-center p-2">
                    <ReactCrop
                        crop={crop}
                        onChange={(_, percentCrop) => setCrop(percentCrop)}
                        onComplete={(c) => setCompletedCrop(c)}
                        aspect={aspect}
                    >
                        {/* eslint-disable-next-line jsx-a11y/alt-text */}
                        <img
                            ref={imgRef}
                            src={imgUrl}
                            onLoad={onImageLoad}
                            style={{
                                maxHeight: "70vh",
                                maxWidth: "100%",
                                width: "auto",
                                height: "auto",
                                display: "block",
                            }}
                        />
                    </ReactCrop>
                </div>

                <div className="flex gap-3 justify-end pt-2">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isSaving}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 disabled:opacity-50"
                    >
                        إلغاء
                    </button>
                    <button
                        type="button"
                        onClick={handleConfirm}
                        disabled={isSaving || !completedCrop}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center gap-2"
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                جاري الحفظ...
                            </>
                        ) : (
                            "تأكيد الاقتصاص"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}

// ─── مكوّن صف الصورة ──────────────────────────────────────────────────────────
function ImageRow({
    label,
    current,
    value,
    onChange,
    error,
    icon: Icon,
}: {
    label: string;
    current?: string | null;
    value: File | null;
    onChange: (file: File | null) => void;
    error?: string;
    icon: React.ElementType;
}) {
    const [preview, setPreview] = useState<string | null>(null);
    const [showCropModal, setShowCropModal] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (file) {
            if (preview) URL.revokeObjectURL(preview);
            setPreview(
                file.type.startsWith("image/")
                    ? URL.createObjectURL(file)
                    : null,
            );
        }
        onChange(file);
    };

    const handleRemove = () => {
        if (preview) URL.revokeObjectURL(preview);
        setPreview(null);
        onChange(null);
        if (inputRef.current) inputRef.current.value = "";
    };

    // تنزيل الملف: الجديد (File) أو الحالي من الـ storage
    const handleDownload = async () => {
        try {
            let blob: Blob;
            let name: string;

            if (value) {
                blob = value;
                name = value.name;
            } else if (current) {
                const res = await fetch(`/storage/${current}`);
                if (!res.ok) throw new Error("download failed");
                blob = await res.blob();
                name = current.split("/").pop() || "file";
            } else {
                return;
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
            // لو فشل نفتحه في تبويب جديد
            if (current) window.open(`/storage/${current}`, "_blank");
        }
    };

    const thumbUrl = preview ?? (current ? `/storage/${current}` : null);
    const isPdf = value && !value.type.startsWith("image/");
    const canCrop = value && value.type.startsWith("image/");

    return (
        <div className="border border-zinc-100 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-900/60">
            <div className="flex items-center">
                <div className="w-16 h-16 flex-shrink-0 flex items-center justify-center bg-zinc-50 dark:bg-zinc-800/60 border-l border-zinc-100 dark:border-zinc-800">
                    {thumbUrl && !isPdf ? (
                        <img
                            src={thumbUrl}
                            alt={label}
                            className="w-16 h-16 object-cover"
                        />
                    ) : isPdf ? (
                        <FileText className="w-6 h-6 text-red-400" />
                    ) : (
                        <Icon className="w-5 h-5 text-zinc-300 dark:text-zinc-600" />
                    )}
                </div>
                <div className="flex-1 px-3 min-w-0">
                    <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mb-0.5">
                        {label}
                    </p>
                    <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300 truncate">
                        {value?.name ??
                            (current ? (
                                <a
                                    href={`/storage/${current}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-emerald-600 dark:text-emerald-400 hover:underline"
                                >
                                    عرض الملف الحالي ↗
                                </a>
                            ) : (
                                <span className="text-zinc-300 dark:text-zinc-600">
                                    لا يوجد ملف
                                </span>
                            ))}
                    </p>
                    {value && (
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                            {(value.size / 1024).toFixed(0)} KB
                        </p>
                    )}
                </div>
                <div className="flex flex-col gap-1.5 px-3 flex-shrink-0">
                    <label className="flex items-center gap-1.5 text-[10px] font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap">
                        <UploadCloud className="w-3 h-3" />
                        {value || current ? "تغيير" : "رفع ملف"}
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*,application/pdf"
                            className="hidden"
                            onChange={handleChange}
                        />
                    </label>
                    {canCrop && (
                        <button
                            type="button"
                            onClick={() => setShowCropModal(true)}
                            className="flex items-center justify-center gap-1.5 text-[10px] font-black text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-lg px-2.5 py-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap"
                        >
                            <Scissors className="w-3 h-3" />
                            اقتصاص
                        </button>
                    )}
                    {(value || current) && (
                        <button
                            type="button"
                            onClick={handleDownload}
                            className="flex items-center justify-center gap-1.5 text-[10px] font-black text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-lg px-2.5 py-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors whitespace-nowrap"
                        >
                            <Download className="w-3 h-3" />
                            تنزيل
                        </button>
                    )}
                    {(value || current) && (
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="flex items-center justify-center gap-1 text-[10px] font-bold text-zinc-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg px-2.5 py-1 transition-colors"
                        >
                            <X className="w-3 h-3" /> حذف
                        </button>
                    )}
                </div>
            </div>
            {error && (
                <p className="text-[10px] text-red-500 font-bold px-3 pb-2 mt-1">
                    {error}
                </p>
            )}

            {showCropModal && value && (
                <ImageCropModal
                    file={value}
                    onCancel={() => setShowCropModal(false)}
                    onConfirm={(cropped) => {
                        if (preview) URL.revokeObjectURL(preview);
                        setPreview(URL.createObjectURL(cropped));
                        onChange(cropped);
                        setShowCropModal(false);
                    }}
                />
            )}
        </div>
    );
}

// ─── مكوّن قسم بعنوان ─────────────────────────────────────────────────────────
function Section({
    icon: Icon,
    title,
    children,
}: {
    icon: React.ElementType;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <h3 className="text-[11px] font-black tracking-widest uppercase text-emerald-700 dark:text-emerald-400">
                    {title}
                </h3>
            </div>
            {children}
        </div>
    );
}

// ─── مكوّن حقل إدخال ─────────────────────────────────────────────────────────
function Field({
    label,
    required,
    error,
    children,
    className = "",
}: {
    label: string;
    required?: boolean;
    error?: string;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={className}>
            <label className="block text-[10px] font-black tracking-widest uppercase text-zinc-500 dark:text-zinc-400 mb-2">
                {label}
                {required && (
                    <span className="text-red-500 normal-case tracking-normal">
                        {" "}
                        *
                    </span>
                )}
            </label>
            {children}
            {error && (
                <p className="text-red-500 text-[10px] mt-1.5 font-bold">
                    {error}
                </p>
            )}
        </div>
    );
}

// ─── مكوّن حقل التاريخ مع عرض dd/mm/yyyy ─────────────────────────────────────
function DateField({
    label,
    value,
    onChange,
    error,
    className = "",
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    error?: string;
    className?: string;
}) {
    return (
        <Field label={label} error={error} className={className}>
            <div className="relative">
                <input
                    type="date"
                    value={value || ""} // لضمان عدم حدوث مشاكل إذا كانت القيمة undefined
                    onChange={(e) => onChange(e.target.value)}
                    className={
                        inputCls +
                        empty(value) +
                        " text-transparent dark:text-transparent caret-transparent cursor-pointer [&::-webkit-datetime-edit]:text-transparent [&::-webkit-calendar-picker-indicator]:opacity-100"
                    }
                    style={emptyStyle(value)}
                    dir="ltr"
                />
                <span className="absolute inset-y-0 left-4 flex items-center text-sm font-bold text-zinc-900 dark:text-zinc-100 pointer-events-none select-none">
                    {value ? (
                        toDisplay(value)
                    ) : (
                        <span className="text-zinc-300 dark:text-zinc-600 font-normal text-xs">
                            DD / MM / YYYY
                        </span>
                    )}
                </span>
            </div>
        </Field>
    );
}

const inputCls =
    "w-full px-4 py-2.5 bg-white dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 focus:border-emerald-500 dark:focus:border-emerald-400 rounded-xl text-sm font-bold text-zinc-900 dark:text-zinc-100 focus:outline-none transition-colors placeholder:text-zinc-300 dark:placeholder:text-zinc-600 focus:ring-2 focus:ring-emerald-500/10 dark:focus:ring-emerald-400/10";

// ─── لو القيمة فاضية الحقل يبقى أحمر ─────────────────────────────────────────
// بنستخدم كلاس عادي (is-empty) وستايله مكتوب CSS صريح تحت، عشان ميعتمدش على إعدادات Tailwind
const empty = (v: unknown) =>
    v === null || v === undefined || (typeof v === "string" && v.trim() === "")
        ? " is-empty"
        : "";

// ستايل مباشر على الحقل (inline) — أقوى من أي كلاس ومش بيعتمد على الـ build
const emptyStyle = (v: unknown): React.CSSProperties =>
    v === null || v === undefined || (typeof v === "string" && v.trim() === "")
        ? {
              borderColor: "#ef4444",
              backgroundColor: "#fef2f2",
              boxShadow: "0 0 0 1px #fecaca",
          }
        : {};

const emptyCss = `
.is-empty { border-color: #f87171 !important; background-color: #fef2f2 !important; }
.is-empty:focus { border-color: #ef4444 !important; box-shadow: 0 0 0 3px rgba(239,68,68,.2) !important; }
.dark .is-empty { background-color: rgba(127,29,29,.2) !important; border-color: #ef4444 !important; }
`;

// ─── الصفحة الرئيسية ──────────────────────────────────────────────────────────
export default function Edit({
    customer,
    current_delegate_id,
    delegates,
    dues = [],
}: EditProps) {
    const { data, setData, post, processing, errors } = useForm<FormState>({
        _method: "put",
        name_ar: customer.name_ar || "",
        name_en: customer.name_en || "",
        gender: customer.gender || "",
        birth_date: customer.birth_date
            ? customer.birth_date.split("T")[0]
            : "",
        nationality: customer.nationality || "",
        due_ids: customer.dues ? customer.dues.map((d) => d.id) : [], // جلب الاستحقاقات المرتبطة حالياً
        marital_status: customer.marital_status || "",
        phone: customer.phone || "",
        whatsapp: customer.whatsapp || "",
        governorate: matchGovernorate(customer.governorate),
        address: customer.address || "",
        passport_number: customer.passport_number || "",
        passport_issue_date: customer.passport_issue_date
            ? customer.passport_issue_date.split("T")[0]
            : "",
        passport_expiry_date: customer.passport_expiry_date
            ? customer.passport_expiry_date.split("T")[0]
            : "",
        passport_issue_place: customer.passport_issue_place || "",
        mrz: customer.mrz || "",
        national_id: customer.national_id || "",
        visa_number: customer.visa_number || "",
        // e_number: customer.e_number || "",
        // medical_status: customer.medical_status || "booked",
        // medical_token: customer.medical_token || "",
        // lab_status: customer.lab_status || "booked",
        // enet_status: customer.enet_status || "not_booked",
        notes: customer.notes || "",
        delegate_id: current_delegate_id || "",
        passport_image: null,
        personal_image: null,
        national_id_image: null,
        job_proof_image: null,
    });

    const [dueSearch, setDueSearch] = useState("");
    const [isDueDropdownOpen, setIsDueDropdownOpen] = useState(false);

    // ─── حالة استخراج بيانات الجواز عبر الذكاء الاصطناعي ─────────────────────
    const [extracting, setExtracting] = useState(false);
    const [extractError, setExtractError] = useState<string | null>(null);

    const extractPassportData = async (file: File) => {
        setExtracting(true);
        setExtractError(null);

        try {
            const formData = new FormData();
            formData.append("passport_image", file);

            const xsrfToken = decodeURIComponent(
                document.cookie
                    .split("; ")
                    .find((row) => row.startsWith("XSRF-TOKEN="))
                    ?.split("=")[1] || "",
            );

            const res = await fetch(
                // @ts-ignore
                route("customers.extract-passport"),
                {
                    method: "POST",
                    headers: {
                        "X-XSRF-TOKEN": xsrfToken, // التعديل الجوهري لحل خطأ 419
                        Accept: "application/json",
                    },
                    body: formData,
                },
            );

            const json = await res.json();

            if (!res.ok) {
                setExtractError(json.error || "فشل استخراج بيانات الجواز");
                return;
            }

            const d: ExtractedPassportData = json.data ?? {};

            setData((prev) => ({
                ...prev,
                name_ar: d.name_ar || prev.name_ar,
                name_en: d.name_en || prev.name_en,
                gender: (d.gender as "male" | "female" | "") || prev.gender,
                birth_date: d.birth_date || prev.birth_date,
                nationality: d.nationality || prev.nationality,
                passport_number: d.passport_number || prev.passport_number,
                passport_issue_date:
                    d.passport_issue_date || prev.passport_issue_date,
                passport_expiry_date:
                    d.passport_expiry_date || prev.passport_expiry_date,
                passport_issue_place:
                    d.passport_issue_place || prev.passport_issue_place,
                address: d.address || prev.address,
                governorate:
                    matchGovernorate(d.governorate) || prev.governorate,
                national_id: d.national_id || prev.national_id,
                mrz: d.mrz || prev.mrz,
            }));
        } catch (err) {
            setExtractError("حدث خطأ أثناء الاتصال بخدمة الاستخراج");
        } finally {
            setExtracting(false);
        }
    };

    // ─── استخراج البيانات من الجواز الموجود بالفعل على السيرفر (بدون رفع) ───
    const extractFromExistingPassport = async () => {
        if (!customer.passport_image) return;
        setExtracting(true);
        setExtractError(null);

        try {
            const imgRes = await fetch(`/storage/${customer.passport_image}`);
            if (!imgRes.ok) throw new Error("تعذر تحميل صورة الجواز الحالية");

            const blob = await imgRes.blob();

            if (!blob.type.startsWith("image/")) {
                setExtractError(
                    "ملف الجواز الحالي ليس صورة (مثلاً PDF) ولا يمكن استخراجه",
                );
                setExtracting(false);
                return;
            }

            const fileName =
                customer.passport_image.split("/").pop() || "passport.jpg";
            const file = new File([blob], fileName, { type: blob.type });

            // نستخدم نفس دالة الاستخراج الأصلية (بتعمل setExtracting(false) في الـ finally)
            await extractPassportData(file);
        } catch (err) {
            setExtractError("فشل تحميل صورة الجواز الحالية");
            setExtracting(false);
        }
    };

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        // @ts-ignore
        post(route("customers.update", customer.id));
    };

    return (
        <>
            <Head title={`تعديل بيانات - ${customer.name_ar}`} />
            <style>{emptyCss}</style>

            <div className="max-w-7xl mx-auto pb-16 px-4" dir="rtl">
                {/* ── الهيدر ── */}
                <div className="flex items-center justify-between mb-8 pt-2">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 text-[10px] font-black tracking-widest uppercase mb-2">
                            <span>لوحة التحكم</span>
                            <span>›</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                                تعديل ملف العميل
                            </span>
                        </div>
                        <h1 className="text-2xl font-black text-zinc-900 dark:text-zinc-50 tracking-tight">
                            تعديل ملف:{" "}
                            <span className="font-medium text-zinc-400 dark:text-zinc-500">
                                {customer.name_ar}
                            </span>
                        </h1>
                        <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">
                            عدّل البيانات واضغط حفظ — التغييرات تُطبّق فوراً
                        </p>
                    </div>
                    <Link
                        // @ts-ignore
                        href={route("customers.index")}
                        className="text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 transition-colors border border-zinc-200 dark:border-zinc-700 px-4 py-2 rounded-xl hover:border-zinc-300 dark:hover:border-zinc-500 bg-white dark:bg-zinc-800/50"
                    >
                        إلغاء والعودة
                    </Link>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="flex gap-6 items-start">
                        {/* ▶ العمود الأيمن */}
                        <div className="flex-1 min-w-0 space-y-6">
                            {/* البيانات الشخصية */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7 space-y-6">
                                <Section
                                    icon={UserCog}
                                    title="البيانات الشخصية الأساسية"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                        <Field
                                            label="الاسم الكامل بالعربية"
                                            required
                                            error={errors.name_ar}
                                            className="md:col-span-1"
                                        >
                                            <input
                                                type="text"
                                                value={data.name_ar}
                                                onChange={(e) =>
                                                    setData(
                                                        "name_ar",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    empty(data.name_ar)
                                                }
                                                style={emptyStyle(data.name_ar)}
                                                placeholder="الاسم الرباعي كما في المستندات..."
                                            />
                                        </Field>

                                        <Field
                                            label="الاسم بالإنجليزية"
                                            className="md:col-span-2"
                                        >
                                            <input
                                                type="text"
                                                value={data.name_en}
                                                onChange={(e) =>
                                                    setData(
                                                        "name_en",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left" +
                                                    empty(data.name_en)
                                                }
                                                style={emptyStyle(data.name_en)}
                                                dir="ltr"
                                                placeholder="Full name as in passport..."
                                            />
                                        </Field>

                                        <Field label="الجنس">
                                            <select
                                                value={data.gender}
                                                onChange={(e) =>
                                                    setData(
                                                        "gender",
                                                        e.target.value as
                                                            | "male"
                                                            | "female"
                                                            | "",
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-center" +
                                                    empty(data.gender)
                                                }
                                                style={emptyStyle(data.gender)}
                                            >
                                                <option value="">
                                                    اختر الجنس
                                                </option>
                                                <option value="male">
                                                    ذكر
                                                </option>
                                                <option value="female">
                                                    أنثى
                                                </option>
                                            </select>
                                        </Field>

                                        <DateField
                                            label="تاريخ الميلاد"
                                            value={data.birth_date}
                                            onChange={(v) =>
                                                setData("birth_date", v)
                                            }
                                        />

                                        <Field label="الجنسية">
                                            <input
                                                type="text"
                                                value={data.nationality}
                                                onChange={(e) =>
                                                    setData(
                                                        "nationality",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    empty(data.nationality)
                                                }
                                                style={emptyStyle(
                                                    data.nationality,
                                                )}
                                                placeholder="مثال: مصري، يمني..."
                                            />
                                        </Field>

                                        <Field label="الحالة الاجتماعية">
                                            <select
                                                value={data.marital_status}
                                                onChange={(e) =>
                                                    setData(
                                                        "marital_status",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-center" +
                                                    empty(data.marital_status)
                                                }
                                                style={emptyStyle(
                                                    data.marital_status,
                                                )}
                                            >
                                                <option value="">
                                                    اختر الحالة
                                                </option>
                                                <option value="single">
                                                    أعزب / عزباء
                                                </option>
                                                <option value="married">
                                                    متزوج / متزوجة
                                                </option>
                                                <option value="divorced">
                                                    مطلق / مطلقة
                                                </option>
                                                <option value="widowed">
                                                    أرمل / أرملة
                                                </option>
                                            </select>
                                        </Field>
                                    </div>
                                </Section>
                            </div>

                            {/* الاتصال والعنوان */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7 space-y-6">
                                <Section
                                    icon={MapPin}
                                    title="الاتصال ومقر السكن"
                                >
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                                        <Field
                                            label="رقم الهاتف"
                                            error={errors.phone}
                                        >
                                            <input
                                                type="text"
                                                value={data.phone}
                                                onChange={(e) =>
                                                    setData(
                                                        "phone",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left" +
                                                    empty(data.phone)
                                                }
                                                style={emptyStyle(data.phone)}
                                                dir="ltr"
                                                placeholder="05xxxxxxxx"
                                            />
                                        </Field>

                                        <Field
                                            label="رقم الواتساب"
                                            error={errors.whatsapp}
                                        >
                                            <input
                                                type="text"
                                                value={data.whatsapp}
                                                onChange={(e) =>
                                                    setData(
                                                        "whatsapp",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left" +
                                                    empty(data.whatsapp)
                                                }
                                                style={emptyStyle(
                                                    data.whatsapp,
                                                )}
                                                dir="ltr"
                                                placeholder="05xxxxxxxx"
                                            />
                                        </Field>

                                        <Field label="المحافظة">
                                            <select
                                                value={data.governorate}
                                                onChange={(e) =>
                                                    setData(
                                                        "governorate",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-center" +
                                                    empty(data.governorate)
                                                }
                                                style={emptyStyle(
                                                    data.governorate,
                                                )}
                                            >
                                                <option value="">
                                                    اختر المحافظة
                                                </option>
                                                {/* لو القيمة الحالية (مثلاً من استخراج الجواز) مش في القائمة نعرضها برضه */}
                                                {data.governorate &&
                                                    !GOVERNORATES.includes(
                                                        data.governorate,
                                                    ) && (
                                                        <option
                                                            value={
                                                                data.governorate
                                                            }
                                                        >
                                                            {data.governorate}
                                                        </option>
                                                    )}
                                                {GOVERNORATES.map((g) => (
                                                    <option key={g} value={g}>
                                                        {g}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>
                                        <Field
                                            label="المندوب المسؤول"
                                            error={errors.delegate_id}
                                        >
                                            <select
                                                value={data.delegate_id}
                                                onChange={(e) =>
                                                    setData(
                                                        "delegate_id",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-center" +
                                                    empty(data.delegate_id)
                                                }
                                                style={emptyStyle(
                                                    data.delegate_id,
                                                )}
                                            >
                                                <option value="">
                                                    -- بدون مندوب --
                                                </option>
                                                {delegates.map((d) => (
                                                    <option
                                                        key={d.id}
                                                        value={d.id}
                                                    >
                                                        {d.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </Field>

                                        <Field
                                            label="العنوان بالتفصيل"
                                            className="md:col-span-2"
                                        >
                                            <input
                                                type="text"
                                                value={data.address}
                                                onChange={(e) =>
                                                    setData(
                                                        "address",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    empty(data.address)
                                                }
                                                style={emptyStyle(data.address)}
                                                placeholder="المدينة، الشارع..."
                                            />
                                        </Field>
                                    </div>
                                </Section>
                            </div>
                            {/* ── قسم الاستحقاقات المالية المرتبطة (بحث واختيار متعدد) ── */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7 space-y-6">
                                <Section
                                    icon={CreditCard}
                                    title="الاستحقاقات المالية المرتبطة"
                                >
                                    <div className="space-y-3 relative">
                                        <label className="block text-[10px] font-black tracking-widest uppercase text-zinc-500 dark:text-zinc-400 mb-1">
                                            ابحث واختر الاستحقاقات الخاصة بهذا
                                            العميل
                                        </label>

                                        {/* حقل البحث وإظهار القائمة */}
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={dueSearch}
                                                onChange={(e) => {
                                                    setDueSearch(
                                                        e.target.value,
                                                    );
                                                    setIsDueDropdownOpen(true);
                                                }}
                                                onFocus={() =>
                                                    setIsDueDropdownOpen(true)
                                                }
                                                placeholder="ابحث باسم الاستحقاق..."
                                                className={inputCls}
                                            />

                                            {/* القائمة المنسدلة للنتائج المفلترة */}
                                            {isDueDropdownOpen && (
                                                <>
                                                    <div
                                                        className="fixed inset-0 z-10"
                                                        onClick={() =>
                                                            setIsDueDropdownOpen(
                                                                false,
                                                            )
                                                        }
                                                    />

                                                    <div className="absolute z-20 inset-x-0 mt-2 max-h-60 overflow-y-auto bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-xl p-2 space-y-1">
                                                        {dues
                                                            .filter((due) =>
                                                                due.name
                                                                    .toLowerCase()
                                                                    .includes(
                                                                        dueSearch.toLowerCase(),
                                                                    ),
                                                            )
                                                            .map((due) => {
                                                                const isSelected =
                                                                    data.due_ids.includes(
                                                                        due.id,
                                                                    );
                                                                return (
                                                                    <div
                                                                        key={
                                                                            due.id
                                                                        }
                                                                        onClick={() => {
                                                                            const updated =
                                                                                isSelected
                                                                                    ? data.due_ids.filter(
                                                                                          (
                                                                                              id,
                                                                                          ) =>
                                                                                              id !==
                                                                                              due.id,
                                                                                      )
                                                                                    : [
                                                                                          ...data.due_ids,
                                                                                          due.id,
                                                                                      ];
                                                                            setData(
                                                                                "due_ids",
                                                                                updated,
                                                                            );
                                                                        }}
                                                                        className={`cursor-pointer px-4 py-2.5 rounded-xl transition-all flex items-center justify-between text-xs font-bold ${
                                                                            isSelected
                                                                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                                                                                : "hover:bg-zinc-100 dark:hover:bg-zinc-700/50 text-zinc-700 dark:text-zinc-300"
                                                                        }`}
                                                                    >
                                                                        <div className="flex items-center gap-2">
                                                                            <span>
                                                                                {
                                                                                    due.name
                                                                                }
                                                                            </span>
                                                                            <span
                                                                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${Number(due.amount) < 0 ? "bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400" : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"}`}
                                                                            >
                                                                                {
                                                                                    due.amount
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        {isSelected && (
                                                                            <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs">
                                                                                ✓
                                                                                مختار
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })}

                                                        {dues.filter((due) =>
                                                            due.name
                                                                .toLowerCase()
                                                                .includes(
                                                                    dueSearch.toLowerCase(),
                                                                ),
                                                        ).length === 0 && (
                                                            <div className="p-3 text-center text-xs text-zinc-400 dark:text-zinc-500">
                                                                لا توجد نتائج
                                                                مطابقة للبحث
                                                            </div>
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </div>

                                        {/* عرض الاستحقاقات المختارة كـ Badges */}
                                        {data.due_ids.length > 0 && (
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                {data.due_ids.map((id) => {
                                                    const due = dues.find(
                                                        (d) => d.id === id,
                                                    );
                                                    if (!due) return null;
                                                    return (
                                                        <span
                                                            key={id}
                                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                                        >
                                                            {due.name} (
                                                            {due.amount})
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setData(
                                                                        "due_ids",
                                                                        data.due_ids.filter(
                                                                            (
                                                                                item,
                                                                            ) =>
                                                                                item !==
                                                                                id,
                                                                        ),
                                                                    )
                                                                }
                                                                className="hover:text-red-500 font-black ml-0.5"
                                                            >
                                                                ×
                                                            </button>
                                                        </span>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {dues.length === 0 && (
                                            <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">
                                                لا توجد استحقاقات معرفة حالياً.
                                            </p>
                                        )}

                                        {errors.due_ids && (
                                            <p className="text-red-500 text-[10px] mt-1.5 font-bold">
                                                {errors.due_ids}
                                            </p>
                                        )}
                                    </div>
                                </Section>
                            </div>

                            {/* الجواز والوثائق */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7 space-y-6">
                                <Section
                                    icon={CreditCard}
                                    title="وثائق السفر والهوية الوطنية"
                                >
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                                        <Field
                                            label="رقم جواز السفر"
                                            error={errors.passport_number}
                                        >
                                            <input
                                                type="text"
                                                value={data.passport_number}
                                                onChange={(e) =>
                                                    setData(
                                                        "passport_number",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left uppercase tracking-widest font-mono" +
                                                    empty(data.passport_number)
                                                }
                                                style={emptyStyle(
                                                    data.passport_number,
                                                )}
                                                dir="ltr"
                                                placeholder="N00000000"
                                            />
                                        </Field>

                                        <DateField
                                            label="تاريخ إصدار الجواز"
                                            value={data.passport_issue_date}
                                            onChange={(v) =>
                                                setData(
                                                    "passport_issue_date",
                                                    v,
                                                )
                                            }
                                        />

                                        <DateField
                                            label="تاريخ انتهاء الجواز"
                                            value={data.passport_expiry_date}
                                            onChange={(v) =>
                                                setData(
                                                    "passport_expiry_date",
                                                    v,
                                                )
                                            }
                                            error={errors.passport_expiry_date}
                                        />

                                        <Field label="مكان إصدار الجواز">
                                            <input
                                                type="text"
                                                value={
                                                    data.passport_issue_place
                                                }
                                                onChange={(e) =>
                                                    setData(
                                                        "passport_issue_place",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    empty(
                                                        data.passport_issue_place,
                                                    )
                                                }
                                                style={emptyStyle(
                                                    data.passport_issue_place,
                                                )}
                                                placeholder="القاهرة..."
                                            />
                                        </Field>

                                        <Field
                                            label="الرقم القومي / الهوية"
                                            error={errors.national_id}
                                        >
                                            <input
                                                type="text"
                                                value={data.national_id}
                                                onChange={(e) =>
                                                    setData(
                                                        "national_id",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left tracking-widest font-mono" +
                                                    empty(data.national_id)
                                                }
                                                style={emptyStyle(
                                                    data.national_id,
                                                )}
                                                dir="ltr"
                                            />
                                        </Field>

                                        <Field
                                            label="المنطقة المقروءة آلياً (MRZ)"
                                            className="md:col-span-3"
                                        >
                                            <textarea
                                                rows={2}
                                                value={data.mrz}
                                                onChange={(e) =>
                                                    setData(
                                                        "mrz",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " font-mono tracking-widest text-left resize-none" +
                                                    empty(data.mrz)
                                                }
                                                style={emptyStyle(data.mrz)}
                                                dir="ltr"
                                                placeholder="P<YEM<<..."
                                            />
                                        </Field>
                                    </div>
                                </Section>
                            </div>

                            {/* التأشيرة */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7 space-y-6">
                                <Section icon={Plane} title="بيانات التأشيرة">
                                    <div className="grid grid-cols-2 gap-5">
                                        <Field label="رقم التأشيرة (Visa Number)">
                                            <input
                                                type="text"
                                                value={data.visa_number}
                                                onChange={(e) =>
                                                    setData(
                                                        "visa_number",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left font-mono" +
                                                    empty(data.visa_number)
                                                }
                                                style={emptyStyle(
                                                    data.visa_number,
                                                )}
                                                dir="ltr"
                                            />
                                        </Field>
                                        {/* 
                                        <Field label="الرقم الإلكتروني (E-Number)">
                                            <input
                                                type="text"
                                                value={data.e_number}
                                                onChange={(e) =>
                                                    setData(
                                                        "e_number",
                                                        e.target.value,
                                                    )
                                                }
                                                className={
                                                    inputCls +
                                                    " text-left font-mono"
                                                }
                                                dir="ltr"
                                            />
                                        </Field> */}
                                    </div>
                                </Section>
                            </div>

                            {/* الكشف الطبي والمعامل والنت */}
                            {/* <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7 space-y-6">
                                <Section
                                    icon={Stethoscope}
                                    title="الكشف الطبي والمعامل والنت"
                                >
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                        <div className="space-y-3 p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[10px] font-black tracking-widest uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                                    <Stethoscope className="w-3 h-3" />{" "}
                                                    الكشف الطبي
                                                </p>
                                                <StatusBadge
                                                    value={data.medical_status}
                                                    type="medical"
                                                />
                                            </div>
                                            <select
                                                value={data.medical_status}
                                                onChange={(e) =>
                                                    setData(
                                                        "medical_status",
                                                        e.target
                                                            .value as FormState["medical_status"],
                                                    )
                                                }
                                                className={inputCls}
                                            >
                                                <option value="booked">
                                                    محجوز
                                                </option>
                                                <option value="fit">
                                                    لائق
                                                </option>
                                                <option value="unfit">
                                                    غير لائق
                                                </option>
                                            </select>
                                            <div>
                                                <label className="block text-[10px] font-black tracking-widest uppercase text-zinc-400 dark:text-zinc-500 mb-1.5">
                                                    رقم التوكن الطبي
                                                </label>
                                                <input
                                                    type="text"
                                                    value={data.medical_token}
                                                    onChange={(e) =>
                                                        setData(
                                                            "medical_token",
                                                            e.target.value,
                                                        )
                                                    }
                                                    className={
                                                        inputCls +
                                                        " text-left font-mono"
                                                    }
                                                    dir="ltr"
                                                    placeholder="MED-TOKEN..."
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-3 p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[10px] font-black tracking-widest uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                                    <FlaskConical className="w-3 h-3" />{" "}
                                                    نتيجة المعامل
                                                </p>
                                                <StatusBadge
                                                    value={data.lab_status}
                                                    type="lab"
                                                />
                                            </div>
                                            <select
                                                value={data.lab_status}
                                                onChange={(e) =>
                                                    setData(
                                                        "lab_status",
                                                        e.target
                                                            .value as FormState["lab_status"],
                                                    )
                                                }
                                                className={inputCls}
                                            >
                                                <option value="booked">
                                                    محجوز
                                                </option>
                                                <option value="positive">
                                                    إيجابي
                                                </option>
                                                <option value="negative">
                                                    سلبي
                                                </option>
                                            </select>
                                        </div>

                                        <div className="space-y-3 p-4 bg-zinc-50 dark:bg-zinc-800/40 rounded-2xl border border-zinc-100 dark:border-zinc-800">
                                            <div className="flex items-center justify-between">
                                                <p className="text-[10px] font-black tracking-widest uppercase text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                                    <Wifi className="w-3 h-3" />{" "}
                                                    حالة النت (ENET)
                                                </p>
                                                <StatusBadge
                                                    value={data.enet_status}
                                                    type="enet"
                                                />
                                            </div>
                                            <select
                                                value={data.enet_status}
                                                onChange={(e) =>
                                                    setData(
                                                        "enet_status",
                                                        e.target
                                                            .value as FormState["enet_status"],
                                                    )
                                                }
                                                className={inputCls}
                                            >
                                                <option value="not_booked">
                                                    غير محجوز
                                                </option>
                                                <option value="booked">
                                                    محجوز
                                                </option>
                                            </select>
                                        </div>
                                    </div>
                                </Section>
                            </div> */}

                            {/* ملاحظات */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-7">
                                <Field label="ملاحظات إضافية بخصوص العميل">
                                    <textarea
                                        rows={4}
                                        value={data.notes || ""}
                                        onChange={(e) =>
                                            setData("notes", e.target.value)
                                        }
                                        className={
                                            inputCls +
                                            " resize-none" +
                                            empty(data.notes)
                                        }
                                        style={emptyStyle(data.notes)}
                                        placeholder="اكتب أي ملاحظات أو شروط خاصة بالعميل هنا..."
                                    />
                                </Field>
                            </div>
                        </div>

                        {/* ◀ العمود الأيسر */}
                        <div className="w-80 shrink-0 space-y-6 sticky top-6">
                            {/* بطاقة الصور */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-6">
                                <div className="flex items-center gap-3 mb-5 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                                        <FileImage className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                    </div>
                                    <h3 className="text-xs font-black tracking-widest uppercase text-emerald-700 dark:text-emerald-400">
                                        الوثائق والمرفقات
                                    </h3>
                                </div>
                                <div className="space-y-3">
                                    <ImageRow
                                        label="الصورة الشخصية"
                                        current={customer.personal_image}
                                        value={data.personal_image}
                                        onChange={(f) =>
                                            setData("personal_image", f)
                                        }
                                        error={errors.personal_image}
                                        icon={User}
                                    />

                                    <ImageRow
                                        label="صورة جواز السفر"
                                        current={customer.passport_image}
                                        value={data.passport_image}
                                        onChange={(f) => {
                                            setData("passport_image", f);
                                            if (
                                                f &&
                                                f.type.startsWith("image/")
                                            ) {
                                                extractPassportData(f);
                                            }
                                        }}
                                        error={errors.passport_image}
                                        icon={FileImage}
                                    />

                                    {/* زرار استخراج البيانات من الجواز الموجود (من غير رفع) */}
                                    {customer.passport_image &&
                                        !data.passport_image && (
                                            <button
                                                type="button"
                                                onClick={
                                                    extractFromExistingPassport
                                                }
                                                disabled={extracting}
                                                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-black text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-100 dark:border-emerald-800 transition-colors disabled:opacity-50 cursor-pointer"
                                            >
                                                {extracting ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <ScanText className="w-3.5 h-3.5" />
                                                )}
                                                استخراج البيانات من الجواز
                                                الحالي
                                            </button>
                                        )}

                                    {/* حالة استخراج بيانات الجواز */}
                                    {extracting && (
                                        <div className="flex items-center gap-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl px-3 py-2.5">
                                            <svg
                                                className="animate-spin h-4 w-4 shrink-0"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle
                                                    className="opacity-25"
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="4"
                                                />
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                                />
                                            </svg>
                                            جاري استخراج البيانات من الجواز...
                                        </div>
                                    )}
                                    {extractError && (
                                        <div className="flex items-center gap-2.5 text-xs font-bold text-red-500 bg-red-50 dark:bg-red-900/20 rounded-xl px-3 py-2.5">
                                            {extractError}
                                        </div>
                                    )}

                                    <ImageRow
                                        label="بطاقة الهوية الوطنية"
                                        current={customer.national_id_image}
                                        value={data.national_id_image}
                                        onChange={(f) =>
                                            setData("national_id_image", f)
                                        }
                                        error={errors.national_id_image}
                                        icon={CreditCard}
                                    />
                                    <ImageRow
                                        label="إثبات المهنة / العمل"
                                        current={customer.job_proof_image}
                                        value={data.job_proof_image}
                                        onChange={(f) =>
                                            setData("job_proof_image", f)
                                        }
                                        error={errors.job_proof_image}
                                        icon={Briefcase}
                                    />
                                </div>
                            </div>

                            {/* بطاقة الحفظ */}
                            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl shadow-sm p-6 space-y-3.5">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-2xl font-black text-sm transition-all shadow-sm shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
                                >
                                    {processing ? (
                                        <>
                                            <svg
                                                className="animate-spin h-4 w-4 text-white"
                                                fill="none"
                                                viewBox="0 0 24 24"
                                            >
                                                <circle
                                                    className="opacity-25"
                                                    cx="12"
                                                    cy="12"
                                                    r="10"
                                                    stroke="currentColor"
                                                    strokeWidth="4"
                                                />
                                                <path
                                                    className="opacity-75"
                                                    fill="currentColor"
                                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                                />
                                            </svg>
                                            جاري الحفظ...
                                        </>
                                    ) : (
                                        "حفظ التعديلات"
                                    )}
                                </button>

                                <Link
                                    // @ts-ignore
                                    href={route("customers.index")}
                                    className="w-full block text-center px-6 py-3.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 font-bold rounded-2xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all text-sm"
                                >
                                    تراجع والإلغاء
                                </Link>

                                <p className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 leading-relaxed pt-2 border-t border-zinc-100 dark:border-zinc-800">
                                    ✓ سيتم تخزين الملفات المرفقة في الخادم مع
                                    توثيق تاريخ ربط المندوب فوراً.
                                </p>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}

Edit.layout = (page: React.ReactNode) => <AppLayout children={page} />;
