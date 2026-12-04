import AsyncStorage from "@react-native-async-storage/async-storage";

import { mockAuth, nameFromEmail } from "@/data/auth/mock";
import { MOCK_ACCOUNTS_KEY } from "@/data/auth/mock-accounts";
import { rememberProviderProfile } from "@/data/auth/provider-profiles";
import type { AuthSource } from "@/data/auth/source";
import { isAppError } from "@/data/errors";
import { encodeBase64Url } from "@/lib/base64";

const fakeJwt = (claims: Record<string, unknown>) =>
  `${encodeBase64Url(JSON.stringify({ alg: "RS256" }))}.${encodeBase64Url(JSON.stringify(claims))}.signature`;

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (isAppError(error)) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("mock email sign-in", () => {
  it("signs in any email with @ and a password of 4+ characters", async () => {
    const session = await mockAuth.signInWithEmail("Priya@Example.com", "1234");
    expect(session.user).toMatchObject({ email: "priya@example.com", name: "Priya Nair" });
    expect(session.token).toEqual(expect.any(String));
  });

  it("rejects the password 'wrong' and short passwords as invalid credentials", async () => {
    for (const password of ["wrong", "abc"]) {
      expect(await failure(mockAuth.signInWithEmail("priya@example.com", password))).toMatchObject({
        kind: "invalid_credentials",
        message: "That email and password don't match.",
      });
    }
  });

  it("rejects an email without @", async () => {
    expect(await failure(mockAuth.signInWithEmail("priya.example.com", "secret"))).toMatchObject({
      kind: "validation",
      message: "Enter an email like name@example.com.",
    });
  });

  it("names other shoppers from the email's local part", async () => {
    expect((await mockAuth.signInWithEmail("sam.lee@x.com", "secret")).user.name).toBe("Sam Lee");
    expect(nameFromEmail("jo_ann-smith+shop@x.com")).toBe("Jo Ann Smith Shop");
  });

  it("issues different opaque tokens for each sign-in", async () => {
    const first = await mockAuth.signInWithEmail("priya@example.com", "secret");
    const second = await mockAuth.signInWithEmail("priya@example.com", "secret");
    expect(first.token).not.toBe(second.token);
    expect(first.user.id).toBe(second.user.id);
  });
});

describe("mock register", () => {
  it("needs a name, a valid email and 8+ characters", async () => {
    for (const [name, email, password] of [
      ["", "sam@x.com", "longenough"],
      ["Sam", "sam", "longenough"],
      ["Sam", "sam@x.com", "short"],
    ] as const) {
      expect(await failure(mockAuth.register(name, email, password))).toMatchObject({
        kind: "validation",
        message: "Enter your name, a valid email and a password of at least 8 characters.",
      });
    }
  });

  it("uses the name from the form, and remembers it for the next sign-in", async () => {
    expect((await mockAuth.register(" Sam Lee ", "sam@x.com", "longenough")).user.name).toBe("Sam Lee");
    expect((await mockAuth.signInWithEmail("SAM@x.com", "secret")).user.name).toBe("Sam Lee");
  });
});

describe("mock sessions", () => {
  it("accepts its own tokens statelessly, even from a fresh module after a restart", async () => {
    const { token } = await mockAuth.signInWithEmail("priya@example.com", "secret");
    let restarted: AuthSource | undefined;
    jest.isolateModules(() => {
      restarted = require("@/data/auth/mock").mockAuth;
    });
    expect(await restarted?.getSession(token)).toEqual({
      token,
      user: expect.objectContaining({ email: "priya@example.com", name: "Priya Nair" }),
    });
  });

  it("rejects tokens it didn't issue", async () => {
    expect(await mockAuth.getSession("better-auth.session_token=abc")).toBeNull();
    expect(await mockAuth.getSession("mock.not-base64!")).toBeNull();
    expect(await mockAuth.getSession(`mock.${encodeBase64Url(JSON.stringify({ v: 2 }))}`)).toBeNull();
  });

  it("keeps a profile change for later session reads", async () => {
    const { token } = await mockAuth.signInWithEmail("priya@example.com", "secret");
    expect(await mockAuth.updateProfile(token, { name: " Priya N " })).toMatchObject({ name: "Priya N" });
    expect((await mockAuth.getSession(token))?.user.name).toBe("Priya N");
    expect(await AsyncStorage.getItem(MOCK_ACCOUNTS_KEY)).toContain("Priya N");
  });

  it("rejects updates without a valid token or name", async () => {
    expect((await failure(mockAuth.updateProfile("junk", { name: "X" }))).kind).toBe("unauthorized");
    const { token } = await mockAuth.signInWithEmail("priya@example.com", "secret");
    expect((await failure(mockAuth.updateProfile(token, { name: "  " }))).kind).toBe("validation");
  });

  it("signs out and accepts reset requests for any valid email", async () => {
    const { token } = await mockAuth.signInWithEmail("priya@example.com", "secret");
    await expect(mockAuth.signOut(token)).resolves.toBeUndefined();
    await expect(mockAuth.requestPasswordReset("nobody@x.com")).resolves.toBeUndefined();
    expect((await failure(mockAuth.requestPasswordReset("nobody"))).kind).toBe("validation");
  });
});

describe("mock social sign-in", () => {
  it("uses the email and name inside Google's id token", async () => {
    const session = await mockAuth.signInWithGoogle(fakeJwt({ email: "ana.ruiz@example.com", name: "Ana Ruiz" }));
    expect(session.user).toMatchObject({ email: "ana.ruiz@example.com", name: "Ana Ruiz" });
    expect(await mockAuth.listConnectedAccounts(session.token)).toEqual(["google"]);
  });

  it("falls back to the profile the native SDK reported for an opaque token", async () => {
    rememberProviderProfile("opaque-google-token", { email: "lee@x.com", name: "Lee Park" });
    expect((await mockAuth.signInWithGoogle("opaque-google-token")).user).toMatchObject({
      email: "lee@x.com",
      name: "Lee Park",
    });
  });

  it("uses Apple's first-time name and the email in its identity token", async () => {
    const session = await mockAuth.signInWithApple({
      identityToken: fakeJwt({ email: "kai@privaterelay.appleid.com" }),
      nonce: "nonce",
      name: "Kai Wong",
    });
    expect(session.user).toMatchObject({ email: "kai@privaterelay.appleid.com", name: "Kai Wong" });
    const later = await mockAuth.signInWithApple({
      identityToken: fakeJwt({ email: "kai@privaterelay.appleid.com" }),
      nonce: "nonce",
    });
    expect(later.user.name).toBe("Kai Wong");
  });

  it("collects every provider an email has used", async () => {
    await mockAuth.signInWithEmail("priya@example.com", "secret");
    const { token } = await mockAuth.signInWithGoogle(fakeJwt({ email: "priya@example.com", name: "Priya" }));
    expect(await mockAuth.listConnectedAccounts(token)).toEqual(["credential", "google"]);
    expect((await mockAuth.getSession(token))?.user.name).toBe("Priya Nair");
  });
});
