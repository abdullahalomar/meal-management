// Meal weights: breakfast counts as half, lunch and dinner as one each (2.5 per day)
export const MEAL_WEIGHT = {
  breakfast: 0.5,
  lunch: 1,
  dinner: 1,
} as const;

export const DEFAULT_BILL_NAMES = [
  "বাসা ভাড়া",
  "হেল্পিং হ্যান্ড (বুয়া)",
  "ময়লার বিল",
  "বিদ্যুৎ বিল",
  "গ্যাস বিল",
  "ইন্টারনেট বিল",
];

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

const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBn(value: string | number) {
  return String(value).replace(/\d/g, (d) => bnDigits[Number(d)]);
}

export function formatTaka(value: number) {
  const sign = value < 0 ? "-" : "";
  const formatted = Math.abs(value).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${sign}৳${toBn(formatted)}`;
}

export function formatNum(value: number, digits = 2) {
  return toBn(
    value.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: digits })
  );
}

const bnMonths = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return `${bnMonths[m - 1]} ${toBn(y)}`;
}
