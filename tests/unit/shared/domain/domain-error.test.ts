import { describe, expect, it } from "vitest";
import { DomainError } from "@/shared/domain/domain-error.error";
import { InvalidMoneyError } from "@/shared/domain/invalid-money.error";
import { InvalidYearMonthError } from "@/shared/domain/invalid-year-month.error";

describe("DomainError", () => {
  it("identifies monetary validation errors", () => {
    const error = new InvalidMoneyError("Amount must be an integer");

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error.name).toBe("InvalidMoneyError");
    expect(error.code).toBe("INVALID_MONEY");
    expect(error.message).toBe("Amount must be an integer");
  });

  it("identifies calendar period validation errors", () => {
    const error = new InvalidYearMonthError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error.name).toBe("InvalidYearMonthError");
    expect(error.code).toBe("INVALID_YEAR_MONTH");
    expect(error.message).toBe("Invalid year-month value");
  });
});
