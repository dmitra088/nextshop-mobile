import { decodeBase64Url, encodeBase64Url } from "@/lib/base64";

describe("base64url", () => {
  it("round-trips text, including non-ASCII names", () => {
    for (const text of ["", "hello", '{"name":"Zoë Brontë"}', "日本語", "a?b/c+d=="]) {
      expect(decodeBase64Url(encodeBase64Url(text))).toBe(text);
    }
  });

  it("uses the URL-safe alphabet without padding", () => {
    const encoded = encodeBase64Url("??>>~~");
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(encoded).not.toContain("=");
  });

  it("decodes JWT-style segments", () => {
    expect(decodeBase64Url("eyJlbWFpbCI6InByaXlhQGV4YW1wbGUuY29tIn0")).toBe('{"email":"priya@example.com"}');
  });

  it("returns undefined for values that aren't base64url", () => {
    expect(decodeBase64Url("not base64!")).toBeUndefined();
    expect(decodeBase64Url("abcde")).toBeUndefined();
    expect(decodeBase64Url("_w")).toBeUndefined();
  });
});
