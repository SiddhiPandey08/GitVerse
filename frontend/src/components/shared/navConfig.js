// navConfig.js — Single source of truth for repository navigation routes, icons, and labels.

export const REPO_TABS = [
  {
    id: "code",
    label: "Code",
    subLabel: "Files & Tree",
    icon: "repository",
    path: (repoId) => `/repositories/${repoId}/code`,
  },
  {
    id: "commits",
    label: "Commits",
    subLabel: "Diff & Snapshots",
    icon: "commit",
    path: (repoId) => `/repositories/${repoId}/commits`,
  },
  {
    id: "issues",
    label: "Issues",
    subLabel: "Issues & Collabs",
    icon: "issue",
    path: (repoId) => `/repositories/${repoId}/issues`,
  },
  {
    id: "channels",
    label: "Channels",
    subLabel: "Channels & .gitV",
    icon: "channel",
    path: (repoId) => `/repositories/${repoId}/channels`,
  },
  {
    id: "collaborators",
    label: "Collaborators",
    subLabel: "Team & Permissions",
    icon: "collaborators",
    path: (repoId) => `/repositories/${repoId}/collaborators`,
  },
];

export const VALID_REPO_TABS = REPO_TABS.map((t) => t.id);

export function getTabConfig(tabId) {
  return REPO_TABS.find((t) => t.id === tabId) || REPO_TABS[0];
}
