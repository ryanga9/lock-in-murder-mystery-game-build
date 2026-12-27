import "server-only";
import type { Scenario } from "./types";
import { blackwood } from "./blackwood";
import { orpheum } from "./orpheum";
import { aurora } from "./aurora";
import { starlight } from "./starlight";

// Register additional cases here. Nothing else in the engine needs to change.
const SCENARIOS: Record<string, Scenario> = {
  [blackwood.id]: blackwood,
  [orpheum.id]: orpheum,
  [aurora.id]: aurora,
  [starlight.id]: starlight,
};

export const DEFAULT_SCENARIO_ID = blackwood.id;

export function getScenario(id: string): Scenario {
  const s = SCENARIOS[id];
  if (!s) throw new Error(`Unknown scenario: ${id}`);
  return s;
}

export function listScenarios(): Scenario[] {
  return Object.values(SCENARIOS);
}
