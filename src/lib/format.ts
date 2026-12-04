const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const count = new Intl.NumberFormat("en-US");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function dateParts(iso: string) {
  const date = new Date(iso);
  return {
    day: date.getUTCDate(),
    month: MONTHS[date.getUTCMonth()] ?? "",
    year: date.getUTCFullYear(),
    weekday: WEEKDAYS[date.getUTCDay()] ?? "",
  };
}

export const money = (amount: number) => currency.format(amount);

export const fmtCount = (n: number) => count.format(n);

export function fmtShort(iso: string) {
  const { day, month } = dateParts(iso);
  return `${day} ${month}`;
}

export function fmtDate(iso: string) {
  const { day, month, year } = dateParts(iso);
  return `${day} ${month} ${year}`;
}

export function fmtWeekday(iso: string) {
  const { weekday, day, month } = dateParts(iso);
  return `${weekday} ${day} ${month}`;
}

export function stars(rating: number) {
  const filled = Math.min(5, Math.max(0, Math.round(rating)));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

export const shortName = (name: string) => name.split(",")[0] ?? name;

export const roundMoney = (amount: number) => Math.round(amount * 100) / 100;

export const fromCents = (cents: number) => cents / 100;

export const toCents = (amount: number) => Math.round(amount * 100);

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const localToday = (now: Date = new Date()) =>
  new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

export const pluralize = (n: number, singular: string, plural = `${singular}s`) =>
  `${fmtCount(n)} ${n === 1 ? singular : plural}`;
