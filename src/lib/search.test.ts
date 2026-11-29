import { matchesTerms, normalizeSearch, searchTerms } from "@/lib/search";

describe("search helpers", () => {
  it("splits a query into lower-case terms", () => {
    expect(searchTerms("  Studio   MONITOR ")).toEqual(["studio", "monitor"]);
    expect(searchTerms("   ")).toEqual([]);
  });

  it("normalises a term for requests and cache keys", () => {
    expect(normalizeSearch("  Head  ")).toBe("head");
    expect(normalizeSearch(`${"a".repeat(99)} b`)).toBe("a".repeat(99));
  });

  it("needs every term, with an optional trailing s", () => {
    const text = "studio over-ear monitor aurelis audio electronics audio headphones";
    expect(matchesTerms(text, ["monitors", "aurelis"])).toBe(true);
    expect(matchesTerms(text, ["headphones"])).toBe(true);
    expect(matchesTerms(text, ["monitor", "speaker"])).toBe(false);
    expect(matchesTerms(text, [])).toBe(true);
  });
});
