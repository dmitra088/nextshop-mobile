import {
  addressKey,
  deliveryDateFor,
  parseAddress,
  parseCheckoutDraft,
  parsePayment,
  uniqueAddresses,
} from "@/domain/checkout";
import type { Address } from "@/domain/types";

const home: Address = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

describe("parseAddress", () => {
  it("keeps the five fields, trimmed, and drops anything else", () => {
    expect(parseAddress({ ...home, name: "  Priya Nair ", note: "ring twice" })).toEqual(home);
  });

  it("rejects an address with an empty or missing field", () => {
    expect(parseAddress({ ...home, city: "  " })).toBeUndefined();
    expect(parseAddress({ name: "Priya" })).toBeUndefined();
    expect(parseAddress("41 Residency Rd")).toBeUndefined();
  });
});

describe("parsePayment", () => {
  it("keeps only the method and a card's last four digits", () => {
    expect(parsePayment({ method: "card", last4: "4242", number: "4242424242424242", cvc: "123" })).toEqual({
      method: "card",
      last4: "4242",
    });
    expect(parsePayment({ method: "card", last4: "4242424242424242" })).toEqual({ method: "card" });
    expect(parsePayment({ method: "upi", last4: "4242" })).toEqual({ method: "upi" });
  });

  it("rejects unknown methods", () => {
    expect(parsePayment({ method: "cash" })).toBeUndefined();
    expect(parsePayment(null)).toBeUndefined();
  });
});

describe("parseCheckoutDraft", () => {
  it("keeps the valid parts and drops the rest", () => {
    expect(parseCheckoutDraft({ address: home, payment: { method: "bitcoin" } })).toEqual({ address: home });
    expect(parseCheckoutDraft({ address: { name: "" }, payment: { method: "netbanking" } })).toEqual({
      payment: { method: "netbanking" },
    });
    expect(parseCheckoutDraft("draft")).toEqual({});
  });
});

describe("addresses", () => {
  it("identifies an address regardless of letter case and keeps the first of each", () => {
    const shouting = { ...home, name: "PRIYA NAIR" };
    const office = { ...home, line1: "12 MG Road", city: "Pune", postcode: "411001" };
    expect(addressKey(shouting)).toBe(addressKey(home));
    expect(uniqueAddresses([shouting, office, home])).toEqual([shouting, office]);
  });

  it("estimates delivery five days after the order date", () => {
    expect(deliveryDateFor("2026-09-15")).toBe("2026-09-20");
    expect(deliveryDateFor("2026-12-29")).toBe("2027-01-03");
  });
});
