import AsyncStorage from "@react-native-async-storage/async-storage";

import type { Address } from "@/domain/types";
import { useCheckout } from "@/store/checkout";

const home: Address = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

beforeEach(async () => {
  await useCheckout.persist.rehydrate();
  useCheckout.setState({ draft: {}, addressInput: undefined });
  await AsyncStorage.clear();
});

describe("checkout store", () => {
  it("keeps the address and payment choice", () => {
    const { setAddress, setPayment } = useCheckout.getState();
    setAddress({ ...home, name: " Priya Nair " });
    setPayment({ method: "upi" });
    expect(useCheckout.getState().draft).toEqual({ address: home, payment: { method: "upi" } });
  });

  it("never stores a card number or CVC, only the method and last four digits", async () => {
    const entered = { method: "card", last4: "4242", number: "4242 4242 4242 4242", cvc: "123" } as const;
    useCheckout.getState().setPayment(entered);
    expect(useCheckout.getState().draft.payment).toEqual({ method: "card", last4: "4242" });

    const stored = (await AsyncStorage.getItem("nextshop.checkout")) ?? "";
    expect(stored).not.toContain("4242 4242");
    expect(stored).not.toContain("cvc");
    expect(stored).not.toContain("123");

    useCheckout.getState().setPayment({ method: "card", last4: "4242424242424242" });
    expect(useCheckout.getState().draft.payment).toEqual({ method: "card" });
  });

  it("ignores an incomplete address", () => {
    useCheckout.getState().setAddress({ ...home, phone: "" });
    expect(useCheckout.getState().draft).toEqual({});
  });

  it("clears the draft", () => {
    useCheckout.getState().setAddress(home);
    useCheckout.getState().clear();
    expect(useCheckout.getState().draft).toEqual({});
  });

  it("keeps half-typed shipping input for the session only, and clears it with the draft", async () => {
    const typed = { ...home, line1: "12 MG Road", phone: "" };
    useCheckout.getState().setAddressInput(typed);
    expect(useCheckout.getState().addressInput).toEqual(typed);
    expect(useCheckout.getState().draft).toEqual({});
    expect((await AsyncStorage.getItem("nextshop.checkout")) ?? "").not.toContain("12 MG Road");

    useCheckout.getState().clear();
    expect(useCheckout.getState().addressInput).toBeUndefined();
  });

  it("drops invalid parts when it rehydrates", async () => {
    await AsyncStorage.setItem(
      "nextshop.checkout",
      JSON.stringify({
        state: { draft: { address: home, payment: { method: "card", last4: "42", number: "4242424242424242" } } },
        version: 1,
      })
    );
    await useCheckout.persist.rehydrate();
    expect(useCheckout.getState().draft).toEqual({ address: home, payment: { method: "card" } });
  });
});
