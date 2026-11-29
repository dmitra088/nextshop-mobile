import { tabTitle } from "./routes";

describe("tabTitle", () => {
  it("names the focused tab for back buttons", () => {
    expect(tabTitle("account")).toBe("Account");
    expect(tabTitle("browse")).toBe("Browse");
    expect(tabTitle("index")).toBe("Home");
  });

  it("falls back to Home before a tab is focused", () => {
    expect(tabTitle(undefined)).toBe("Home");
    expect(tabTitle("constructor")).toBe("Home");
  });
});
