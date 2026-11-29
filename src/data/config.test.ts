import { config, FALLBACK_WEB_URL, readConfig, webPage } from "@/data/config";

describe("readConfig", () => {
  it("runs on mock data without an API URL", () => {
    expect(readConfig({})).toEqual({
      dataSource: "mock",
      webUrl: FALLBACK_WEB_URL,
      googleWebClientId: undefined,
      googleIosClientId: undefined,
      appleSignIn: true,
    });
    expect(readConfig({ EXPO_PUBLIC_API_URL: "   " }).dataSource).toBe("mock");
  });

  it("uses the gateway when an API URL is set, and defaults the web URL to it", () => {
    expect(readConfig({ EXPO_PUBLIC_API_URL: "http://localhost:3000/" })).toMatchObject({
      dataSource: "remote",
      apiUrl: "http://localhost:3000",
      webUrl: "http://localhost:3000",
      appleSignIn: false,
    });
  });

  it("keeps a separate public web URL", () => {
    expect(
      readConfig({ EXPO_PUBLIC_API_URL: "http://10.0.2.2:3000", EXPO_PUBLIC_WEB_URL: "https://shop.example.com/" })
        .webUrl
    ).toBe("https://shop.example.com");
  });

  it("ignores URLs that aren't http(s)", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const result = readConfig({ EXPO_PUBLIC_API_URL: "ftp://shop.example.com", EXPO_PUBLIC_WEB_URL: "shop" });
    expect(result).toMatchObject({ dataSource: "mock", webUrl: FALLBACK_WEB_URL });
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it("reads the Google client ids and the Apple switch", () => {
    const result = readConfig({
      EXPO_PUBLIC_API_URL: "https://shop.example.com",
      EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: " web.apps.googleusercontent.com ",
      EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: "",
      EXPO_PUBLIC_APPLE_SIGN_IN: "true",
    });
    expect(result).toMatchObject({
      googleWebClientId: "web.apps.googleusercontent.com",
      googleIosClientId: undefined,
      appleSignIn: true,
    });
    expect(readConfig({ EXPO_PUBLIC_API_URL: "https://x.test", EXPO_PUBLIC_APPLE_SIGN_IN: "yes" }).appleSignIn).toBe(
      false
    );
  });
});

describe("config", () => {
  it("defaults to mock data in tests", () => {
    expect(config.dataSource).toBe("mock");
    expect(config.apiUrl).toBeUndefined();
  });
});

describe("webPage", () => {
  it("builds links to the public web pages", () => {
    expect(webPage("/products/1")).toBe("https://nextshop.example/products/1");
    expect(webPage("terms", { webUrl: "https://shop.example.com" })).toBe("https://shop.example.com/terms");
  });
});
