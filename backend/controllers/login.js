// login.js — CLI controller: authenticates against the API and saves the JWT locally.
// The API URL comes from apiConfig.js (env var, then .gitV/config.json, then localhost).

import fs from "fs";
import path from "path";
import axios from "axios";
import { getApiUrl } from "./apiConfig.js";

const isLocal = (url) => /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(url);

// Logs the user in via the GitVerse API and saves the token to .gitV/config.json.
// Credentials can come from --email/--password flags, GITVERSE_EMAIL/PASSWORD env
// vars, or an interactive prompt.
export async function loginCli({ email, password } = {}) {
  const repoPath = path.resolve(process.cwd(), ".gitV");
  const configPath = path.join(repoPath, "config.json");

  if (!fs.existsSync(repoPath)) {
    console.error(
      "No .gitV repository found here. Run `gitv init <repoId>` first.",
    );
    process.exitCode = 1;
    return;
  }

  email = email || process.env.GITVERSE_EMAIL;
  password = password || process.env.GITVERSE_PASSWORD;

  // Only load the prompt library if we actually need to prompt.
  if (!email || !password) {
    const { input, password: passwordPrompt } =
      await import("@inquirer/prompts");
    if (!email) email = await input({ message: "Email:" });
    if (!password) {
      password = await passwordPrompt({ message: "Password:", mask: "*" });
    }
  }

  const apiUrl = getApiUrl();
  if (!isLocal(apiUrl)) {
    console.log(
      `Signing in to ${apiUrl} (the first request can take up to a minute if the server was idle)...`,
    );
  }

  try {
    // Long timeout: free hosting tiers sleep when idle and take ~50s to wake up.
    const response = await axios.post(
      `${apiUrl}/users/login`,
      { email, password },
      { timeout: 90000 },
    );

    const { token, userId } = response.data;

    // Merge into existing config.json so repoId/apiUrl from `init` survive.
    let existingConfig = {};
    if (fs.existsSync(configPath)) {
      existingConfig = JSON.parse(
        await fs.promises.readFile(configPath, "utf-8"),
      );
    }

    await fs.promises.writeFile(
      configPath,
      JSON.stringify({ ...existingConfig, token, userId }, null, 2),
    );

    console.log("Logged in successfully.");
  } catch (error) {
    const unreachable = [
      "ECONNREFUSED",
      "ENOTFOUND",
      "ECONNABORTED",
      "ETIMEDOUT",
    ];
    if (unreachable.includes(error.code)) {
      console.error(
        isLocal(apiUrl)
          ? `Login failed: cannot reach ${apiUrl}. Start the server with \`npm start\` in the backend folder, or set the API URL with \`gitv init <repoId> --api <url>\`.`
          : `Login failed: cannot reach ${apiUrl}. Check the URL and your connection, then try again.`,
      );
    } else {
      console.error(
        "Login failed:",
        error.response?.data?.message || error.message,
      );
    }
    process.exitCode = 1;
  }
}
