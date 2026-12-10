import { LanguageCode } from "@/types/safarbus";

const AS_WEEKDAYS_FULL = [
  "দেওবাৰ",
  "সোমবাৰ",
  "মঙলবাৰ",
  "বুধবাৰ",
  "বৃহস্পতিবাৰ",
  "শুকুৰবাৰ",
  "শনিবাৰ",
];

const AS_WEEKDAYS_SHORT = ["দেও", "সোম", "মঙল", "বুধ", "বৃহ", "শুকু", "শনি"];

const AS_MONTHS_FULL = [
  "জানুৱাৰী",
  "ফেব্ৰুৱাৰী",
  "মাৰ্চ",
  "এপ্ৰিল",
  "মে’",
  "জুন",
  "জুলাই",
  "আগষ্ট",
  "ছেপ্টেম্বৰ",
  "অক্টোবৰ",
  "নৱেম্বৰ",
  "ডিচেম্বৰ",
];

const AS_MONTHS_SHORT = [
  "জানু",
  "ফেব্ৰু",
  "মাৰ্চ",
  "এপ্ৰিল",
  "মে’",
  "জুন",
  "জুলাই",
  "আগষ্ট",
  "ছেপ্টে",
  "অক্টো",
  "নৱে",
  "ডিচে",
];

const EN_WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function getTodayDateStr(): string {
  const dt = new Date();
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getTomorrowDateStr(): string {
  return addDaysToDateStr(getTodayDateStr(), 1);
}

export function getCalendarWeekdays(lang: LanguageCode = "en"): string[] {
  return lang === "as" ? AS_WEEKDAYS_SHORT : EN_WEEKDAYS_SHORT;
}

export function formatCalendarMonthYear(
  year: number,
  monthIndex: number,
  lang: LanguageCode = "en"
): string {
  if (lang === "as") {
    const mName = AS_MONTHS_FULL[monthIndex] || "";
    return `${mName} ${year}`;
  }
  return new Date(year, monthIndex, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function formatShortDate(
  dateStr: string,
  lang: LanguageCode = "en"
): string {
  if (!dateStr) return lang === "as" ? "তাৰিখ বাছনি কৰক" : "Select date";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  if (lang === "as") {
    return `${AS_WEEKDAYS_SHORT[dt.getDay()]}, ${dt.getDate()} ${AS_MONTHS_SHORT[dt.getMonth()]}`;
  }
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatFullTicketDate(
  dateStr: string,
  lang: LanguageCode = "en"
): string {
  if (!dateStr) return lang === "as" ? "তাৰিখ বাছনি কৰক" : "Select date";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  if (lang === "as") {
    return `${AS_WEEKDAYS_FULL[dt.getDay()]}, ${dt.getDate()} ${AS_MONTHS_FULL[dt.getMonth()]}, ${dt.getFullYear()}`;
  }
  const weekday = dt.toLocaleDateString("en-US", { weekday: "short" });
  const day = dt.getDate();
  const month = dt.toLocaleDateString("en-US", { month: "short" });
  const year = dt.getFullYear();
  return `${weekday}, ${day} ${month}, ${year}`;
}

export function formatCompactDayMonth(
  dateStr: string,
  lang: LanguageCode = "en"
): string {
  if (!dateStr) return lang === "as" ? "তাৰিখ" : "Date";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  if (lang === "as") {
    return `${dt.getDate()} ${AS_MONTHS_SHORT[dt.getMonth()]}`;
  }
  const month = dt.toLocaleDateString("en-US", { month: "short" });
  return `${month} ${dt.getDate()}`;
}

export function formatDayMonthComma(
  dateStr: string,
  lang: LanguageCode = "en"
): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  if (lang === "as") {
    return `${AS_WEEKDAYS_SHORT[dt.getDay()]}, ${dt.getDate()} ${AS_MONTHS_SHORT[dt.getMonth()]}`;
  }
  const weekday = dt.toLocaleDateString("en-US", { weekday: "short" });
  const day = dt.getDate();
  const month = dt.toLocaleDateString("en-US", { month: "short" });
  return `${weekday}, ${day} ${month}`;
}

export function addDaysToDateStr(dateStr: string, delta: number): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + delta);
  const yyyy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isValidEmail(email: string): boolean {
  if (!email.trim()) return true; // optional when empty
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizeIndianPhone(raw: string): string {
  return raw.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
}

export function isValidIndianPhone(raw: string): boolean {
  const digits = normalizeIndianPhone(raw);
  return digits.length === 10;
}
