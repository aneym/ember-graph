import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export interface UserConfig {
  keys: Partial<Record<"exa" | "proxycurl" | "apollo" | "openai" | "anthropic", string>>;
}

const CONFIG_DIR = join(homedir(), ".embergraph");
const CONFIG_PATH = join(CONFIG_DIR, "config.json");

export function userConfigPath(): string {
  return CONFIG_PATH;
}

export function readUserConfig(): UserConfig {
  if (!existsSync(CONFIG_PATH)) return { keys: {} };
  try {
    return JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
  } catch {
    return { keys: {} };
  }
}

export function writeUserConfig(config: UserConfig): void {
  if (!existsSync(CONFIG_DIR)) mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
  chmodSync(CONFIG_PATH, 0o600);
}

/** Resolves a BYOK key: user config file first, then the matching env var. */
export function resolveKey(provider: keyof UserConfig["keys"]): string | undefined {
  const config = readUserConfig();
  if (config.keys[provider]) return config.keys[provider];
  const envName = `EMBERGRAPH_${provider.toUpperCase()}_KEY`;
  return process.env[envName];
}
