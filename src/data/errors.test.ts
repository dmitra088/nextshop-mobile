import {
  APP_ERROR_KINDS,
  AppError,
  ERROR_MESSAGES,
  isAppError,
  reportUnauthorized,
  setUnauthorizedHandler,
  toAppError,
} from "@/data/errors";

describe("AppError", () => {
  it("carries a kind, the user-facing copy and the HTTP details", () => {
    const error = new AppError("invalid_credentials", { status: 401, code: "INVALID_EMAIL_OR_PASSWORD" });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AppError");
    expect(error.message).toBe("That email and password don't match.");
    expect(error).toMatchObject({ kind: "invalid_credentials", status: 401, code: "INVALID_EMAIL_OR_PASSWORD" });
    expect(new AppError("provider_unavailable", { message: "Custom." }).message).toBe("Custom.");
  });

  it("uses the design's copy for every kind", () => {
    expect(ERROR_MESSAGES).toMatchObject({
      network: "Can't reach NextShop. Check your connection and try again.",
      timeout: "Can't reach NextShop. Check your connection and try again.",
      invalid_credentials: "That email and password don't match.",
      not_invited: "NextShop is invite-only right now. Ask the shop owner to add your email.",
      exists: "There's already an account with that email. Sign in instead.",
      account_not_linked: "That email uses a password — sign in with email instead.",
      rate_limited: "Too many attempts. Wait a moment and try again.",
      unavailable: "NextShop is having trouble right now. Try again in a moment.",
      unknown: "Something went wrong. Please try again.",
    });
    expect(Object.keys(ERROR_MESSAGES).sort()).toEqual([...APP_ERROR_KINDS].sort());
  });
});

describe("isAppError", () => {
  it("recognises app errors, optionally of one kind", () => {
    const error = new AppError("network");
    expect(isAppError(error)).toBe(true);
    expect(isAppError(error, "network")).toBe(true);
    expect(isAppError(error, "timeout")).toBe(false);
    expect(isAppError(new Error("x"))).toBe(false);
    expect(isAppError({ kind: "network" })).toBe(false);
  });

  it("recognises an app error from another copy of the module by shape", () => {
    const foreign = Object.assign(new Error("Cancelled."), { name: "AppError", kind: "cancelled" });
    expect(isAppError(foreign, "cancelled")).toBe(true);
    expect(isAppError(Object.assign(new Error("x"), { name: "AppError", kind: "weird" }))).toBe(false);
  });
});

describe("toAppError", () => {
  it("keeps app errors and wraps anything else as unknown", () => {
    const original = new AppError("timeout");
    expect(toAppError(original)).toBe(original);
    const cause = new TypeError("boom");
    const wrapped = toAppError(cause);
    expect(wrapped).toMatchObject({ kind: "unknown", message: "Something went wrong. Please try again." });
    expect(wrapped.cause).toBe(cause);
  });
});

describe("unauthorized handler", () => {
  it("calls the registered handler with the rejected token until it is released", () => {
    const handler = jest.fn();
    const release = setUnauthorizedHandler(handler);
    reportUnauthorized("session=a");
    expect(handler).toHaveBeenCalledWith("session=a");
    release();
    reportUnauthorized("session=b");
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("keeps a newer handler when an older one is released", () => {
    const older = jest.fn();
    const newer = jest.fn();
    const releaseOlder = setUnauthorizedHandler(older);
    const releaseNewer = setUnauthorizedHandler(newer);
    releaseOlder();
    reportUnauthorized("session=a");
    expect(newer).toHaveBeenCalledTimes(1);
    expect(older).not.toHaveBeenCalled();
    releaseNewer();
  });

  it("never lets a failing handler break the caller", () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const release = setUnauthorizedHandler(() => {
      throw new Error("store unavailable");
    });
    expect(() => reportUnauthorized("session=a")).not.toThrow();
    expect(error).toHaveBeenCalled();
    release();
    error.mockRestore();
  });
});
