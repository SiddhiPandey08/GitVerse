// clone.js — CLI controller: `gitv clone <repoId> [--api <url>]`
// = create folder + init + login (if needed) + pull.

import fs from "fs";
import path from "path";
import axios from "axios";
import { initRepo } from "./init.js";
import { loginCli } from "./login.js";
import { pullChanges } from "./pull.js";
import { readConfig } from "./gitvConfig.js";

const DEFAULT_API = "http://127.0.0.1:3000";
const WAKE_NOTE =
  "If the server is on a free Render plan, it can take up to a minute to wake up on the first request.";

const normalizeUrl = (url) => String(url).trim().replace(/\/+$/, "");

function safeFolderName(name, fallback) {
  const cleaned = String(name || "")
    .replace(/[\\/:*?"<>|]/g, "-")
    .trim()
    .replace(/^\.+/, "");
  return cleaned || fallback;
}

// Best-effort repo name lookup. Returns null for private/unauthenticated repos
// (caller falls back to the repoId). Throws a friendly Error for fatal cases.
async function fetchRepoName(apiUrl, repoId) {
  try {
    const { data } = await axios.get(`${apiUrl}/repositories/${repoId}`, {
      timeout: 70000, // covers a cold Render start
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const repo = data?.repository || data;
    return repo?.name || null;
  } catch (err) {
    const status = err.response?.status;
    if (status === 404) {
      throw new Error(
        `repository "${repoId}" was not found on ${apiUrl}. Check the repoId.`,
      );
    }
    if (!err.response) {
      throw new Error(
        `cannot reach ${apiUrl} (${err.code || err.message}). ${WAKE_NOTE}`,
      );
    }
    return null; // 401/403 (private) or an unexpected reply: don't block the clone
  }
}

export async function cloneRepo(repoId, { api } = {}) {
  if (!repoId) {
    console.error("Usage: gitv clone <repoId> [--api <url>]");
    process.exitCode = 1;
    return;
  }
  // Same check init uses, done up front so we fail before touching the network or disk.
  if (!/^[0-9a-fA-F]{24}$/.test(repoId)) {
    console.error(
      "That doesn't look like a repository ID. Copy the 24-character id from the repository URL.",
    );
    process.exitCode = 1;
    return;
  }

  // Flag > env > default. (Inside the folder, getApiUrl() takes over.)
  const apiUrl = normalizeUrl(api || process.env.GITV_API_URL || DEFAULT_API);
  if (!/^https?:\/\//i.test(apiUrl)) {
    console.error(
      "--api must be a full URL, e.g. https://your-api.onrender.com",
    );
    process.exitCode = 1;
    return;
  }

  const startDir = process.cwd();
  let targetDir = null;
  let createdFolder = false;

  // Stops the clone, cleans up a folder we created, and reports the reason.
  const abort = async (message) => {
    process.exitCode = 1;
    if (message) console.error(`Clone failed: ${message}`);
    process.chdir(startDir);
    if (createdFolder && targetDir) {
      await fs.promises
        .rm(targetDir, { recursive: true, force: true })
        .catch(() => {});
    }
  };

  try {
    console.log(`Contacting ${apiUrl} ...`);
    const name = await fetchRepoName(apiUrl, repoId);

    let folderName = safeFolderName(name, repoId);
    targetDir = path.resolve(startDir, folderName);

    if (fs.existsSync(targetDir)) {
      const isDir = fs.statSync(targetDir).isDirectory();
      if (!isDir || fs.readdirSync(targetDir).length > 0) {
        console.error(
          `Cannot clone: "${folderName}" already exists and is not empty. Move it or run the command somewhere else.`,
        );
        process.exitCode = 1;
        return;
      }
    } else {
      await fs.promises.mkdir(targetDir, { recursive: true });
      createdFolder = true;
    }

    process.chdir(targetDir);
    console.log(`Cloning into "${folderName}" ...`);

    // 1. init. Only save apiUrl when the user passed --api.
    await initRepo(repoId, { api });
    if (process.exitCode) return abort(); // init already printed its error

    // 2. login if there is no saved token yet.
    if (!readConfig()?.token) {
      console.log("Log in to continue:");
      await loginCli();
      if (process.exitCode || !readConfig()?.token) return abort(); // login printed its error
    }
    // after the login block, before pull
    if (!name) {
      const authedName = await fetchRepoName(
        apiUrl,
        repoId,
        readConfig()?.token,
      );
      const better = safeFolderName(authedName, repoId);
      if (better !== folderName) {
        const newDir = path.resolve(startDir, better);
        if (!fs.existsSync(newDir)) {
          process.chdir(startDir); // can't rename the cwd on Windows
          await fs.promises.rename(targetDir, newDir);
          targetDir = newDir;
          folderName = better;
          process.chdir(targetDir);
        }
      }
    }

    // 3. pull. Errors are printed by pull itself and set process.exitCode.
    await pullChanges();
    if (process.exitCode) {
      console.error(
        `Clone finished with errors. Fix the issue above, then run \`gitv pull\` inside "${folderName}".`,
      );
      return; // keep the folder: init + login succeeded, so a re-pull can resume
    }

    console.log(`\nDone. Next:\n  cd ${folderName}`);
  } catch (err) {
    await abort(err.message);
  } finally {
    try {
      process.chdir(startDir);
    } catch {}
  }
}
