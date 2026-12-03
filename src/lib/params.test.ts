import { firstParam } from "./params";

describe("firstParam", () => {
  it("reads a single route param as is", () => {
    expect(firstParam("0994")).toBe("0994");
    expect(firstParam("")).toBe("");
  });

  it("takes the first value of a repeated param from a deep link", () => {
    expect(firstParam(["/saved", "/account"])).toBe("/saved");
  });

  it("gives undefined for a missing or malformed param", () => {
    expect(firstParam(undefined)).toBeUndefined();
    expect(firstParam([])).toBeUndefined();
    expect(firstParam([42])).toBeUndefined();
    expect(firstParam({ next: "/saved" })).toBeUndefined();
  });
});
