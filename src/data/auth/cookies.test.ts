import {
  parseSetCookie,
  readSessionCookie,
  setCookieLines,
  splitSetCookieHeader,
  type HeaderReader,
} from "@/data/auth/cookies";

const joined = (value: string): HeaderReader => ({
  get: (name) => (name.toLowerCase() === "set-cookie" ? value : null),
});

const SESSION = "better-auth.session_token=abc.sig%3D; Max-Age=604800; Path=/; HttpOnly; SameSite=Lax";

describe("splitSetCookieHeader", () => {
  it("splits cookies joined with commas but keeps Expires dates whole", () => {
    const header =
      "better-auth.session_data=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/, " +
      "better-auth.session_token=abc.sig%3D; Max-Age=604800; Path=/,theme=dark";
    expect(splitSetCookieHeader(header)).toEqual([
      "better-auth.session_data=; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/",
      "better-auth.session_token=abc.sig%3D; Max-Age=604800; Path=/",
      "theme=dark",
    ]);
  });

  it("returns nothing for an empty header", () => {
    expect(splitSetCookieHeader("")).toEqual([]);
    expect(splitSetCookieHeader("  ")).toEqual([]);
  });
});

describe("setCookieLines", () => {
  it("prefers getSetCookie when the runtime has it", () => {
    const headers = new Headers();
    headers.append("set-cookie", "a=1; Path=/");
    headers.append("set-cookie", "b=2; Expires=Thu, 01 Jan 1970 00:00:00 GMT");
    expect(setCookieLines(headers)).toEqual(["a=1; Path=/", "b=2; Expires=Thu, 01 Jan 1970 00:00:00 GMT"]);
  });

  it("falls back to the joined header", () => {
    expect(setCookieLines(joined("a=1; Path=/, b=2"))).toEqual(["a=1; Path=/", "b=2"]);
  });
});

describe("parseSetCookie", () => {
  it("reads the pair and the expiry attributes", () => {
    expect(parseSetCookie(SESSION)).toEqual({
      name: "better-auth.session_token",
      value: "abc.sig%3D",
      maxAge: 604800,
    });
    expect(parseSetCookie("x=; Expires=Thu, 01 Jan 1970 00:00:00 GMT")).toEqual({
      name: "x",
      value: "",
      expires: 0,
    });
  });

  it("rejects lines without a name", () => {
    expect(parseSetCookie("=value")).toBeUndefined();
    expect(parseSetCookie("novalue")).toBeUndefined();
  });
});

describe("readSessionCookie", () => {
  it("finds the session token among other cookies", () => {
    expect(readSessionCookie(joined(`better-auth.dont_remember=; Max-Age=0, ${SESSION}, other=1`))).toEqual({
      kind: "set",
      pair: "better-auth.session_token=abc.sig%3D",
    });
  });

  it("keeps the __Secure- prefix used over https", () => {
    expect(readSessionCookie(joined("__Secure-better-auth.session_token=tok.sig; Max-Age=604800; Secure"))).toEqual({
      kind: "set",
      pair: "__Secure-better-auth.session_token=tok.sig",
    });
  });

  it("treats Max-Age=0, an empty value or a past Expires as a deletion", () => {
    expect(readSessionCookie(joined("better-auth.session_token=; Max-Age=0; Path=/"))).toEqual({ kind: "cleared" });
    expect(readSessionCookie(joined("better-auth.session_token=abc; Max-Age=0"))).toEqual({ kind: "cleared" });
    expect(
      readSessionCookie(joined("better-auth.session_token=abc; Expires=Thu, 01 Jan 1970 00:00:00 GMT"), Date.now())
    ).toEqual({ kind: "cleared" });
  });

  it("lets the last session cookie win", () => {
    const header = `better-auth.session_token=; Max-Age=0, ${SESSION}`;
    expect(readSessionCookie(joined(header))).toEqual({ kind: "set", pair: "better-auth.session_token=abc.sig%3D" });
    expect(readSessionCookie(joined(`${SESSION}, better-auth.session_token=; Max-Age=0`))).toEqual({
      kind: "cleared",
    });
  });

  it("reports absence when the response set no session cookie", () => {
    expect(readSessionCookie(joined(""))).toEqual({ kind: "absent" });
    expect(readSessionCookie(joined("better-auth.session_data=xyz; Max-Age=300"))).toEqual({ kind: "absent" });
  });
});
