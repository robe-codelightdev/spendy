import { InvalidYearMonthError } from "./invalid-year-month.error";
import { err, ok, type Result } from "./result";

const MIN_YEAR = 1;
const MAX_YEAR = 9999;
const MIN_MONTH = 1;
const MAX_MONTH = 12;
const YEAR_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

export class YearMonth {
  private constructor(
    readonly year: number,
    readonly month: number,
  ) {}

  static create(
    year: number,
    month: number,
  ): Result<YearMonth, InvalidYearMonthError> {
    if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
      return err(
        new InvalidYearMonthError("Year must be an integer between 1 and 9999"),
      );
    }

    if (!Number.isInteger(month) || month < MIN_MONTH || month > MAX_MONTH) {
      return err(
        new InvalidYearMonthError("Month must be an integer between 1 and 12"),
      );
    }

    return ok(new YearMonth(year, month));
  }

  static parse(value: string): Result<YearMonth, InvalidYearMonthError> {
    const match = YEAR_MONTH_PATTERN.exec(value);
    if (!match) {
      return err(
        new InvalidYearMonthError("Year-month must use the YYYY-MM format"),
      );
    }

    return YearMonth.create(Number(match[1]), Number(match[2]));
  }

  equals(other: YearMonth): boolean {
    return this.year === other.year && this.month === other.month;
  }

  isBefore(other: YearMonth): boolean {
    if (this.year !== other.year) {
      return this.year < other.year;
    }
    return this.month < other.month;
  }

  isAfter(other: YearMonth): boolean {
    if (this.year !== other.year) {
      return this.year > other.year;
    }
    return this.month > other.month;
  }

  previous(): Result<YearMonth, InvalidYearMonthError> {
    if (this.month === MIN_MONTH) {
      return YearMonth.create(this.year - 1, MAX_MONTH);
    }

    return YearMonth.create(this.year, this.month - 1);
  }

  next(): Result<YearMonth, InvalidYearMonthError> {
    if (this.month === MAX_MONTH) {
      return YearMonth.create(this.year + 1, MIN_MONTH);
    }

    return YearMonth.create(this.year, this.month + 1);
  }

  toString(): string {
    return `${String(this.year).padStart(4, "0")}-${String(this.month).padStart(2, "0")}`;
  }
}
