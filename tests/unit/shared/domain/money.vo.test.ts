import { describe, expect, it } from "vitest";
import { InvalidMoneyError } from "@/shared/domain/invalid-money.error";
import { Money } from "@/shared/domain/money.vo";
import { isErr, isOk, type Result } from "@/shared/domain/result";

function unwrapMoney(result: Result<Money, InvalidMoneyError>): Money {
  if (!isOk(result)) {
    throw new Error("Expected a valid Money result");
  }
  return result.value;
}

function createMoney(cents: number): Money {
  return unwrapMoney(Money.fromCents(cents));
}

describe("Money", () => {
  it.each([
    0,
    1,
    123456,
    -1,
    -98765,
    Number.MAX_SAFE_INTEGER,
    Number.MIN_SAFE_INTEGER,
  ])("creates a monetary value from %i cents", (cents) => {
    const result = Money.fromCents(cents);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.cents).toBe(cents);
    }
  });

  it("normalizes negative zero to zero", () => {
    const result = Money.fromCents(-0);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(Object.is(result.value.cents, 0)).toBe(true);
    }
  });

  it.each([
    1.5,
    -0.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.MAX_SAFE_INTEGER + 1,
    Number.MIN_SAFE_INTEGER - 1,
  ])("rejects invalid cents value %s", (cents) => {
    const result = Money.fromCents(cents);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidMoneyError);
      expect(result.error.code).toBe("INVALID_MONEY");
    }
  });

  it("compares values by exact cents", () => {
    const same = createMoney(1500);
    const sameAgain = createMoney(1500);
    const different = createMoney(1501);

    expect(same.equals(sameAgain)).toBe(true);
    expect(same.equals(different)).toBe(false);
  });

  it("reports zero, positive, and negative signs", () => {
    const zero = createMoney(0);
    const positive = createMoney(1);
    const negative = createMoney(-1);

    expect(zero.isZero()).toBe(true);
    expect(zero.isNegative()).toBe(false);

    expect(positive.isZero()).toBe(false);
    expect(positive.isNegative()).toBe(false);

    expect(negative.isZero()).toBe(false);
    expect(negative.isNegative()).toBe(true);
  });

  it("adds and subtracts exact integer cents", () => {
    const left = createMoney(1500);
    const right = createMoney(750);

    const sum = unwrapMoney(left.add(right));
    const difference = unwrapMoney(left.subtract(right));

    expect(sum.cents).toBe(2250);
    expect(difference.cents).toBe(750);
  });

  it("handles negative operands in arithmetic", () => {
    const negative = createMoney(-500);

    expect(unwrapMoney(negative.add(createMoney(-700))).cents).toBe(-1200);
    expect(unwrapMoney(negative.add(createMoney(300))).cents).toBe(-200);
    expect(unwrapMoney(createMoney(500).subtract(negative)).cents).toBe(1000);
  });

  it("does not mutate operand values during arithmetic", () => {
    const left = createMoney(1500);
    const right = createMoney(750);

    unwrapMoney(left.add(right));
    unwrapMoney(left.subtract(right));

    expect(left.cents).toBe(1500);
    expect(right.cents).toBe(750);
  });

  it("returns an INVALID_MONEY failure on addition overflow", () => {
    const result = createMoney(Number.MAX_SAFE_INTEGER).add(createMoney(1));

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidMoneyError);
      expect(result.error.code).toBe("INVALID_MONEY");
    }
  });

  it("returns an INVALID_MONEY failure on subtraction overflow", () => {
    const result = createMoney(Number.MIN_SAFE_INTEGER).subtract(createMoney(1));

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidMoneyError);
      expect(result.error.code).toBe("INVALID_MONEY");
    }
  });
});
