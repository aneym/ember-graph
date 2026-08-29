import type { CalibrationEntry, Edge, GraphConfig, Person } from "./schema.js";
import { interactionFactorFor } from "./scoring.js";

const CONFIRM_STEP = 0.2;
const DISPROVE_STEP = 0.3;
const MIN_FACTOR = 0.05;
const MAX_FACTOR = 1;

/** Nudges a factor toward 1 on confirm, toward 0 on disprove. Clamped to [MIN_FACTOR, MAX_FACTOR]. */
export function nudgeFactor(current: number, outcome: CalibrationEntry["outcome"]): number {
  const next =
    outcome === "confirmed"
      ? current + (MAX_FACTOR - current) * CONFIRM_STEP
      : current - current * DISPROVE_STEP;
  return Math.max(MIN_FACTOR, Math.min(MAX_FACTOR, Math.round(next * 1000) / 1000));
}

/**
 * Replays calibration entries against the edges they reference, nudging the
 * interaction-factor key for that edge's role pair. Returns a new config;
 * the input config is not mutated.
 */
export function applyCalibration(
  config: GraphConfig,
  edges: Edge[],
  people: Person[],
  entries: CalibrationEntry[],
): GraphConfig {
  const edgesById = new Map(edges.map((e) => [e.id, e]));
  const peopleById = new Map(people.map((p) => [p.id, p]));
  const factors = { ...config.interactionFactors };

  for (const entry of entries) {
    const edge = edgesById.get(entry.edgeId);
    if (!edge) continue;
    const from = peopleById.get(edge.from);
    const to = peopleById.get(edge.to);
    if (!from || !to) continue;

    const roleA = from.role.trim().toLowerCase();
    const roleB = to.role.trim().toLowerCase();
    const forwardKey = `${roleA} x ${roleB}`;
    const backwardKey = `${roleB} x ${roleA}`;
    const key = forwardKey in factors ? forwardKey : backwardKey in factors ? backwardKey : forwardKey;

    const current = interactionFactorFor(from, to, { ...config, interactionFactors: factors });
    factors[key] = nudgeFactor(current, entry.outcome);
  }

  return { ...config, interactionFactors: factors };
}
