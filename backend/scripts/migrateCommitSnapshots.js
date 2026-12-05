import dotenv from "dotenv";
import mongoose from "mongoose";
import Commit from "../models/commitModel.js";
import { diffCommitSnapshots, resolveCommitSnapshot } from "../utils/commitDiff.js";

dotenv.config({ quiet: true });

async function migrateCommitSnapshots() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not set in backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const commits = await Commit.find().sort({ repository: 1, createdAt: 1, _id: 1 });
  const snapshots = new Map();
  const previousByRepo = new Map();
  let migrated = 0;

  for (const commit of commits) {
    const repoId = String(commit.repository);
    const previous = previousByRepo.get(repoId);
    const parentId = commit.parent ? String(commit.parent) : previous?.id;
    const parentSnapshot = parentId
      ? snapshots.get(parentId) || previous?.snapshot || []
      : [];
    const snapshot = await resolveCommitSnapshot(commit, parentSnapshot);
    const changes = diffCommitSnapshots(parentSnapshot, snapshot);

    commit.parent = parentId || null;
    commit.snapshot = snapshot;
    commit.snapshotVersion = 1;
    commit.fileCount = changes.length;
    commit.additions = changes.reduce((total, file) => total + file.additions, 0);
    commit.deletions = changes.reduce((total, file) => total + file.deletions, 0);
    await commit.save();

    snapshots.set(String(commit._id), snapshot);
    previousByRepo.set(repoId, { id: String(commit._id), snapshot });
    migrated += 1;
  }

  console.log(`Migrated snapshots for ${migrated} commit(s).`);
}

migrateCommitSnapshots()
  .catch((error) => {
    console.error("Commit snapshot migration failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
