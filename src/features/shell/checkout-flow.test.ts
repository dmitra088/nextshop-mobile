import { checkoutStepsFor, stepAt } from "./checkout-flow";

const address = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

describe("checkoutStepsFor", () => {
  it("starts at shipping without an address", () => {
    expect(checkoutStepsFor({})).toEqual(["/checkout/shipping"]);
    expect(checkoutStepsFor({ payment: { method: "upi" } })).toEqual(["/checkout/shipping"]);
  });

  it("keeps the completed steps underneath the first incomplete one", () => {
    expect(checkoutStepsFor({ address })).toEqual(["/checkout/shipping", "/checkout/payment"]);
    expect(checkoutStepsFor({ address, payment: { method: "card", last4: "4242" } })).toEqual([
      "/checkout/shipping",
      "/checkout/payment",
      "/checkout/review",
    ]);
  });
});

describe("stepAt", () => {
  it("reads the step from the pathname", () => {
    expect(stepAt("/checkout/shipping")).toBe(1);
    expect(stepAt("/checkout/payment")).toBe(2);
    expect(stepAt("/checkout/review")).toBe(3);
  });

  it("has no step outside the three step routes", () => {
    expect(stepAt("/checkout")).toBeUndefined();
    expect(stepAt("/order/1002")).toBeUndefined();
    expect(stepAt("/cart")).toBeUndefined();
  });
});
