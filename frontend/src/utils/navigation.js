// navigation.js — Unified navigation utilities across Sidebar and RepositoryDetails.

export const goToRepoPage = (navigate, repoId, page = "code") => {
  if (!repoId) return;
  navigate(`/repositories/${repoId}/${page}`);
};

export const getRepoTabUrl = (repoId, page = "code") =>
  `/repositories/${repoId}/${page}`;

export const openRepo = (navigate, repo, onDemoRepository, tab) => {
  const repoId = String(repo?._id || "");
  if (!/^[0-9a-fA-F]{24}$/.test(repoId)) {
    onDemoRepository?.();
    return false;
  }
  navigate(`/repositories/${repoId}${tab ? `/${tab}` : ""}`);
  return true;
};
