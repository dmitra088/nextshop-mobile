import { palette } from "@/theme/tokens";

describe("toolchain", () => {
  it("resolves the @ alias and the theme tokens", () => {
    expect(Object.keys(palette.light)).toEqual(Object.keys(palette.dark));
  });
});
