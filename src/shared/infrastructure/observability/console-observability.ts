import type { Observability } from "../../application/ports/observability.port";
import { getRequestIdFromContext } from "./request-context";

type ConsoleTarget = Pick<Console, "info" | "warn" | "error">;

export class ConsoleObservability implements Observability {
  constructor(private readonly target: ConsoleTarget = console) {}

  info(message: string, context?: Record<string, unknown>): void {
    const enrichedContext = this.withRequestContext(context);
    if (enrichedContext === undefined) {
      this.target.info(message);
      return;
    }

    this.target.info(message, enrichedContext);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    const enrichedContext = this.withRequestContext(context);
    if (enrichedContext === undefined) {
      this.target.warn(message);
      return;
    }

    this.target.warn(message, enrichedContext);
  }

  error(message: string, context?: Record<string, unknown>): void {
    const enrichedContext = this.withRequestContext(context);
    if (enrichedContext === undefined) {
      this.target.error(message);
      return;
    }

    this.target.error(message, enrichedContext);
  }

  private withRequestContext(
    context?: Record<string, unknown>,
  ): Record<string, unknown> | undefined {
    const requestId = getRequestIdFromContext();
    if (!requestId) {
      return context;
    }

    return { requestId, ...context };
  }
}
