import { appVersionLabel } from "./app-version";

describe("appVersionLabel", () => {
  it("names the version and the build", () => {
    expect(appVersionLabel({ version: "1.0.0", build: "1" })).toBe("NextShop 1.0.0 (1)");
  });

  it("leaves out an unknown build", () => {
    expect(appVersionLabel({ version: "1.0.0", build: null })).toBe("NextShop 1.0.0");
  });

  it("falls back to the app name when nothing is known", () => {
    expect(appVersionLabel({ version: null, build: null })).toBe("NextShop");
  });
});
