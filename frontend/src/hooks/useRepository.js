import { useCallback, useEffect, useState } from "react";
import { getRepository } from "../api/repositories";
import { getRepoById } from "../seed/seed";
import { seedDataEnabled } from "../utils/seedData";

const repoCache = new Map(); // repoId -> repository data

export default function useRepository(repoId) {
  const [state, setState] = useState(() => {
    const cached = repoCache.get(repoId);
    return cached
      ? { data: cached, loading: false, error: "" }
      : { data: null, loading: true, error: "" };
  });

  const load = useCallback(async () => {
    if (!repoId) {
      setState({ data: null, loading: false, error: "Repository not found." });
      return;
    }

    const cached = repoCache.get(repoId);
    if (cached) {
      // show cached data instantly, refresh quietly in the background
      setState({ data: cached, loading: false, error: "" });
    } else {
      setState((current) => ({ ...current, loading: true, error: "" }));
    }

    const seedRepo = seedDataEnabled ? getRepoById(repoId) : null;

    try {
      const isMongoId = /^[0-9a-fA-F]{24}$/.test(repoId);
      if (!isMongoId && seedRepo) {
        setState({ data: seedRepo, loading: false, error: "" });
        return;
      }

      const response = await getRepository(repoId);
      const repoData =
        response.data?.repository ||
        response.data ||
        (seedDataEnabled ? seedRepo : null);
      if (!repoData) {
        setState({
          data: null,
          loading: false,
          error: "Repository not found, or you don't have access",
        });
        return;
      }
      repoCache.set(repoId, repoData);
      setState({ data: repoData, loading: false, error: "" });
    } catch (error) {
      if (error.response?.status === 404) repoCache.delete(repoId);
      else if (repoCache.has(repoId)) return; // keep showing cached data if a background refresh fails

      setState({
        data: null,
        loading: false,
        error:
          error.response?.status === 404
            ? "Repository not found, or you don't have access"
            : "Couldn't load this repository. Please try again.",
      });
    }
  }, [repoId]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
