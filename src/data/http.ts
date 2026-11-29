import { z } from "zod";

import { config } from "@/data/config";
import { AppError, reportUnauthorized, type AppErrorKind } from "@/data/errors";
import { originOf, withQuery } from "@/lib/url";

export const DEFAULT_TIMEOUT_MS = 15_000;

export type HttpMethod = "GET" | "POST";

export type RequestOptions<T> = {
  url: string;
  method?: HttpMethod;
  query?: URLSearchParams;
  body?: unknown;
  token?: string;
  origin?: string;
  schema: z.ZodType<T>;
  timeoutMs?: number;
  signal?: AbortSignal;
};

export type HttpResponse<T> = { data: T; status: number; headers: Headers };

const serviceEnvelope = z.object({ error: z.object({ code: z.string().min(1), message: z.string().optional() }) });

const authEnvelope = z.object({ code: z.string().min(1), message: z.string().optional() });

const messageEnvelope = z.object({ message: z.string() });

type ErrorDetails = { code?: string; detail?: string };

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  if (text === "") return { ok: true, value: undefined };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

function errorDetails(text: string): ErrorDetails {
  const parsed = parseJson(text);
  if (!parsed.ok) return {};
  const service = serviceEnvelope.safeParse(parsed.value);
  if (service.success) return { code: service.data.error.code, detail: service.data.error.message };
  const auth = authEnvelope.safeParse(parsed.value);
  if (auth.success) return { code: auth.data.code, detail: auth.data.message };
  const message = messageEnvelope.safeParse(parsed.value);
  return message.success ? { detail: message.data.message } : {};
}

function kindForStatus(status: number): AppErrorKind {
  if (status === 400 || status === 422) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 404) return "not_found";
  if (status === 408) return "timeout";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "unavailable";
  return "unknown";
}

function requestHeaders(method: HttpMethod, hasBody: boolean, token: string | undefined, origin: () => string) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (hasBody) headers["Content-Type"] = "application/json";
  if (token) {
    headers.Cookie = token;
    if (method !== "GET") headers.Origin = origin();
  }
  return headers;
}

function schemaMismatch(url: string, status: number, error: z.ZodError) {
  if (__DEV__) {
    const paths = error.issues.map((issue) => issue.path.map(String).join(".") || "(root)");
    console.warn(
      `${url} answered ${status} with a body that doesn't match its schema at ${paths.slice(0, 5).join(", ")}.`
    );
  }
  return new AppError("unavailable", { status, detail: "The response didn't match its schema." });
}

export async function request<T>(options: RequestOptions<T>): Promise<HttpResponse<T>> {
  const { url, method = "GET", query, body, token, schema, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = options;
  if (signal?.aborted) throw new AppError("cancelled");

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener("abort", forwardAbort);

  let response: Response;
  let text: string;
  try {
    response = await fetch(withQuery(url, query), {
      method,
      headers: requestHeaders(method, body !== undefined, token, () => options.origin ?? originOf(config.webUrl)),
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "omit",
      signal: controller.signal,
    });
    text = await response.text();
  } catch (error) {
    if (timedOut) throw new AppError("timeout", { cause: error });
    if (signal?.aborted) throw new AppError("cancelled", { cause: error });
    throw new AppError("network", { cause: error });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", forwardAbort);
  }

  const { status } = response;
  if (status >= 400 && status < 500) {
    if (status === 401 && token) reportUnauthorized(token);
    throw new AppError(kindForStatus(status), { status, ...errorDetails(text) });
  }
  if (status < 200 || status >= 300) {
    throw new AppError("unavailable", { status, code: errorDetails(text).code });
  }

  const parsed = parseJson(text);
  if (!parsed.ok) throw new AppError("unavailable", { status, detail: "The response wasn't JSON." });
  const result = schema.safeParse(parsed.value);
  if (!result.success) throw schemaMismatch(url, status, result.error);
  return { data: result.data, status, headers: response.headers };
}
