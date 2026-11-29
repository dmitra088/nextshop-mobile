const HTTP_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

export function parseHttpUrl(raw: string | undefined): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  if (!HTTP_PROTOCOLS.has(url.protocol) || !url.hostname) return undefined;
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

export const originOf = (url: string) => new URL(url).origin;

export const joinUrl = (base: string, path: string) => `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

export function withQuery(url: string, query?: URLSearchParams) {
  const search = query?.toString();
  if (!search) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${search}`;
}
