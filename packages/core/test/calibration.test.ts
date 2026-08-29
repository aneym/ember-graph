import { describe, expect, it } from "vitest";
import { applyCalibration, nudgeFactor } from "../src/calibration.js";
import type { CalibrationEntry, Edge, GraphConfig, Person } from "../src/schema.js";

describe("nudgeFactor", () => {
  it("moves toward 1 on confirm", () => {
    expect(nudgeFactor(0.5, "confirmed")).toBeGreaterThan(0.5);
  });

  it("moves toward 0 on disprove", () => {
    expect(nudgeFactor(0.5, "disproved")).toBeLessThan(0.5);
  });

  it("clamps within [0.05, 1]", () => {
    expect(nudgeFactor(0.99, "confirmed")).toBeLessThanOrEqual(1);
    expect(nudgeFactor(0.06, "disproved")).toBeGreaterThanOrEqual(0.05);
  });
});

describe("applyCalibration", () => {
  const people: Person[] = [
    { id: "connector", name: "Connector", role: "founder", company: "Ember", isHub: false },
    { id: "candidate", name: "Candidate", role: "exec", company: "Acme", isHub: false },
  ];
  const edges: Edge[] = [
    {
      id: "e1",
      from: "connector",
      to: "candidate",
      state: "inferred",
      basis: "",
      overlapMonths: 12,
      companySizeFactor: 1,
      citations: [],
    },
  ];
  const config: GraphConfig = {
    priorFormula: "min(overlap_months/24, 1) x company_size_factor x interaction_factor",
    interactionFactors: { "founder x exec": 0.5, default: 0.5 },
  };

  it("nudges the matching role-pair factor up on confirm without mutating the input", () => {
    const entries: CalibrationEntry[] = [{ edgeId: "e1", outcome: "confirmed", timestamp: "2026-01-01" }];
    const next = applyCalibration(config, edges, people, entries);
    expect(next.interactionFactors["founder x exec"]).toBeGreaterThan(0.5);
    expect(config.interactionFactors["founder x exec"]).toBe(0.5);
  });

  it("nudges down on disprove", () => {
    const entries: CalibrationEntry[] = [{ edgeId: "e1", outcome: "disproved", timestamp: "2026-01-01" }];
    const next = applyCalibration(config, edges, people, entries);
    expect(next.interactionFactors["founder x exec"]).toBeLessThan(0.5);
  });

  it("ignores entries for unknown edges", () => {
    const entries: CalibrationEntry[] = [{ edgeId: "missing", outcome: "confirmed", timestamp: "2026-01-01" }];
    const next = applyCalibration(config, edges, people, entries);
    expect(next.interactionFactors).toEqual(config.interactionFactors);
  });
});
