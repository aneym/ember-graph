import { z } from "zod";

export const EdgeState = z.enum(["verified", "inferred"]);
export type EdgeState = z.infer<typeof EdgeState>;

export const PersonSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string().default(""),
  company: z.string().default(""),
  linkedin: z.string().optional(),
  avatar: z.string().optional(),
  isHub: z.boolean().default(false),
});
export type Person = z.infer<typeof PersonSchema>;

export const EdgeSchema = z.object({
  id: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  state: EdgeState,
  basis: z.string().default(""),
  overlapMonths: z.number().min(0).default(0),
  companySizeFactor: z.number().min(0).max(1).default(1),
  citations: z.array(z.string()).default([]),
  score: z.number().min(0).max(1).optional(),
});
export type Edge = z.infer<typeof EdgeSchema>;

export const CalibrationEntrySchema = z.object({
  edgeId: z.string(),
  outcome: z.enum(["confirmed", "disproved"]),
  timestamp: z.string(),
});
export type CalibrationEntry = z.infer<typeof CalibrationEntrySchema>;

export const GraphConfigSchema = z.object({
  priorFormula: z
    .string()
    .default("min(overlap_months/24, 1) x company_size_factor x interaction_factor"),
  interactionFactors: z.record(z.string(), z.number().min(0).max(1)).default({
    default: 0.5,
  }),
});
export type GraphConfig = z.infer<typeof GraphConfigSchema>;

export const WarmPathScoreSchema = z.object({
  personId: z.string(),
  score: z.number().min(0).max(1),
  path: z.array(z.string()),
});
export type WarmPathScore = z.infer<typeof WarmPathScoreSchema>;

export const GraphDocumentSchema = z.object({
  version: z.literal(1),
  generated: z.string(),
  hub: z.object({ personId: z.string().optional(), name: z.string().optional() }).default({}),
  people: z.array(PersonSchema).default([]),
  edges: z.array(EdgeSchema).default([]),
  config: GraphConfigSchema.default({}),
  warmPaths: z.array(WarmPathScoreSchema).default([]),
});
export type GraphDocument = z.infer<typeof GraphDocumentSchema>;

export function emptyGraph(): GraphDocument {
  return GraphDocumentSchema.parse({
    version: 1,
    generated: new Date().toISOString(),
    hub: {},
    people: [],
    edges: [],
    config: {},
    warmPaths: [],
  });
}

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export function validateGraph(input: unknown): ValidationResult {
  const result = GraphDocumentSchema.safeParse(input);
  if (result.success) {
    return { valid: true, issues: [] };
  }
  return {
    valid: false,
    issues: result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  };
}
