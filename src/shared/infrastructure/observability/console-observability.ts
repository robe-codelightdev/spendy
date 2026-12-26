import type { Observability } from "../../application/ports/observability.port";

type ConsoleTarget = Pick<Console, "info" | "warn" | "error">;

export class ConsoleObservability implements Observability {
  constructor(private readonly target: ConsoleTarget = console) {}

  info(message: string, context?: Record<string, unknown>): void {
    if (context === undefined) {
      this.target.info(message);
      return;
    }

    this.target.info(message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    if (context === undefined) {
      this.target.warn(message);
      return;
    }

    this.target.warn(message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    if (context === undefined) {
      this.target.error(message);
      return;
    }

    this.target.error(message, context);
  }
}
