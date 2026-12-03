const CARD_DIGITS = 19;
const EXPIRY_DIGITS = 4;
const CVC_DIGITS = 4;

export const CARD_NUMBER_LENGTH = CARD_DIGITS + Math.floor((CARD_DIGITS - 1) / 4);
export const EXPIRY_LENGTH = "MM / YY".length;
export const CVC_LENGTH = CVC_DIGITS;

const digitsOf = (value: string) => value.replace(/\D/g, "");

export const formatCardNumber = (value: string) =>
  digitsOf(value)
    .slice(0, CARD_DIGITS)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

export function formatExpiry(value: string) {
  const typed = digitsOf(value);
  const digits = (/^[2-9]/.test(typed) ? `0${typed}` : typed).slice(0, EXPIRY_DIGITS);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

export const formatCvc = (value: string) => digitsOf(value).slice(0, CVC_DIGITS);
