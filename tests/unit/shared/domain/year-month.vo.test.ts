import { describe, expect, it } from "vitest";
import { InvalidYearMonthError } from "@/shared/domain/invalid-year-month.error";
import { isErr, isOk } from "@/shared/domain/result";
import { YearMonth } from "@/shared/domain/year-month.vo";

function createYearMonth(year: number, month: number): YearMonth {
  const result = YearMonth.create(year, month);
  if (!isOk(result)) {
    throw new Error("Expected a valid YearMonth value");
  }
  return result.value;
}

describe("YearMonth", () => {
  it.each([
    { year: 2026, month: 7, formatted: "2026-07" },
    { year: 1, month: 1, formatted: "0001-01" },
    { year: 9999, month: 12, formatted: "9999-12" },
    { year: 999, month: 1, formatted: "0999-01" },
  ])("creates and formats $year-$month as $formatted", ({ year, month, formatted }) => {
    const result = YearMonth.create(year, month);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.year).toBe(year);
      expect(result.value.month).toBe(month);
      expect(result.value.toString()).toBe(formatted);
    }
  });

  it.each([
    { year: 0, month: 1 },
    { year: 10000, month: 1 },
    { year: -1, month: 1 },
    { year: 2026.5, month: 1 },
    { year: Number.NaN, month: 1 },
    { year: Number.POSITIVE_INFINITY, month: 1 },
    { year: 2026, month: 0 },
    { year: 2026, month: 13 },
    { year: 2026, month: -1 },
    { year: 2026, month: 1.5 },
    { year: 2026, month: Number.NaN },
    { year: 2026, month: Number.POSITIVE_INFINITY },
  ])("rejects invalid year-month %o", ({ year, month }) => {
    const result = YearMonth.create(year, month);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidYearMonthError);
      expect(result.error.code).toBe("INVALID_YEAR_MONTH");
    }
  });

  it.each([
    { raw: "2026-12", year: 2026, month: 12 },
    { raw: "0001-01", year: 1, month: 1 },
    { raw: "9999-12", year: 9999, month: 12 },
  ])("parses $raw", ({ raw, year, month }) => {
    const result = YearMonth.parse(raw);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.year).toBe(year);
      expect(result.value.month).toBe(month);
      expect(result.value.toString()).toBe(raw);
    }
  });

  it.each([
    "2026-1",
    "2026-001",
    "2026-13",
    "2026-00",
    "0000-01",
    "10000-01",
    "2026/01",
    "abcd-ef",
    "",
  ])("rejects invalid raw value %j", (raw) => {
    const result = YearMonth.parse(raw);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidYearMonthError);
      expect(result.error.code).toBe("INVALID_YEAR_MONTH");
    }
  });

  it("compares periods chronologically", () => {
    const earlier = createYearMonth(2025, 12);
    const later = createYearMonth(2026, 1);
    const same = createYearMonth(2026, 1);

    expect(same.equals(later)).toBe(true);
    expect(earlier.equals(later)).toBe(false);
    expect(later.equals(earlier)).toBe(false);

    expect(earlier.isBefore(later)).toBe(true);
    expect(later.isBefore(earlier)).toBe(false);
    expect(later.isBefore(same)).toBe(false);

    expect(later.isAfter(earlier)).toBe(true);
    expect(earlier.isAfter(later)).toBe(false);
    expect(later.isAfter(same)).toBe(false);
  });

  it("compares periods within the same year by month", () => {
    const earlier = createYearMonth(2026, 6);
    const later = createYearMonth(2026, 7);

    expect(earlier.isBefore(later)).toBe(true);
    expect(later.isAfter(earlier)).toBe(true);
    expect(earlier.isAfter(later)).toBe(false);
    expect(later.isBefore(earlier)).toBe(false);
  });

  it("navigates to the previous and next month within a year", () => {
    const current = createYearMonth(2026, 7);

    const previous = current.previous();
    const next = current.next();

    expect(isOk(previous)).toBe(true);
    expect(isOk(next)).toBe(true);
    if (isOk(previous) && isOk(next)) {
      expect(previous.value.toString()).toBe("2026-06");
      expect(next.value.toString()).toBe("2026-08");
      expect(current.toString()).toBe("2026-07");
    }
  });

  it("rolls over the year when navigating across January and December", () => {
    const january = createYearMonth(2026, 1);
    const december = createYearMonth(2026, 12);

    const previous = january.previous();
    const next = december.next();

    expect(isOk(previous)).toBe(true);
    expect(isOk(next)).toBe(true);
    if (isOk(previous) && isOk(next)) {
      expect(previous.value.toString()).toBe("2025-12");
      expect(next.value.toString()).toBe("2027-01");
    }
  });

  it("allows navigation up to the supported year bounds", () => {
    const previous = createYearMonth(9999, 12).previous();
    const next = createYearMonth(1, 1).next();

    expect(isOk(previous)).toBe(true);
    expect(isOk(next)).toBe(true);
    if (isOk(previous) && isOk(next)) {
      expect(previous.value.toString()).toBe("9999-11");
      expect(next.value.toString()).toBe("0001-02");
    }
  });

  it("fails navigation beyond the supported year bounds", () => {
    const beforeStart = createYearMonth(1, 1).previous();
    const afterEnd = createYearMonth(9999, 12).next();

    expect(isErr(beforeStart)).toBe(true);
    expect(isErr(afterEnd)).toBe(true);
    if (isErr(beforeStart) && isErr(afterEnd)) {
      expect(beforeStart.error).toBeInstanceOf(InvalidYearMonthError);
      expect(beforeStart.error.code).toBe("INVALID_YEAR_MONTH");
      expect(afterEnd.error).toBeInstanceOf(InvalidYearMonthError);
      expect(afterEnd.error.code).toBe("INVALID_YEAR_MONTH");
    }
  });
});
