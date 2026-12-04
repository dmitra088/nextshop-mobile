import { act, renderHook } from "@testing-library/react-native";

import { useRequireAccount } from "@/hooks/use-require-account";
import { useSession } from "@/store/session";

const mockRouter = { push: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() };
const mockNavigation = { current: null };
let mockSegments: string[] = ["(tabs)", "cart"];

jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useSegments: () => mockSegments,
  useNavigationContainerRef: () => mockNavigation,
}));

const priya = { id: "u1", name: "Priya Nair", email: "priya@example.com", firstName: "Priya" };

describe("useRequireAccount", () => {
  beforeEach(() => {
    mockSegments = ["(tabs)", "cart"];
  });

  it("continues straight to the route when signed in", async () => {
    useSession.setState({ status: "signedIn", user: priya });
    const { result } = await renderHook(() => useRequireAccount());

    result.current("/checkout/shipping");

    expect(mockRouter.push).toHaveBeenCalledWith("/checkout/shipping");
  });

  it("opens the sign-in sheet with the route as next when signed out", async () => {
    useSession.setState({ status: "signedOut", user: undefined });
    const { result } = await renderHook(() => useRequireAccount());

    result.current("/checkout/shipping");

    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/login", params: { next: "/checkout/shipping" } });
  });

  it("follows the session as it changes", async () => {
    useSession.setState({ status: "signedOut", user: undefined });
    const { result } = await renderHook(() => useRequireAccount());
    await act(() => useSession.setState({ status: "signedIn", user: priya }));

    result.current("/saved");

    expect(mockRouter.navigate).toHaveBeenCalledWith("/saved", { withAnchor: true });
  });

  it("returns to the existing tabs from a pushed screen instead of stacking a second copy", async () => {
    mockSegments = ["track"];
    useSession.setState({ status: "signedIn", user: priya });
    const { result } = await renderHook(() => useRequireAccount());

    result.current("/account/orders");

    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/account/orders", { withAnchor: true });
    expect(mockRouter.push).not.toHaveBeenCalled();
  });
});
