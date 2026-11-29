import { createRemoteAuth } from "@/data/auth/remote";
import { isAppError, setUnauthorizedHandler } from "@/data/errors";

const fetchMock = jest.fn<Promise<Response>, Parameters<typeof fetch>>();

const COOKIE = "better-auth.session_token=tok123.c2lnbmF0dXJl%3D";

const SET_COOKIE = `${COOKIE}; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax`;

const USER = {
  id: "u1",
  name: "Priya Nair",
  email: "priya@example.com",
  emailVerified: true,
  image: null,
  createdAt: "2026-09-01T00:00:00.000Z",
  updatedAt: "2026-09-01T00:00:00.000Z",
  role: "user",
};

const reply = (status: number, body: unknown, headers: [string, string][] = []) =>
  new Response(JSON.stringify(body), { status, headers: [["Content-Type", "application/json"], ...headers] });

const auth = createRemoteAuth({ apiUrl: "https://shop.test", webUrl: "https://shop.test" });

const calls = () =>
  fetchMock.mock.calls.map(([input, init]) => ({
    url: String(input),
    method: init?.method,
    headers: new Headers(init?.headers),
    body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
  }));

const lastCall = () => {
  const all = calls();
  const call = all[all.length - 1];
  if (!call) throw new Error("fetch was not called");
  return call;
};

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (isAppError(error)) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

