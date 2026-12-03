import { isCardComplete } from "@/domain/checkout";

import { CARD_NUMBER_LENGTH, EXPIRY_LENGTH, formatCardNumber, formatCvc, formatExpiry } from "./card-format";

describe("card formatting", () => {
  it("groups the card number in fours and drops anything that isn't a digit", () => {
    expect(formatCardNumber("4242424242424242")).toBe("4242 4242 4242 4242");
    expect(formatCardNumber("4242-4242 42")).toBe("4242 4242 42");
    expect(formatCardNumber("4242 ")).toBe("4242");
    expect(formatCardNumber("12345678901234567890123")).toBe("1234 5678 9012 3456 789");
    expect(formatCardNumber("1234567890123456789").length).toBe(CARD_NUMBER_LENGTH);
  });

  it("formats the expiry as MM / YY", () => {
    expect(formatExpiry("0")).toBe("0");
    expect(formatExpiry("09")).toBe("09");
    expect(formatExpiry("092")).toBe("09 / 2");
    expect(formatExpiry("0929")).toBe("09 / 29");
    expect(formatExpiry("09 / 2930")).toBe("09 / 29");
    expect(formatExpiry("09 / ")).toBe("09");
    expect(formatExpiry("0929").length).toBe(EXPIRY_LENGTH);
  });

  it("pads a single-digit month that can only mean one month", () => {
    expect(formatExpiry("9")).toBe("09");
    expect(formatExpiry("929")).toBe("09 / 29");
    expect(formatExpiry("1")).toBe("1");
  });

  it("keeps up to four CVC digits", () => {
    expect(formatCvc("12a3")).toBe("123");
    expect(formatCvc("123456")).toBe("1234");
  });

  it("produces values the checkout rules accept", () => {
    expect(
      isCardComplete({
        number: formatCardNumber("4242424242424242"),
        expiry: formatExpiry("0929"),
        cvc: formatCvc("123"),
      })
    ).toBe(true);
  });
});
