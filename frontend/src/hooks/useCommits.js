import { useCallback, useEffect, useState } from "react";
import { getRepositoryCommits } from "../api/repositories";
import { getCommitsForRepo } from "../seed/seed";

const commitsCache = new Map(); // repoId -> commits
const isMongoId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id || ""));

export default function useCommits(repoId, external) {
  const [commits, setCommits] = useState(
    () =>
      commitsCache.get(repoId) ??
      (isMongoId(repoId) ? null : getCommitsForRepo(repoId) || []),
  );
  const [loading, setLoading] = useState(
    () => isMongoId(repoId) && !commitsCache.has(repoId),
  );

  const reload = useCallback(async () => {
    if (!isMongoId(repoId)) return;
    const { data } = await getRepositoryCommits(repoId);
    const list = Array.isArray(data) ? data : data.commits || [];
    commitsCache.set(repoId, list);
    setCommits(list);
    setLoading(false);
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

  return external || { commits, loading, reload };
}
