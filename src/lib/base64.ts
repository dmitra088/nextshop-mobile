const BASE64_URL = /^[A-Za-z0-9_-]*$/;

function utf8ToBinary(text: string) {
  return encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_match, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16))
  );
}

function binaryToUtf8(binary: string) {
  let escaped = "";
  for (const char of binary) escaped += `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`;
  return decodeURIComponent(escaped);
}

export const encodeBase64Url = (text: string) =>
  btoa(utf8ToBinary(text)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function decodeBase64Url(value: string): string | undefined {
  if (!BASE64_URL.test(value)) return undefined;
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  try {
    return binaryToUtf8(atob(padded));
  } catch {
    return undefined;
  }
}
