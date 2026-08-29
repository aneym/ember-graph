import type { Person } from "@embergraph/core";
import { resolveKey } from "../config.js";
import { loadGraph, saveGraph } from "../graph-io.js";

export type EnrichmentProvider = "exa" | "proxycurl" | "apollo";

/**
 * Patches missing fields on a person via a BYOK provider. Real provider API
 * shapes drift over time and aren't verified here — this is a thin,
 * fail-open seam: any network or parsing error skips that person instead of
 * aborting the run.
 */
async function enrichWithExa(person: Person, apiKey: string): Promise<Partial<Person>> {
  try {
    const response = await fetch("https://api.exa.ai/search", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ query: `${person.name} ${person.company}`, numResults: 1 }),
    });
    if (!response.ok) return {};
    const data = (await response.json()) as { results?: Array<{ url?: string }> };
    const url = data.results?.[0]?.url;
    return url && !person.linkedin ? { linkedin: url } : {};
  } catch {
    return {};
  }
}

const PROVIDERS: Record<EnrichmentProvider, (person: Person, key: string) => Promise<Partial<Person>>> = {
  exa: enrichWithExa,
  proxycurl: async () => ({}),
  apollo: async () => ({}),
};

export interface EnrichOptions {
  dir: string;
  provider: EnrichmentProvider;
}

export async function runEnrich(options: EnrichOptions): Promise<void> {
  const apiKey = resolveKey(options.provider);
  if (!apiKey) {
    console.log(
      `No ${options.provider} API key configured. Set it via "eg init" or the EMBERGRAPH_${options.provider.toUpperCase()}_KEY env var. Skipping enrichment.`,
    );
    return;
  }

  const graph = loadGraph(options.dir);
  const enrichFn = PROVIDERS[options.provider];
  let patched = 0;

  for (let i = 0; i < graph.people.length; i++) {
    const person = graph.people[i];
    if (!person) continue;
    const patch = await enrichFn(person, apiKey);
    if (Object.keys(patch).length > 0) {
      graph.people[i] = { ...person, ...patch };
      patched++;
    }
  }

  saveGraph(options.dir, graph);
  console.log(`Enrichment via ${options.provider} complete. ${patched} people updated.`);
}
