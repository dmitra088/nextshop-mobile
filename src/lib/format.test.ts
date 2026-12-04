import {
  addDays,
  fmtCount,
  fmtDate,
  fmtShort,
  fmtWeekday,
  fromCents,
  isoDate,
  localToday,
  money,
  pluralize,
  roundMoney,
  shortName,
  stars,
  toCents,
} from "@/lib/format";

describe("money and counts", () => {
  it("formats money like the web app", () => {
    expect(money(287.28)).toBe("$287.28");
    expect(money(248)).toBe("$248.00");
    expect(money(1149)).toBe("$1,149.00");
    expect(money(0)).toBe("$0.00");
  });

  it("formats counts and plurals", () => {
    expect(fmtCount(6041)).toBe("6,041");
    expect(pluralize(1, "item")).toBe("1 item");
    expect(pluralize(2, "item")).toBe("2 items");
    expect(pluralize(1284, "review")).toBe("1,284 reviews");
    expect(pluralize(3, "category", "categories")).toBe("3 categories");
  });

  it("rounds money and converts cents", () => {
    expect(roundMoney(21.2800000001)).toBe(21.28);
    expect(roundMoney(0.1 + 0.2)).toBe(0.3);
    expect(fromCents(24800)).toBe(248);
    expect(toCents(49.99)).toBe(4999);
    expect(toCents(0.29)).toBe(29);
  });
});

describe("dates", () => {
  it("formats dates with a fixed English month table", () => {
    expect(fmtDate("2026-09-02")).toBe("2 Sep 2026");
    expect(fmtShort("2026-09-06")).toBe("6 Sep");
    expect(fmtWeekday("2026-09-17")).toBe("Thu 17 Sep");
    expect(fmtWeekday("2026-09-20")).toBe("Sun 20 Sep");
    expect(fmtDate("2026-12-31T23:30:00.000Z")).toBe("31 Dec 2026");
  });

  it("adds days in UTC and prints ISO dates", () => {
    const placed = new Date("2026-09-15T12:00:00.000Z");
    expect(isoDate(addDays(placed, 5))).toBe("2026-09-20");
    expect(isoDate(addDays(new Date("2026-12-30T00:00:00.000Z"), 7))).toBe("2027-01-06");
    expect(placed.toISOString()).toBe("2026-09-15T12:00:00.000Z");
  });

  it("takes today from the phone's own calendar, whatever its time zone", () => {
    for (const now of [new Date(2026, 8, 15, 0, 5), new Date(2026, 8, 15, 23, 55)]) {
      expect(isoDate(localToday(now))).toBe("2026-09-15");
      expect(fmtDate(localToday(now).toISOString())).toBe("15 Sep 2026");
    }
    expect(isoDate(localToday(new Date(2026, 11, 31, 23, 59)))).toBe("2026-12-31");
  });
});

describe("text", () => {
  it("draws rounded star ratings out of five", () => {
    expect(stars(4.4)).toBe("★★★★☆");
    expect(stars(4.8)).toBe("★★★★★");
    expect(stars(0)).toBe("☆☆☆☆☆");
    expect(stars(9)).toBe("★★★★★");
    expect(stars(-1)).toBe("☆☆☆☆☆");
  });

  it("shortens product names at the first comma", () => {
    expect(shortName("Studio Over-Ear Monitor, matte black")).toBe("Studio Over-Ear Monitor");
    expect(shortName("Oak Side Table")).toBe("Oak Side Table");
  });
});
