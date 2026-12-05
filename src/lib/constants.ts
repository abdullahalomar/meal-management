// Meal weights: breakfast counts as half, lunch and dinner as one each (2.5 per day)
export const MEAL_WEIGHT = {
  breakfast: 0.5,
  lunch: 1,
  dinner: 1,
} as const;

export const DEFAULT_BILL_NAMES = {
  en: ["House rent", "Helping hand (maid)", "Garbage bill", "Electricity bill", "Gas bill", "Internet bill"],
  bn: ["বাসা ভাড়া", "হেল্পিং হ্যান্ড (বুয়া)", "ময়লার বিল", "বিদ্যুৎ বিল", "গ্যাস বিল", "ইন্টারনেট বিল"],
};

export function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const days = new Date(y, m, 0).getDate();
  return {
    start: `${month}-01`,
    end: `${month}-${String(days).padStart(2, "0")}`,
    days,
  };
}

export function isMonth(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}$/.test(value);
}

export function isDate(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export type Lang = "en" | "bn";
export const LANG_COOKIE = "mm_lang";
export const isLang = (v: unknown): v is Lang => v === "en" || v === "bn";

const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

// Digits in the reader's script: Bangla numerals for "bn", unchanged for "en"
export function digits(value: string | number, lang: Lang) {
  return lang === "bn" ? String(value).replace(/\d/g, (d) => bnDigits[Number(d)]) : String(value);
}

export function formatTaka(value: number, lang: Lang) {
  const sign = value < 0 ? "-" : "";
  const formatted = Math.abs(value).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${sign}৳${digits(formatted, lang)}`;
}

export function formatNum(value: number, lang: Lang, maxDigits = 2) {
  return digits(value.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: maxDigits }), lang);
}

const monthNames = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  bn: [
    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
  ],
};

export function monthLabel(month: string, lang: Lang) {
  const [y, m] = month.split("-").map(Number);
  return `${monthNames[lang][m - 1]} ${digits(y, lang)}`;
}
