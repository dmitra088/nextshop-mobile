export const SESSION_COOKIE_NAME = "better-auth.session_token";

export type HeaderReader = {
  get(name: string): string | null;
  getSetCookie?: () => string[];
};

export type SetCookie = { name: string; value: string; maxAge?: number; expires?: number };

export type SessionCookie = { kind: "set"; pair: string } | { kind: "cleared" } | { kind: "absent" };

export function splitSetCookieHeader(header: string): string[] {
  const cookies: string[] = [];
  let start = 0;
  let index = 0;
  while (index < header.length) {
    if (header[index] === ",") {
      let next = index + 1;
      while (header[next] === " ") next += 1;
      let scan = next;
      while (scan < header.length && header[scan] !== "=" && header[scan] !== ";" && header[scan] !== ",") scan += 1;
      if (scan > next && header[scan] === "=") {
        const part = header.slice(start, index).trim();
        if (part) cookies.push(part);
        start = next;
        index = next;
        continue;
      }
    }
    index += 1;
  }
  const last = header.slice(start).trim();
  if (last) cookies.push(last);
  return cookies;
}

export function setCookieLines(headers: HeaderReader): string[] {
  const lines = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  if (lines.length > 0) return lines;
  return splitSetCookieHeader(headers.get("set-cookie") ?? "");
}

export function parseSetCookie(line: string): SetCookie | undefined {
  const [pair = "", ...attributes] = line.split(";");
  const separator = pair.indexOf("=");
  if (separator <= 0) return undefined;
  const cookie: SetCookie = { name: pair.slice(0, separator).trim(), value: pair.slice(separator + 1).trim() };
  if (!cookie.name) return undefined;
  for (const attribute of attributes) {
    const equals = attribute.indexOf("=");
    const key = (equals === -1 ? attribute : attribute.slice(0, equals)).trim().toLowerCase();
    const value = equals === -1 ? "" : attribute.slice(equals + 1).trim();
    if (key === "max-age" && /^-?\d+$/.test(value)) cookie.maxAge = Number.parseInt(value, 10);
    if (key === "expires") {
      const time = Date.parse(value);
      if (Number.isFinite(time)) cookie.expires = time;
    }
  }
  return cookie;
}

export const isSessionCookieName = (name: string) => name.endsWith(SESSION_COOKIE_NAME);

const unquoted = (value: string) =>
  value.length >= 2 && value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1) : value;

export function isExpired(cookie: SetCookie, now: number) {
  if (unquoted(cookie.value) === "") return true;
  if (cookie.maxAge !== undefined) return cookie.maxAge <= 0;
  return cookie.expires !== undefined && cookie.expires <= now;
}

export function readSessionCookie(headers: HeaderReader, now = Date.now()): SessionCookie {
  const cookies = setCookieLines(headers)
    .map(parseSetCookie)
    .filter((cookie): cookie is SetCookie => cookie !== undefined && isSessionCookieName(cookie.name));
  const latest = cookies[cookies.length - 1];
  if (!latest) return { kind: "absent" };
  if (isExpired(latest, now)) return { kind: "cleared" };
  return { kind: "set", pair: `${latest.name}=${latest.value}` };
}
