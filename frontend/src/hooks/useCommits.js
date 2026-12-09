import { useCallback, useEffect, useState } from "react";
import { getRepositoryCommits } from "../api/repositories";
import { getCommitsForRepo } from "../seed/seed";
import { seedDataEnabled } from "../utils/seedData";

const commitsCache = new Map(); // repoId -> commits
const isMongoId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || ""));

export default function useCommits(repoId, external) {
  const [commits, setCommits] = useState(
    () =>
      commitsCache.get(repoId) ??
      (seedDataEnabled && !isMongoId(repoId)
        ? getCommitsForRepo(repoId) || []
        : []),
  );
  const [loading, setLoading] = useState(() => isMongoId(repoId) && !commitsCache.has(repoId));
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!isMongoId(repoId)) {
      if (seedDataEnabled) {
        setCommits(getCommitsForRepo(repoId) || []);
        setError("");
      } else {
        setCommits([]);
        setError("Repository not found.");
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const { data } = await getRepositoryCommits(repoId);
      const list = Array.isArray(data) ? data : data.commits || [];
      commitsCache.set(repoId, list);
      setCommits(list);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't load commits. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [repoId]);

  useEffect(() => {
    if (external || !repoId) return;
    // show cached data immediately when repoId changes
    if (commitsCache.has(repoId)) setCommits(commitsCache.get(repoId));
    reload().catch((err) => {
      console.error("useCommits reload failed", err);
      setLoading(false);
    });
  }, [repoId, reload, external]);

  return external || { commits, loading, error, reload };
}
