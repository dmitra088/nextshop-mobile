import { addLine, MAX_CART_LINES, MAX_QTY, parseCartLines, parseSavedItems, unionSaved } from "@/domain/cart";
import type { CartLine } from "@/domain/types";

const fullCart = (): CartLine[] =>
  Array.from({ length: MAX_CART_LINES }, (_, index) => ({ productId: String(index + 1), qty: 1 }));

describe("addLine", () => {
  it("merges the same product and colour and keeps other colours apart", () => {
    const first = addLine([], { productId: "1", colour: "Matte black", qty: 1 });
    expect(first).toEqual({ outcome: "added", lines: [{ productId: "1", colour: "Matte black", qty: 1 }] });
    if (first.outcome !== "added") return;

    const merged = addLine(first.lines, { productId: "1", colour: "Matte black", qty: 2 });
    const sand = addLine(first.lines, { productId: "1", colour: "Sand", qty: 1 });

    expect(merged).toEqual({ outcome: "added", lines: [{ productId: "1", colour: "Matte black", qty: 3 }] });
    expect(sand.outcome === "added" && sand.lines).toHaveLength(2);
  });

  it("clamps a merged quantity to the maximum and reports a line that is already full", () => {
    const nearly = addLine([{ productId: "1", qty: 8 }], { productId: "1", qty: 5 });
    expect(nearly).toEqual({ outcome: "added", lines: [{ productId: "1", qty: MAX_QTY }] });
    expect(addLine([{ productId: "1", qty: MAX_QTY }], { productId: "1", qty: 1 })).toEqual({ outcome: "limit" });
  });

  it("clamps the requested quantity and refuses a new line once the cart holds the maximum lines", () => {
    expect(addLine([], { productId: "2", qty: 40 })).toEqual({
      outcome: "added",
      lines: [{ productId: "2", qty: MAX_QTY }],
    });
    expect(addLine(fullCart(), { productId: "99", qty: 1 })).toEqual({ outcome: "full" });
    expect(addLine(fullCart(), { productId: "1", qty: 1 }).outcome).toBe("added");
  });
});

describe("parseCartLines", () => {
  it("drops malformed lines, clamps quantities, merges repeats and clears junk colours", () => {
    expect(
      parseCartLines([
        { productId: "1", colour: "Slate", qty: 2 },
        { productId: "1", colour: "Slate", qty: 3 },
        { productId: "2", colour: 7, qty: 0 },
        { productId: "3", qty: 99 },
        { productId: "abc", qty: 1 },
        { productId: "4", qty: "lots" },
        "junk",
        null,
      ])
    ).toEqual([
      { productId: "1", colour: "Slate", qty: 5 },
      { productId: "2", qty: 1 },
      { productId: "3", qty: MAX_QTY },
    ]);
  });

  it("returns an empty cart for anything that is not a list and keeps at most the maximum lines", () => {
    expect(parseCartLines({ productId: "1" })).toEqual([]);
    expect(parseCartLines(undefined)).toEqual([]);
    expect(parseCartLines([...fullCart(), { productId: "77", qty: 1 }])).toHaveLength(MAX_CART_LINES);
  });
});

describe("saved items", () => {
  it("unions by product, keeping the latest save, newest first", () => {
    const device = [
      { productId: "3", savedAt: "2026-09-10T10:00:00.000Z" },
      { productId: "1", savedAt: "2026-09-01T10:00:00.000Z" },
    ];
    const account = [
      { productId: "1", savedAt: "2026-09-05T10:00:00.000Z" },
      { productId: "2", savedAt: "2026-08-01T10:00:00.000Z" },
    ];
    expect(unionSaved(account, device).map(({ productId, savedAt }) => `${productId}@${savedAt.slice(5, 10)}`)).toEqual(
      ["3@09-10", "1@09-05", "2@08-01"]
    );
  });

  it("drops invalid ids and dates when parsing", () => {
    expect(
      parseSavedItems([
        { productId: "5", savedAt: "2026-09-01T00:00:00.000Z" },
        { productId: "0", savedAt: "2026-09-01T00:00:00.000Z" },
        { productId: "6", savedAt: "yesterday" },
        { productId: "5", savedAt: "2026-08-01T00:00:00.000Z" },
      ])
    ).toEqual([{ productId: "5", savedAt: "2026-09-01T00:00:00.000Z" }]);
    expect(parseSavedItems("5")).toEqual([]);
  });
});
