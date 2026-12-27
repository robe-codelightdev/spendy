import { InvalidMoneyError } from "./invalid-money.error";
import { err, ok, type Result } from "./result";

/**
 * Currency-agnostic monetary value in integer cents.
 * Callers must only combine amounts expressed in the same currency.
 */
export class Money {
  private constructor(readonly cents: number) {}

  static fromCents(cents: number): Result<Money, InvalidMoneyError> {
    if (!Number.isSafeInteger(cents)) {
      return err(new InvalidMoneyError("Amount must be a safe integer number of cents"));
    }

    return ok(new Money(cents === 0 ? 0 : cents));
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }

  add(other: Money): Result<Money, InvalidMoneyError> {
    return Money.fromCents(this.cents + other.cents);
  }

  subtract(other: Money): Result<Money, InvalidMoneyError> {
    return Money.fromCents(this.cents - other.cents);
  }

  isNegative(): boolean {
    return this.cents < 0;
  }

  isZero(): boolean {
    return this.cents === 0;
  }
}
