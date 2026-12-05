import assert from "node:assert/strict";
import test from "node:test";
import { diffCommitSnapshots } from "./commitDiff.js";

test("diffs per-file snapshot additions, modifications, and deletions", () => {
  const files = diffCommitSnapshots(
    [
      { path: "unchanged.txt", content: "same\n" },
      { path: "modified.txt", content: "old\n" },
      { path: "deleted.txt", content: "gone\n" },
    ],
    [
      { path: "unchanged.txt", content: "same\n" },
      { path: "modified.txt", content: "new\n" },
      { path: "added.txt", content: "hello\n" },
    ],
  );

  assert.deepEqual(
    files.map(({ path, status, additions, deletions }) => ({
      path,
      status,
      additions,
      deletions,
    })),
    [
      { path: "modified.txt", status: "modified", additions: 1, deletions: 1 },
      { path: "deleted.txt", status: "deleted", additions: 0, deletions: 1 },
      { path: "added.txt", status: "added", additions: 1, deletions: 0 },
    ],
  );
  assert.ok(files.every((file) => Array.isArray(file.hunks)));
});

test("treats a first commit as additions and skips unchanged files", () => {
  const files = diffCommitSnapshots(
    [],
    [{ path: "first.txt", content: "first\n" }],
  );

  assert.equal(files.length, 1);
  assert.equal(files[0].status, "added");
  assert.equal(files[0].additions, 1);
  assert.equal(files[0].deletions, 0);
});
