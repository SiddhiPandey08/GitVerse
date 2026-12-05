// apiConfig.js — single place that CLI controllers read the server base URL from.
// GITV_API_URL lets users point the CLI at staging or production without touching
// source code.  Defaults to 127.0.0.1 (not localhost) to avoid IPv6 stall on Node 18+.

// Returns the base URL all CLI controllers use when talking to the GitVerse API.
// The repository config provides a per-project fallback for the CLI.
import { readConfig } from "./gitvConfig.js";

export function getApiUrl() {
  if (process.env.GITV_API_URL) return process.env.GITV_API_URL;
  const configuredApiUrl = readConfig()?.apiUrl;
  return configuredApiUrl || "http://127.0.0.1:3000";
}
