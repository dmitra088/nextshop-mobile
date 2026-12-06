import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";

import { webPage } from "@/data/config";
import { useSession } from "@/store/session";

import { redirectSystemPath, rewriteWebPath, RUNNING_APP_LINK, SESSION_WAIT_MS } from "./native-intent";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(async () => ({ type: "opened" })) }));

const priya = { id: "user-priya", name: "Priya Nair", email: "priya@example.com", firstName: "Priya" };

async function redirect(path: string, initial = false) {
  const navigate = jest.mocked(router.navigate);
  navigate.mockClear();
  const route = await redirectSystemPath({ path, initial });
  if (initial) {
    expect(navigate).not.toHaveBeenCalled();
    return route;
  }
  expect(route).toBeNull();
  expect(navigate.mock.calls.length).toBeLessThanOrEqual(1);
  return navigate.mock.calls[0]?.[0] ?? null;
}

describe("redirectSystemPath", () => {
  beforeEach(() => {
    useSession.setState({ status: "signedOut", user: undefined, pendingNext: undefined });
    jest.spyOn(router, "navigate").mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens a link that arrives while the app runs itself, as a link with the screen's anchor underneath", async () => {
    await expect(
      redirectSystemPath({ path: "nextshop://browse/electronics/audio", initial: false })
    ).resolves.toBeNull();

    expect(router.navigate).toHaveBeenCalledWith("/browse/electronics/audio", RUNNING_APP_LINK);
    expect(RUNNING_APP_LINK).toEqual({ withAnchor: true, __internal__popToNavigator: true });
  });

  it("leaves a link to expo-router when it can't open it itself", async () => {
    jest.mocked(router.navigate).mockImplementationOnce(() => {
      throw new Error("Navigation isn't ready");
    });

    await expect(redirectSystemPath({ path: "nextshop://saved", initial: false })).resolves.toBe("/saved");
  });

  it("leaves the first link to expo-router so the app starts on it", async () => {
    await expect(redirectSystemPath({ path: "nextshop://browse/electronics/audio", initial: true })).resolves.toBe(
      "/browse/electronics/audio"
    );
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("opens app links at the same path", async () => {
    await expect(redirect("nextshop://products/1")).resolves.toBe("/products/1");
    await expect(redirect("nextshop://browse/electronics/audio")).resolves.toBe("/browse/electronics/audio");
    await expect(redirect("nextshop:///saved")).resolves.toBe("/saved");
    await expect(redirect("nextshop://")).resolves.toBe("/");
    await expect(redirect("/cart")).resolves.toBe("/cart");
    await expect(redirect("track")).resolves.toBe("/track");
  });

  it("keeps query strings", async () => {
    await expect(redirect("nextshop://track?id=0994&email=priya%40example.com")).resolves.toBe(
      "/track?id=0994&email=priya%40example.com"
    );
    await expect(redirect("/search?q=head")).resolves.toBe("/search?q=head");
  });

  it("moves web category links into the Browse tab", async () => {
    await expect(redirect("/c/electronics/audio")).resolves.toBe("/browse/electronics/audio");
    await expect(redirect("nextshop://c/home")).resolves.toBe("/browse/home");
    await expect(redirect("https://shop.example.com/category/electronics/audio?sort=rating")).resolves.toBe(
      "/browse/electronics/audio?sort=rating"
    );
    await expect(redirect("https://shop.example.com/account/wishlist")).resolves.toBe("/saved");
    await expect(redirect("https://shop.example.com/products")).resolves.toBe("/browse");
    await expect(redirect("https://shop.example.com/products/7/")).resolves.toBe("/products/7");
  });

  it("sends guarded links through the sign-in sheet while signed out", async () => {
    await expect(redirect("nextshop://account/orders/0994")).resolves.toBe("/login?next=%2Faccount%2Forders%2F0994");
    await expect(redirect("nextshop://order/1002")).resolves.toBe("/login?next=%2Forder%2F1002");
    await expect(redirect("nextshop://checkout/review")).resolves.toBe("/login?next=%2Fcheckout%2Freview");
    await expect(redirect("/account/returns/new?order=1001")).resolves.toBe(
      "/login?next=%2Faccount%2Freturns%2Fnew%3Forder%3D1001"
    );
    await expect(redirect("nextshop://account")).resolves.toBe("/account");
  });

  it("opens guarded links directly once signed in", async () => {
    useSession.setState({ status: "signedIn", user: priya });

    await expect(redirect("nextshop://account/orders/0994")).resolves.toBe("/account/orders/0994");
    await expect(redirect("nextshop://order/1002")).resolves.toBe("/order/1002");
  });

  it("resumes checkout at the first incomplete step instead of jumping to a later one", async () => {
    useSession.setState({ status: "signedIn", user: priya });

    await expect(redirect("nextshop://checkout/review")).resolves.toBe("/checkout");
    await expect(redirect("nextshop://checkout/payment?from=email")).resolves.toBe("/checkout");
    await expect(redirect("nextshop://login?next=%2Fcheckout%2Freview")).resolves.toBe("/checkout");
    await expect(redirect("nextshop://checkouts")).resolves.toBe("/checkouts");
  });

  it("never shows the sign-in sheet to a signed-in shopper", async () => {
    useSession.setState({ status: "signedIn", user: priya });

    await expect(redirect("nextshop://login")).resolves.toBe("/account");
    await expect(redirect("nextshop://login?next=%2Fsaved")).resolves.toBe("/saved");
    await expect(redirect("nextshop://register?next=%2Fcheckout%2Fshipping")).resolves.toBe("/checkout");
    await expect(redirect("nextshop://forgot-password?next=https%3A%2F%2Fevil.example")).resolves.toBe("/account");
    await expect(redirect("nextshop://login?next=%2F%2Fevil.example")).resolves.toBe("/account");
  });

  it("opens sign-in links in the sheet while signed out", async () => {
    await expect(redirect("nextshop://login?next=%2Fsaved")).resolves.toBe("/login?next=%2Fsaved");
  });

  it("hands password reset links to the web and stays put", async () => {
    await expect(redirect("nextshop://reset-password?token=abc123")).resolves.toBeNull();
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(webPage("/reset-password?token=abc123"));
  });

  it("opens on Home when the app starts from a password reset link", async () => {
    await expect(redirect("nextshop://reset-password?token=abc123", true)).resolves.toBe("/");
    expect(WebBrowser.openBrowserAsync).toHaveBeenCalledTimes(1);
  });

  it("unwraps development launch URLs", async () => {
    await expect(redirect("exp+nextshop://expo-development-client/?url=http%3A%2F%2F10.0.0.5%3A8081")).resolves.toBe(
      "/"
    );
    await expect(redirect("http://10.0.0.5:8081/--/products/3")).resolves.toBe("/products/3");
  });

  it("opens on Home when the app starts from a link it can't read", async () => {
    await expect(redirect("", true)).resolves.toBe("/");
    await expect(redirect("   ", true)).resolves.toBe("/");
    await expect(redirect("javascript:alert(1)", true)).resolves.toBe("/");
    await expect(redirect("mailto:help@example.com", true)).resolves.toBe("/");
    await expect(redirect("http://[broken", true)).resolves.toBe("/");
  });

  it("stays on the current screen when an unreadable link arrives later", async () => {
    await expect(redirect("javascript:alert(1)")).resolves.toBeNull();
    await expect(redirect("com.googleusercontent.apps.123:/oauth2redirect?code=abc")).resolves.toBeNull();
    await expect(redirect("http://[broken")).resolves.toBeNull();
  });

  it("falls back instead of throwing when the session can't be read", async () => {
    useSession.setState({ status: "unknown" });
    jest.mocked(SecureStore.getItemAsync).mockImplementationOnce(() => {
      throw new Error("Keychain unavailable");
    });

    await expect(redirect("nextshop://account/orders", true)).resolves.toBe("/login?next=%2Faccount%2Forders");
  });

  it("waits for the stored session before deciding", async () => {
    useSession.setState({ status: "unknown" });

    await expect(redirect("nextshop://account/orders")).resolves.toBe("/login?next=%2Faccount%2Forders");
    expect(useSession.getState().status).toBe("signedOut");
  });

  it("stops waiting for a session that never settles", async () => {
    jest.useFakeTimers();
    useSession.setState({ status: "unknown" });
    jest.mocked(SecureStore.getItemAsync).mockReturnValueOnce(new Promise<string | null>(() => undefined));

    const result = redirect("nextshop://account/orders");
    await jest.advanceTimersByTimeAsync(SESSION_WAIT_MS);

    await expect(result).resolves.toBe("/login?next=%2Faccount%2Forders");
    jest.useRealTimers();
  });
});

describe("rewriteWebPath", () => {
  it("only rewrites whole segments", () => {
    expect(rewriteWebPath("/c")).toBe("/browse");
    expect(rewriteWebPath("/category")).toBe("/browse");
    expect(rewriteWebPath("/cart")).toBe("/cart");
    expect(rewriteWebPath("/categories")).toBe("/categories");
    expect(rewriteWebPath("/products/1")).toBe("/products/1");
  });
});
