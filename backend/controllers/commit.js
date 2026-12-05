// commit.js — CLI controller: stages a local commit and writes commit.json.
// The --review flag marks the commit as wanting a code review; push.js reads
// this flag and forwards it to the server.

import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

// Creates a local commit from whatever is currently in the staging area.
// Accepts an options object so the yargs handler can pass --review through
// without changing the public API signature used by the rest of the CLI.
// The review flag is stored in commit.json so push.js can read it later.
export async function commitChanges(message, { review = false } = {}) {
  const repoPath = path.resolve(process.cwd(), ".gitV");
  const stagingPath = path.join(repoPath, "staging");
  const commitsPath = path.join(repoPath, "commits");

  let commitDir;
  try {
    // Check for staged files BEFORE creating anything, so a failed commit
    // never leaves an empty commit folder behind.
    const files = fs.existsSync(stagingPath)
      ? await fs.promises.readdir(stagingPath)
      : [];
    if (files.length === 0) {
      console.error(
        "Nothing to commit. Use `add <file>` to stage changes first.",
      );
      process.exitCode = 1;
      return;
    }

    await fs.promises.mkdir(commitsPath, { recursive: true });
    const existingCommits = [];
    for (const id of await fs.promises.readdir(commitsPath)) {
      const commitPath = path.join(commitsPath, id);
      const metaPath = path.join(commitPath, "commit.json");
      if (!fs.existsSync(metaPath)) continue;
      try {
        const meta = JSON.parse(await fs.promises.readFile(metaPath, "utf-8"));
        existingCommits.push({ id, commitPath, meta });
      } catch {
        throw new Error(`Could not read commit metadata in ${id}`);
      }
    }
    existingCommits.sort(
      (a, b) =>
        new Date(a.meta.timestamp) - new Date(b.meta.timestamp) ||
        a.id.localeCompare(b.id),
    );

    const snapshot = new Map();
    for (const existing of existingCommits) {
      if (existing.meta.snapshotVersion === 1) snapshot.clear();
      const entries = await fs.promises.readdir(existing.commitPath, {
        withFileTypes: true,
      });
      for (const entry of entries) {
        if (entry.isFile() && entry.name !== "commit.json") {
          snapshot.set(entry.name, path.join(existing.commitPath, entry.name));
        }
      }
      for (const removedFile of existing.meta.removedFiles || []) {
        snapshot.delete(removedFile);
      }
    }

    const commitHashID = uuidv4();
    commitDir = path.join(commitsPath, commitHashID);
    await fs.promises.mkdir(commitDir, { recursive: true });

    for (const [file, source] of snapshot) {
      await fs.promises.copyFile(source, path.join(commitDir, file));
    }
    for (const file of files) {
      await fs.promises.copyFile(path.join(stagingPath, file), path.join(commitDir, file));
    }

    // Each local commit directory is a complete snapshot; changedFiles keeps
    // uploads incremental when the commit is pushed.
    await fs.promises.writeFile(
      path.join(commitDir, "commit.json"),
      JSON.stringify({
        message,
        timestamp: new Date().toISOString(),
        parent: existingCommits[existingCommits.length - 1]?.id || null,
        snapshotVersion: 1,
        changedFiles: files,
        reviewRequested: Boolean(review),
      }),
    );

    // Like git: staging is emptied, so the next commit contains only what
    // you add after this point.
    for (const file of files) {
      await fs.promises.rm(path.join(stagingPath, file), {
        recursive: true,
        force: true,
      });
    }

    const reviewNote = review ? " [review requested]" : "";
    console.log(
      `Commit ${commitHashID} created with message: "${message}" (${files.length} file${files.length === 1 ? "" : "s"})${reviewNote}`,
    );
  } catch (err) {
    // Don't leave a half-written commit behind.
    if (commitDir) {
      await fs.promises.rm(commitDir, { recursive: true, force: true });
    }
    console.error("Error committing changes:", err);
    process.exitCode = 1;
  }
}
