// init.js — CLI controller: creates the .gitV folder structure and links it to a repo.
// Optionally saves the API URL (--api) in .gitV/config.json so later commands in this
// folder (login, add, commit, push, pull) talk to the right server without env vars.

import fs from "fs";
import path from "path";

const normalizeApiUrl = (url) =>
  String(url || "")
    .trim()
    .replace(/\/+$/, "");

export async function initRepo(repoId, { api } = {}) {
  if (!repoId) {
    console.error(
      "A repository ID is required. Usage: gitv init <repoId> [--api <url>]",
    );
    process.exitCode = 1;
    return;
  }
  if (!/^[0-9a-fA-F]{24}$/.test(repoId)) {
    console.error(
      "That doesn't look like a repository ID. Copy the 24-character id from the repository URL.",
    );
    process.exitCode = 1;
    return;
  }

  let apiUrl = "";
  if (api) {
    apiUrl = normalizeApiUrl(api);
    if (!/^https?:\/\//i.test(apiUrl)) {
      console.error(
        "--api must be a full URL, e.g. https://your-api.onrender.com",
      );
      process.exitCode = 1;
      return;
    }
  }

  const repoPath = path.resolve(process.cwd(), ".gitV");
  const commitsPath = path.join(repoPath, "commits");
  const configPath = path.join(repoPath, "config.json");

  try {
    await fs.promises.mkdir(repoPath, { recursive: true });
    await fs.promises.mkdir(commitsPath, { recursive: true });

    // Merge into existing config.json so re-running init doesn't wipe a saved token.
    let existingConfig = {};
    if (fs.existsSync(configPath)) {
      existingConfig = JSON.parse(
        await fs.promises.readFile(configPath, "utf-8"),
      );
    }

    // Strip any leftover bucket field from older config versions.
    const { bucket: _b, ...rest } = existingConfig;
    const updatedConfig = { ...rest, repoId, ...(apiUrl ? { apiUrl } : {}) };

    await fs.promises.writeFile(
      configPath,
      JSON.stringify(updatedConfig, null, 2),
    );

    console.log(`Repository initialized and linked to repo ${repoId}.`);
    if (apiUrl) console.log(`API URL saved for this folder: ${apiUrl}`);
  } catch (err) {
    console.error("Error initializing repository:", err.message || err);
    process.exitCode = 1;
  }
}
