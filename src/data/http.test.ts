import { z } from "zod";

import { isAppError, setUnauthorizedHandler } from "@/data/errors";
import { request } from "@/data/http";

const fetchMock = jest.fn<Promise<Response>, Parameters<typeof fetch>>();

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? "" : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

const lastInit = () => fetchMock.mock.calls[fetchMock.mock.calls.length - 1]?.[1];

const lastHeaders = () => new Headers(lastInit()?.headers);

const lastUrl = () => String(fetchMock.mock.calls[fetchMock.mock.calls.length - 1]?.[0]);

const itemSchema = z.object({ id: z.string() });

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (isAppError(error)) return error;
    throw error;
  }
  throw new Error("Expected the request to fail");
}

beforeEach(() => {
  jest.spyOn(globalThis, "fetch").mockImplementation(fetchMock);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe("request", () => {
  it("parses a 2xx body with its schema and strips unknown keys", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "1", extra: true }, { "X-Trace": "abc" }));
    const response = await request({ url: "https://api.test/items/1", schema: itemSchema });
    expect(response.data).toEqual({ id: "1" });
    expect(response.status).toBe(200);
    expect(response.headers.get("x-trace")).toBe("abc");
  });

  it("appends the query string and always omits browser credentials", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "1" }));
    await request({
      url: "https://api.test/items",
      query: new URLSearchParams({ q: "head phones" }),
      schema: itemSchema,
    });
    expect(lastUrl()).toBe("https://api.test/items?q=head+phones");
    expect(lastInit()?.credentials).toBe("omit");
    expect(lastInit()?.method).toBe("GET");
  });

  it("sends a JSON body with its content type", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "1" }));
    await request({ url: "https://api.test/items", method: "POST", body: { name: "Lamp" }, schema: itemSchema });
    expect(lastInit()?.body).toBe(JSON.stringify({ name: "Lamp" }));
    expect(lastHeaders().get("content-type")).toBe("application/json");
  });

  it("sends the session cookie, and an Origin only on cookie-bearing non-GET calls", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "1" }));
    await request({ url: "https://api.test/me", token: "better-auth.session_token=abc", schema: itemSchema });
    expect(lastHeaders().get("cookie")).toBe("better-auth.session_token=abc");
    expect(lastHeaders().has("origin")).toBe(false);

    fetchMock.mockResolvedValue(json(200, { id: "1" }));
    await request({
      url: "https://api.test/me",
      method: "POST",
      body: {},
      token: "better-auth.session_token=abc",
      origin: "https://shop.test",
      schema: itemSchema,
    });
    expect(lastHeaders().get("origin")).toBe("https://shop.test");

    fetchMock.mockResolvedValue(json(200, { id: "1" }));
    await request({ url: "https://api.test/sign-in", method: "POST", body: {}, schema: itemSchema });
    expect(lastHeaders().has("origin")).toBe(false);
    expect(lastHeaders().has("cookie")).toBe(false);
  });

  it("defaults the Origin to the configured web URL", async () => {
    fetchMock.mockResolvedValue(json(200, { id: "1" }));
    await request({ url: "https://api.test/me", method: "POST", body: {}, token: "a=b", schema: itemSchema });
    expect(lastHeaders().get("origin")).toBe("https://nextshop.example");
  });

  it("reads the service-kit error envelope on a 4xx", async () => {
    fetchMock.mockResolvedValue(json(404, { error: { code: "not_found", message: "Not found." } }));
    const error = await failure(request({ url: "https://api.test/items/9", schema: itemSchema }));
    expect(error).toMatchObject({ kind: "not_found", status: 404, code: "not_found", detail: "Not found." });
  });

  it("reads Better Auth's flat error body on a 4xx", async () => {
    fetchMock.mockResolvedValue(json(401, { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password" }));
    const error = await failure(request({ url: "https://api.test/sign-in", method: "POST", schema: itemSchema }));
    expect(error).toMatchObject({ kind: "unauthorized", status: 401, code: "INVALID_EMAIL_OR_PASSWORD" });
  });

  it("maps rate limiting and validation statuses", async () => {
    fetchMock.mockResolvedValue(json(429, { message: "Too many requests. Please try again later." }));
    expect(await failure(request({ url: "https://api.test/x", schema: itemSchema }))).toMatchObject({
      kind: "rate_limited",
      message: "Too many attempts. Wait a moment and try again.",
    });
    fetchMock.mockResolvedValue(json(400, { error: { code: "validation_failed", message: "Bad" } }));
    expect(await failure(request({ url: "https://api.test/x", schema: itemSchema }))).toMatchObject({
      kind: "validation",
      code: "validation_failed",
    });
  });

  it("calls the unauthorized handler only when a session token got a 401", async () => {
    const handler = jest.fn();
    const release = setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(json(401, { code: "UNAUTHORIZED", message: "Unauthorized" }));
    await failure(request({ url: "https://api.test/sign-in", method: "POST", schema: itemSchema }));
    expect(handler).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(json(401, { code: "UNAUTHORIZED", message: "Unauthorized" }));
    await failure(request({ url: "https://api.test/me", token: "a=b", schema: itemSchema }));
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith("a=b");
    release();
  });

  it("treats a 5xx as unavailable", async () => {
    fetchMock.mockResolvedValue(json(503, { error: { code: "db_busy", message: "Busy" } }));
    const error = await failure(request({ url: "https://api.test/x", schema: itemSchema }));
    expect(error).toMatchObject({ kind: "unavailable", status: 503, code: "db_busy" });
    expect(error.message).toBe("NextShop is having trouble right now. Try again in a moment.");
  });

  it("treats a body that fails its schema as unavailable", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(json(200, { id: 7 }));
    const error = await failure(request({ url: "https://api.test/x", schema: itemSchema }));
    expect(error).toMatchObject({ kind: "unavailable", status: 200 });
    warn.mockRestore();
  });

  it("treats a 2xx body that isn't JSON as unavailable", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 200 }));
    expect(await failure(request({ url: "https://api.test/x", schema: itemSchema }))).toMatchObject({
      kind: "unavailable",
    });
  });

  it("turns a failed fetch into a network error with the connection copy", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    const error = await failure(request({ url: "https://api.test/x", schema: itemSchema }));
    expect(error.kind).toBe("network");
    expect(error.message).toBe("Can't reach NextShop. Check your connection and try again.");
  });

  it("aborts with a timeout error when the server doesn't answer in time", async () => {
    jest.useFakeTimers();
    fetchMock.mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        })
    );
    const pending = failure(request({ url: "https://api.test/slow", schema: itemSchema, timeoutMs: 2000 }));
    jest.advanceTimersByTime(1999);
    expect(lastInit()?.signal?.aborted).toBe(false);
    jest.advanceTimersByTime(1);
    const error = await pending;
    expect(error.kind).toBe("timeout");
    expect(error.message).toBe("Can't reach NextShop. Check your connection and try again.");
  });

  it("reports a caller's abort as cancelled", async () => {
    const controller = new AbortController();
    fetchMock.mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        })
    );
    const pending = failure(request({ url: "https://api.test/x", schema: itemSchema, signal: controller.signal }));
    controller.abort();
    expect((await pending).kind).toBe("cancelled");

    const aborted = new AbortController();
    aborted.abort();
    fetchMock.mockClear();
    expect(
      (await failure(request({ url: "https://api.test/x", schema: itemSchema, signal: aborted.signal }))).kind
    ).toBe("cancelled");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
