import fs from "fs";
import path from "path";

function getConfigPath() {
  return path.join(path.resolve(process.cwd(), ".gitV"), "config.json");
}

export function readConfig() {
  const configPath = getConfigPath();
  if (!fs.existsSync(configPath)) return null;
  return JSON.parse(fs.readFileSync(configPath, "utf-8"));
}

export function requireAuth() {
  const config = readConfig();
  if (!config) {
    console.error(
      "No .gitV repository found here. Run `gitv init <repoId>` first.",
    );
    return null;
  }
  if (!config.token || !config.userId) {
    console.error("Not logged in. Run `gitv login` first.");
    return null;
  }
  return config;
}
