import type { Observability } from "../../application/ports/observability.port";
import { ConsoleObservability } from "./console-observability";

export const observability: Observability = new ConsoleObservability();
