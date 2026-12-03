import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { CheckoutChrome } from "./checkout-chrome";

const mockRouter = { dismissTo: jest.fn() };
const mockPath = { current: "/checkout/review" };

jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  usePathname: () => mockPath.current,
}));

describe("CheckoutChrome", () => {
  beforeEach(() => {
    mockPath.current = "/checkout/review";
  });

  it("marks the step of the current route and goes back to a completed one", async () => {
    await renderWithTheme(<CheckoutChrome />);

    expect(screen.getByLabelText("Review, step 3 of 3")).toBeSelected();

    await fireEvent.press(screen.getByRole("button", { name: "Back to Shipping" }));

    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/checkout/shipping");
  });

  it("keeps the last step while checkout closes onto the order confirmation", async () => {
    const view = await renderWithTheme(<CheckoutChrome />);

    mockPath.current = "/order/1002";
    await view.rerender(<CheckoutChrome />);

    expect(screen.getByLabelText("Review, step 3 of 3")).toBeSelected();
    expect(screen.queryByLabelText("Shipping, step 1 of 3")).toBeNull();
  });

  it("starts at shipping while checkout resumes from its entry route", async () => {
    mockPath.current = "/checkout";
    await renderWithTheme(<CheckoutChrome />);

    expect(screen.getByLabelText("Shipping, step 1 of 3")).toBeSelected();
  });

  it("closes the whole checkout from ‹ Cart", async () => {
    await renderWithTheme(<CheckoutChrome />);

    await fireEvent.press(screen.getByRole("button", { name: "Leave checkout, back to cart" }));

    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/cart");
  });
});
