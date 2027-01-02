import type { Observability } from "@/shared/application/ports/observability.port";

type ObservabilityCall = {
  message: string;
  context?: Record<string, unknown>;
};

export class FakeObservability implements Observability {
  infoCalls: ObservabilityCall[] = [];
  warnCalls: ObservabilityCall[] = [];
  errorCalls: ObservabilityCall[] = [];

  info(message: string, context?: Record<string, unknown>): void {
    this.infoCalls.push({ message, context });
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.warnCalls.push({ message, context });
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.errorCalls.push({ message, context });
  }
}
