import { structuredPatch } from "diff";
import { s3, S3_BUCKET } from "../config/aws-config.js";

export async function resolveCommitSnapshot(commit, parentSnapshot = []) {
  if (commit.snapshotVersion === 1) {
    return (commit.snapshot || []).map(({ path, content }) => ({
      path,
      content,
    }));
  }

  const state = new Map(parentSnapshot.map(({ path, content }) => [path, content]));
  for (const key of commit.files || []) {
    const result = await s3
      .getObject({ Bucket: S3_BUCKET, Key: key })
      .promise();
    if (!result.Body) {
      throw new Error(`Stored file content is unavailable for ${key}`);
    }
    state.set(key.split("/").pop(), result.Body.toString("utf8"));
  }
  for (const path of commit.removedFiles || []) {
    state.delete(path);
  }

  return [...state].map(([path, content]) => ({ path, content }));
}

export function diffCommitSnapshots(parentSnapshot = [], snapshot = []) {
  const before = new Map(parentSnapshot.map(({ path, content }) => [path, content]));
  const after = new Map(snapshot.map(({ path, content }) => [path, content]));
  const paths = new Set([...before.keys(), ...after.keys()]);
  const files = [];

  for (const path of paths) {
    const hasBefore = before.has(path);
    const hasAfter = after.has(path);
    const oldContent = before.get(path) || "";
    const newContent = after.get(path) || "";
    if (hasBefore === hasAfter && oldContent === newContent) continue;

    const status = !hasBefore ? "added" : !hasAfter ? "deleted" : "modified";
    const patch = structuredPatch(
      path,
      path,
      oldContent,
      newContent,
      "",
      "",
      { context: 3 },
    );
    const hunks = patch.hunks.map((hunk) => ({
      oldStart: hunk.oldStart,
      oldLines: hunk.oldLines,
      newStart: hunk.newStart,
      newLines: hunk.newLines,
      lines: hunk.lines,
    }));
    let additions = 0;
    let deletions = 0;
    for (const hunk of hunks) {
      additions += hunk.lines.filter((line) => line.startsWith("+")).length;
      deletions += hunk.lines.filter((line) => line.startsWith("-")).length;
    }
    files.push({ path, status, additions, deletions, hunks });
  }

  return files;
}

export async function extendSnapshot(
  parentSnapshot,
  files,
  removedFiles = [],
  filePaths = {},
) {
  const state = new Map(parentSnapshot.map(({ path, content }) => [path, content]));
  for (const key of files) {
    const result = await s3
      .getObject({ Bucket: S3_BUCKET, Key: key })
      .promise();
    if (!result.Body) {
      throw new Error(`Stored file content is unavailable for ${key}`);
    }
    state.set(filePaths[key] || key.split("/").pop(), result.Body.toString("utf8"));
  }
  for (const path of removedFiles) {
    state.delete(path);
  }
  return [...state].map(([path, content]) => ({ path, content }));
}
