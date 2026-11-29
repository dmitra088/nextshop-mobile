import { joinUrl, originOf, parseHttpUrl, withQuery } from "@/lib/url";

describe("parseHttpUrl", () => {
  it("accepts http and https URLs without a trailing slash", () => {
    expect(parseHttpUrl("http://localhost:3000")).toBe("http://localhost:3000");
    expect(parseHttpUrl(" https://shop.example.com/ ")).toBe("https://shop.example.com");
    expect(parseHttpUrl("https://shop.example.com/store//")).toBe("https://shop.example.com/store");
  });

  it("rejects blanks, other protocols and malformed values", () => {
    for (const value of [undefined, "", "   ", "localhost:3000", "ftp://shop.example.com", "not a url", "file:///x"]) {
      expect(parseHttpUrl(value)).toBeUndefined();
    }
  });
});

describe("URL helpers", () => {
  it("reads an origin", () => {
    expect(originOf("https://shop.example.com/store")).toBe("https://shop.example.com");
    expect(originOf("http://localhost:3000")).toBe("http://localhost:3000");
  });

  it("joins a base and a path with one slash", () => {
    expect(joinUrl("https://shop.test", "/api/catalog")).toBe("https://shop.test/api/catalog");
    expect(joinUrl("https://shop.test/", "api/catalog")).toBe("https://shop.test/api/catalog");
    expect(joinUrl("https://shop.test/store", "/api")).toBe("https://shop.test/store/api");
  });

  it("appends a query string only when there is one", () => {
    expect(withQuery("https://shop.test/a", new URLSearchParams({ q: "lamp" }))).toBe("https://shop.test/a?q=lamp");
    expect(withQuery("https://shop.test/a?x=1", new URLSearchParams({ q: "lamp" }))).toBe(
      "https://shop.test/a?x=1&q=lamp"
    );
    expect(withQuery("https://shop.test/a", new URLSearchParams())).toBe("https://shop.test/a");
    expect(withQuery("https://shop.test/a")).toBe("https://shop.test/a");
  });
});
