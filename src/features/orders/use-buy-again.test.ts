import { CART_FULL, CART_LINE_LIMIT } from "@/hooks/use-add-to-cart";

import { buyAgainText, reorderColour } from "./use-buy-again";

const SLATE = { name: "Slate", hex: "#5c6470" };
const BLACK = { name: "Matte black", hex: "#171717" };

describe("buy again", () => {
  it("names the last item that made it into the cart", () => {
    expect(
      buyAgainText([
        { name: "Studio Over-Ear Monitor, matte black", outcome: "added" },
        { name: "Braided USB-C Cable, 2 m", outcome: "limit" },
      ])
    ).toBe("Studio Over-Ear Monitor added to cart");
  });

  it("explains why nothing was added", () => {
    expect(buyAgainText([{ name: "Braided USB-C Cable, 2 m", outcome: "limit" }])).toBe(CART_LINE_LIMIT);
    expect(
      buyAgainText([
        { name: "Braided USB-C Cable, 2 m", outcome: "limit" },
        { name: "Sport Clip Earphone, sweatproof", outcome: "full" },
      ])
    ).toBe(CART_FULL);
  });

  it("keeps the ordered colour while the product has it, else takes its first colourway", () => {
    const product = { colours: [SLATE, BLACK] };

    expect(reorderColour({ colour: "Matte black" }, product)).toBe("Matte black");
    expect(reorderColour({ colour: "Sand" }, product)).toBe("Slate");
    expect(reorderColour({}, product)).toBe("Slate");
    expect(reorderColour({}, { colours: [] })).toBeUndefined();
    expect(reorderColour({ colour: "Sand" }, undefined)).toBe("Sand");
  });
});