beforeEach(() => {
  jest.spyOn(globalThis, "fetch").mockImplementation(fetchMock);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("email sign-in", () => {
  it("posts the credentials without a cookie or Origin and keeps the session cookie as the token", async () => {
    fetchMock.mockResolvedValue(
      reply(200, { redirect: false, token: "tok123", user: USER }, [["Set-Cookie", SET_COOKIE]])
    );
    const session = await auth.signInWithEmail(" priya@example.com ", "hunter22");
    expect(session).toEqual({ token: COOKIE, user: { id: "u1", name: "Priya Nair", email: "priya@example.com" } });
    const call = lastCall();
    expect(call.url).toBe("https://shop.test/api/auth/sign-in/email");
    expect(call.method).toBe("POST");
    expect(call.body).toEqual({ email: "priya@example.com", password: "hunter22" });
    expect(call.headers.has("origin")).toBe(false);
    expect(call.headers.has("cookie")).toBe(false);
  });

  it("maps a wrong password to invalid_credentials with the design's copy", async () => {
    fetchMock.mockResolvedValue(
      reply(401, { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password" })
    );
    const error = await failure(auth.signInWithEmail("priya@example.com", "nope"));
    expect(error.kind).toBe("invalid_credentials");
    expect(error.message).toBe("That email and password don't match.");
  });

  it("maps a malformed email to the inline email copy", async () => {
    fetchMock.mockResolvedValue(reply(400, { code: "INVALID_EMAIL", message: "Invalid email" }));
    const error = await failure(auth.signInWithEmail("priya", "hunter22"));
    expect(error).toMatchObject({ kind: "validation", message: "Enter an email like name@example.com." });
  });

  it("maps rate limiting", async () => {
    fetchMock.mockResolvedValue(reply(429, { message: "Too many requests. Please try again later." }));
    expect((await failure(auth.signInWithEmail("priya@example.com", "hunter22"))).kind).toBe("rate_limited");
  });

  it("maps a banned account to the suspended copy", async () => {
    fetchMock.mockResolvedValue(reply(403, { code: "BANNED_USER", message: "You have been banned" }));
    expect(await failure(auth.signInWithEmail("priya@example.com", "hunter22"))).toMatchObject({
      kind: "unauthorized",
      message: "This account has been suspended.",
    });
  });

  it("fails as unavailable when the response carries no session cookie", async () => {
    fetchMock.mockResolvedValue(reply(200, { redirect: false, token: "tok123", user: USER }));
    expect((await failure(auth.signInWithEmail("priya@example.com", "hunter22"))).kind).toBe("unavailable");
  });

  it("turns a network failure into the connection copy", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    expect(await failure(auth.signInWithEmail("priya@example.com", "hunter22"))).toMatchObject({
      kind: "network",
      message: "Can't reach NextShop. Check your connection and try again.",
    });
  });
});

describe("register", () => {
  it("posts the name, email and password and signs the new account in", async () => {
    fetchMock.mockResolvedValue(
      reply(200, { token: "tok123", user: { ...USER, name: "Sam Lee" } }, [["Set-Cookie", SET_COOKIE]])
    );
    const session = await auth.register(" Sam Lee ", "sam@example.com", "longenough");
    expect(session.user.name).toBe("Sam Lee");
    expect(lastCall().url).toBe("https://shop.test/api/auth/sign-up/email");
    expect(lastCall().body).toEqual({ name: "Sam Lee", email: "sam@example.com", password: "longenough" });
  });

  it("maps an existing account", async () => {
    fetchMock.mockResolvedValue(
      reply(422, { code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", message: "User already exists. Use another email." })
    );
    expect(await failure(auth.register("Sam", "sam@example.com", "longenough"))).toMatchObject({
      kind: "exists",
      message: "There's already an account with that email. Sign in instead.",
    });
  });

  it("maps the invite-only allowlist rejection", async () => {
    fetchMock.mockResolvedValue(reply(403, { code: "not_invited", message: "NextShop is invite-only right now." }));
    expect(await failure(auth.register("Sam", "sam@example.com", "longenough"))).toMatchObject({
      kind: "not_invited",
      message: "NextShop is invite-only right now. Ask the shop owner to add your email.",
    });
  });

  it("maps a short password to the register copy", async () => {
    fetchMock.mockResolvedValue(reply(400, { code: "PASSWORD_TOO_SHORT", message: "Password too short" }));
    expect(await failure(auth.register("Sam", "sam@example.com", "short"))).toMatchObject({
      kind: "validation",
      message: "Enter your name, a valid email and a password of at least 8 characters.",
    });
  });
});

describe("password reset", () => {
  it("asks for a reset link back to /reset-password and resolves on any 2xx", async () => {
    fetchMock.mockResolvedValue(reply(200, { status: true, message: "If this email exists…" }));
    await expect(auth.requestPasswordReset(" sam@example.com ")).resolves.toBeUndefined();
    expect(lastCall().url).toBe("https://shop.test/api/auth/request-password-reset");
    expect(lastCall().body).toEqual({ email: "sam@example.com", redirectTo: "/reset-password" });
    expect(lastCall().headers.has("origin")).toBe(false);
  });
});

describe("social sign-in", () => {
  it("sends Google's id token to sign-in/social", async () => {
    fetchMock.mockResolvedValue(
      reply(200, { redirect: false, token: "tok123", user: USER }, [["Set-Cookie", SET_COOKIE]])
    );
    const session = await auth.signInWithGoogle("google-id-token");
    expect(session.token).toBe(COOKIE);
    expect(lastCall().url).toBe("https://shop.test/api/auth/sign-in/social");
    expect(lastCall().body).toEqual({ provider: "google", idToken: { token: "google-id-token" } });
  });

  it("explains that Google isn't set up when the provider is missing", async () => {
    fetchMock.mockResolvedValue(reply(404, { code: "PROVIDER_NOT_FOUND", message: "Provider not found" }));
    expect(await failure(auth.signInWithGoogle("google-id-token"))).toMatchObject({
      kind: "provider_unavailable",
      message: "Google sign-in isn't set up yet — use email.",
    });
  });

  it("maps an email that already uses a password", async () => {
    fetchMock.mockResolvedValue(reply(401, { code: "OAUTH_LINK_ERROR", message: "account not linked" }));
    expect(await failure(auth.signInWithGoogle("google-id-token"))).toMatchObject({
      kind: "account_not_linked",
      message: "That email uses a password — sign in with email instead.",
    });
  });

  it("maps a returning Google user who isn't invited", async () => {
    fetchMock.mockResolvedValue(reply(403, { code: "not_invited", message: "NextShop is invite-only right now." }));
    expect((await failure(auth.signInWithGoogle("google-id-token"))).kind).toBe("not_invited");
  });

  it("treats a rejected provider token as a generic failure, never a session expiry", async () => {
    fetchMock.mockResolvedValue(reply(401, { code: "INVALID_TOKEN", message: "Invalid token" }));
    expect((await failure(auth.signInWithGoogle("google-id-token"))).kind).toBe("unknown");
  });

  it("sends Apple's identity token, nonce and first-time name", async () => {
    fetchMock.mockImplementation(async () =>
      reply(200, { redirect: false, token: "tok123", user: USER }, [["Set-Cookie", SET_COOKIE]])
    );
    await auth.signInWithApple({ identityToken: "apple-jwt", nonce: "raw-nonce", name: "Priya Nair" });
    expect(lastCall().body).toEqual({
      provider: "apple",
      idToken: { token: "apple-jwt", nonce: "raw-nonce", user: { name: { firstName: "Priya", lastName: "Nair" } } },
    });
    await auth.signInWithApple({ identityToken: "apple-jwt", nonce: "raw-nonce" });
    expect(lastCall().body).toEqual({ provider: "apple", idToken: { token: "apple-jwt", nonce: "raw-nonce" } });
  });

  it("explains that Apple isn't set up when the server has no Apple provider", async () => {
    fetchMock.mockResolvedValue(reply(404, { code: "PROVIDER_NOT_FOUND", message: "Provider not found" }));
    expect(await failure(auth.signInWithApple({ identityToken: "apple-jwt", nonce: "n" }))).toMatchObject({
      kind: "provider_unavailable",
      message: "Apple sign-in isn't set up yet — use email.",
    });
  });
});

describe("session", () => {
  it("reads the session with the cookie and no Origin", async () => {
    fetchMock.mockResolvedValue(reply(200, { session: { id: "s1", token: "tok123" }, user: USER }));
    expect(await auth.getSession(COOKIE)).toEqual({
      token: COOKIE,
      user: { id: "u1", name: "Priya Nair", email: "priya@example.com" },
    });
    expect(lastCall().url).toBe("https://shop.test/api/auth/get-session");
    expect(lastCall().method).toBe("GET");
    expect(lastCall().headers.get("cookie")).toBe(COOKIE);
    expect(lastCall().headers.has("origin")).toBe(false);
  });

  it("returns a refreshed cookie when the server sends one", async () => {
    const refreshed = "better-auth.session_token=tok123.bmV3c2ln";
    fetchMock.mockResolvedValue(
      reply(200, { session: { id: "s1" }, user: USER }, [["Set-Cookie", `${refreshed}; Max-Age=604800; Path=/`]])
    );
    expect((await auth.getSession(COOKIE))?.token).toBe(refreshed);
  });

  it("returns null for an unknown session or a deleted cookie", async () => {
    fetchMock.mockResolvedValue(reply(200, null));
    expect(await auth.getSession(COOKIE)).toBeNull();
    fetchMock.mockResolvedValue(
      reply(200, { session: { id: "s1" }, user: USER }, [
        ["Set-Cookie", "better-auth.session_token=; Max-Age=0; Path=/"],
      ])
    );
    expect(await auth.getSession(COOKIE)).toBeNull();
  });

  it("returns null on a 401 and tells the session store", async () => {
    const handler = jest.fn();
    const release = setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(reply(401, { code: "FAILED_TO_GET_SESSION", message: "Failed to get session" }));
    expect(await auth.getSession(COOKIE)).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);
    release();
  });

  it("keeps network failures distinct from an ended session", async () => {
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    expect((await failure(auth.getSession(COOKIE))).kind).toBe("network");
  });

  it("signs out with the cookie and the trusted Origin", async () => {
    fetchMock.mockResolvedValue(
      reply(200, { success: true }, [["Set-Cookie", "better-auth.session_token=; Max-Age=0"]])
    );
    await auth.signOut(COOKIE);
    expect(lastCall().url).toBe("https://shop.test/api/auth/sign-out");
    expect(lastCall().method).toBe("POST");
    expect(lastCall().headers.get("cookie")).toBe(COOKIE);
    expect(lastCall().headers.get("origin")).toBe("https://shop.test");
  });
});

describe("profile and accounts", () => {
  it("updates the name with Origin, then reads the user back", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, { status: true }))
      .mockResolvedValueOnce(reply(200, { session: { id: "s1" }, user: { ...USER, name: "Priya N" } }));
    expect(await auth.updateProfile(COOKIE, { name: " Priya N " })).toEqual({
      id: "u1",
      name: "Priya N",
      email: "priya@example.com",
    });
    const [update, read] = calls();
    expect(update?.url).toBe("https://shop.test/api/auth/update-user");
    expect(update?.body).toEqual({ name: "Priya N" });
    expect(update?.headers.get("origin")).toBe("https://shop.test");
    expect(update?.headers.get("cookie")).toBe(COOKIE);
    expect(read?.url).toBe("https://shop.test/api/auth/get-session");
  });

  it("reports an ended session on update as unauthorized", async () => {
    fetchMock.mockResolvedValue(reply(401, { code: "UNAUTHORIZED", message: "Unauthorized" }));
    expect((await failure(auth.updateProfile(COOKIE, { name: "Priya" }))).kind).toBe("unauthorized");
  });

  it("lists the connected providers once each", async () => {
    fetchMock.mockResolvedValue(
      reply(200, [
        { id: "a1", providerId: "credential", accountId: "u1", userId: "u1", scopes: [] },
        { id: "a2", providerId: "google", accountId: "g1", userId: "u1", scopes: ["email"] },
        { id: "a3", providerId: "google", accountId: "g2", userId: "u1", scopes: [] },
        { id: "a4", providerId: "github", accountId: "h1", userId: "u1", scopes: [] },
      ])
    );
    expect(await auth.listConnectedAccounts(COOKIE)).toEqual(["credential", "google"]);
    expect(lastCall().url).toBe("https://shop.test/api/auth/list-accounts");
    expect(lastCall().headers.get("cookie")).toBe(COOKIE);
  });
});
