import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  ATMOSPHERES,
  WINDOW_PALETTES,
  WINDOW_STARS,
  SEEDED_USER_REPOS,
  SEEDED_COMMUNITY_REPOS,
  SEEDED_EXPLORE_FEED,
  SEEDED_CHANGELOG_UPDATES,
  SEEDED_ISSUES_AND_COLLAB,
  SEEDED_CHANNELS,
} from "../../seed/seed.js";
import {
  getAllRepositories,
  getRepositoriesForCurrentUser,
  toggleStar as apiToggleStar,
  createRepository as apiCreateRepository,
} from "../../api/repositories";
import { listChannels } from "../../api/channels";
import CommitHistory from "../repo/CommitHistory";
import RepoFiles from "../repo/RepoFiles";
import RepoIssues from "../issue/RepoIssues";
import ExploreSearch from "./ExploreSearch";
import { useAuth } from "../../authContext";
import UserMenu from "../common/UserMenu";
import { openRepo } from "../../utils/navigation";
import { seedDataEnabled } from "../../utils/seedData";
import { cloneCommand, copyToClipboard } from "../../utils/cliCommands";
import GitVerseLogo from "../shared/GitVerseLogo";
import PixelIcon from "../shared/PixelIcons";

function formatRelativeDays(isoString) {
  if (!isoString) return "Recently";
  const diffDays = Math.max(
    0,
    Math.floor((Date.now() - new Date(isoString).getTime()) / 864e5),
  );
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return `${diffDays}d ago`;
}

/**
 * ============================================================================
 * 3. ANIMATED PIXEL STUDIO WINDOW WIDGET (SIDEBAR BOTTOM)
 * ============================================================================
 */
function StudioWindowWidget({ theme, mode }) {
  const canvasRef = useRef(null);
  const [expanded, setExpanded] = useState(
    () => localStorage.getItem("komorebi_studio_window_expanded") !== "false",
  );
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  useEffect(() => {
    if (!expanded) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const vw = 240;
    const vh = 88;
    canvas.width = vw;
    canvas.height = vh;

    let trainX = -60;
    let frameTick = 0;
    let animationFrameId;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const particles = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 19) % vw,
      y: (i * 13) % vh,
      vx: -0.25 - (i % 3) * 0.1,
      vy: 0.25 + (i % 2) * 0.15,
    }));

    const renderLoop = () => {
      const isDark = mode === "dark";
      const pal = WINDOW_PALETTES[mode]?.[theme] || WINDOW_PALETTES.light.sakura;
      frameTick++;

      ctx.fillStyle = pal.sky1;
      ctx.fillRect(0, 0, vw, 30);
      ctx.fillStyle = pal.sky2;
      ctx.fillRect(0, 30, vw, 28);
      ctx.fillStyle = pal.sky3;
      ctx.fillRect(0, 58, vw, 30);

      if (isDark) {
        WINDOW_STARS.forEach((s, idx) => {
          if (Math.sin(frameTick * 0.05 + idx) > -0.3) {
            ctx.fillStyle = idx % 2 === 0 ? "#ffffff" : pal.lantern;
            ctx.fillRect(s.x, s.y, 2, 2);
          }
        });
      }

      ctx.fillStyle = pal.sun;
      ctx.fillRect(182, 16, 16, 16);
      ctx.fillRect(180, 18, 20, 12);
      if (isDark) {
        ctx.fillStyle = pal.sky1;
        ctx.fillRect(188, 15, 12, 12);
      }

      ctx.fillStyle = pal.hill;
      for (let x = 0; x < vw; x += 4) {
        const h = Math.floor(Math.sin(x * 0.025) * 7 + 18);
        ctx.fillRect(x, 68 - h, 4, h);
      }

      trainX += 0.35;
      if (trainX > vw + 30) trainX = -75;
      const tx = Math.floor(trainX);
      ctx.fillStyle = pal.train;
      ctx.fillRect(tx, 58, 56, 8);
      ctx.fillStyle = pal.lantern;
      for (let wx = 4; wx < 50; wx += 10) {
        ctx.fillRect(tx + wx, 60, 6, 3);
      }

      ctx.fillStyle = pal.ground;
      ctx.fillRect(0, 66, vw, 22);
      ctx.fillStyle = isDark ? "#09080d" : "#1f1b24";
      ctx.fillRect(24, 46, 2, 22);
      ctx.fillRect(20, 46, 8, 2);
      ctx.fillStyle = pal.lantern;
      ctx.fillRect(20, 49, 4, 5);
      if (isDark) {
        ctx.fillStyle = "rgba(255, 209, 102, 0.22)";
        ctx.fillRect(17, 46, 10, 11);
      }

      particles.forEach((p, idx) => {
        if (pal.rain) {
          p.x -= 0.3;
          p.y += 2.1;
          if (p.y > vh) {
            p.y = -4;
            p.x = Math.random() * vw;
          }
          ctx.fillStyle = pal.particle;
          ctx.fillRect(Math.floor(p.x), Math.floor(p.y), 1, 4);
        } else {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y > vh) {
            p.y = -3;
            p.x = Math.random() * vw;
          }
          if (p.x < -4) p.x = vw + 4;
          ctx.fillStyle = isDark && idx % 3 === 0 ? pal.lantern : pal.particle;
          ctx.fillRect(Math.floor(p.x), Math.floor(p.y), 2, 2);
        }
      });

      if (!reduceMotion) animationFrameId = requestAnimationFrame(renderLoop);
    };

    renderLoop();
    return () => cancelAnimationFrame(animationFrameId);
  }, [theme, mode, expanded]);

  const currentAtmo = ATMOSPHERES.find((a) => a.id === theme) || ATMOSPHERES[0];
  const moodLabel = mode === "dark" ? currentAtmo.nightMood : currentAtmo.dayMood;

  return (
    <div className="pt-2 border-t" style={{ borderColor: "var(--border-hairline)" }}>
      <div className="flex items-center justify-between px-1 mb-1.5">
        <span
          className="font-pixel text-xs font-semibold"
          style={{ color: "var(--text-secondary)" }}
        >
          Studio Window
        </span>
        <button
          type="button"
          className="btn-ghost px-1.5 py-0.5 text-xs"
          aria-expanded={expanded}
          onClick={() =>
            setExpanded((current) => {
              const next = !current;
              localStorage.setItem("komorebi_studio_window_expanded", String(next));
              return next;
            })
          }
        >
          {expanded ? "Hide" : "Show"}
        </button>
      </div>
      {expanded && (
        <div className="komorebi-card overflow-hidden">
          <div
            className="px-2 pt-1 text-xs font-mono-code"
            style={{ color: "var(--text-muted)" }}
          >
            {moodLabel}
          </div>
          <canvas
            ref={canvasRef}
            className="w-full h-24 block"
            style={{ imageRendering: "pixelated" }}
          />
          <div
            className="px-2 py-1 border-t flex items-center justify-between text-xs font-mono-code"
            style={{
              borderColor: "var(--border-hairline)",
              backgroundColor: "var(--bg-surface)",

              color: "var(--text-muted)",
            }}
          >
            <span
              style={{
                color: online ? "var(--accent-secondary)" : "var(--btn-danger)",
              }}
            >
              ● {online ? "now studying" : "offline"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * ============================================================================
 * 4. MAIN GITVERSE / KOMOREBI DASHBOARD (WIRED TO SEED.JS SCHEMA)
 * ============================================================================
 */
export default function Dashboard() {
  const { currUser } = useAuth();
  const currentUserId = currUser?._id || currUser?.id || "";
  const currentUsername = currUser?.username || "";
  const [exploreQuery, setExploreQuery] = useState("");
  const navigate = useNavigate();
  const { section: sectionParam, channelId: channelIdParam } = useParams();

  // Valid sections for the left-nav
  const VALID_SECTIONS = [
    "repositories",
    "explore",
    "snapshots",
    "commits",
    "code",
    "issues",
    "studio",
    "channels",
    "collaborators",
  ];

  // Derive activeNav from the URL param so the URL always reflects the current view.
  const activeNav = VALID_SECTIONS.includes(sectionParam)
    ? sectionParam
    : "repositories";

  // Helper: navigate to a dashboard section (updates the URL)
  const setActiveNav = useCallback(
    (section) => navigate(`/dashboard/${section}`, { replace: false }),
    [navigate],
  );

  // User Theme & Day/Night Preferences
  const [theme, setTheme] = useState(
    () => localStorage.getItem("komorebi_theme") || "sakura",
  );
  const [mode, setMode] = useState(
    () => localStorage.getItem("komorebi_mode") || "light",
  );
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Active workspace (the repo selected in the sidebar dropdown).
  // Empty string = nothing selected: the dashboard starts at workspace level.
  const [activeWorkspaceId, setActiveWorkspaceId] = useState("");

  // Last repo the user opened (used only for the "Last opened" resume chip,
  // never treated as an active selection).
  const [lastRepoId, setLastRepoId] = useState(
    () => localStorage.getItem("gitv_last_repo") || "",
  );

  // Recent channels across the user's repos (shown while no repo is selected)
  const [recentChannels, setRecentChannels] = useState([]);

  // Explore & Feed State
  const [feedItems, setFeedItems] = useState(() =>
    seedDataEnabled ? SEEDED_EXPLORE_FEED : [],
  );
  const [feedFilter, setFeedFilter] = useState("ALL"); // ALL | release | blog
  const [newPostTitle, setNewPostTitle] = useState("");
  const [newPostBody, setNewPostBody] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);

  // Seeded Repositories, Starred IDs & Filter States
  const [repositories, setRepositories] = useState([]);
  const [suggestedRepos, setSuggestedRepos] = useState([]);
  const [starredIds, setStarredIds] = useState(() => new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("ALL"); // ALL | PUBLIC | PRIVATE | COLLAB
  const [sortBy, setSortBy] = useState("updated"); // updated | name | issues
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [repoError, setRepoError] = useState("");

  // Modals & Toast Feedback
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [newRepoOpen, setNewRepoOpen] = useState(false);
  const [newRepoForm, setNewRepoForm] = useState({
    name: "",
    visibility: true,
    description: "",
  });
  const [notice, setNotice] = useState("");
  const [copiedCommand, setCopiedCommand] = useState("");

  // Channels & Meetings (live data for the studio view)
  const [channels, setChannels] = useState([]);
  const [channelsLoading, setChannelsLoading] = useState(false);
  const [channelsError, setChannelsError] = useState("");
  const [activeChannelId, setActiveChannelId] = useState(channelIdParam || null);

  // Select a repo as the active workspace and remember it as "last opened"
  const selectRepo = (repo) => {
    if (!repo?._id) return;
    setActiveWorkspaceId(repo._id);
    setLastRepoId(repo._id);
    localStorage.setItem("gitv_last_repo", repo._id);
  };

  // Apply theme & mode globally on <html>
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-mode", mode);
    localStorage.setItem("komorebi_theme", theme);
    localStorage.setItem("komorebi_mode", mode);
  }, [theme, mode]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3200);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setNewRepoOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Load repositories from the backend, with opt-in seed data for empty results.
  // (no repo is auto-selected: the user picks one explicitly)
  const fetchDashboardRepos = async () => {
    setLoadingRepos(true);
    setRepoError("");
    try {
      const [{ data }, userRepos] = await Promise.all([
        getAllRepositories(),
        getRepositoriesForCurrentUser(currentUserId),
      ]);
      const fetched =
        Array.isArray(userRepos) && userRepos.length === 0 && seedDataEnabled
          ? SEEDED_USER_REPOS
          : Array.isArray(userRepos)
            ? userRepos
            : [];
      setRepositories(fetched);
      setStarredIds(
        new Set(
          [...fetched, ...(data?.repositories || [])]
            .filter((repo) => repo.isStarred)
            .map((repo) => repo._id),
        ),
      );
      setSuggestedRepos(
        (data?.repositories || []).filter(
          (r) =>
            r.visibility === true &&
            !fetched.some((m) => String(m._id) === String(r._id)),
        ),
      );
    } catch {
      setRepositories([]);
      setSuggestedRepos([]);
      setStarredIds(new Set());
      setRepoError("Couldn't load repositories. Please try again.");
    } finally {
      setLoadingRepos(false);
    }
  };

  useEffect(() => {
    fetchDashboardRepos();
  }, []);

  // ── Fetch real channels whenever a repo is selected (sidebar + studio view) ──
  const fetchWorkspaceChannels = useCallback(
    async (repoId) => {
      // Skip fetching for seed/demo ids (no matching DB document)
      if (seedDataEnabled && repoId.startsWith("repo-") && isNaN(repoId.slice(5))) {
        setChannels(
          SEEDED_CHANNELS.map((c, i) => ({
            _id: `seed-ch-${i}`,
            name: c.name,
            unread: c.unread,
          })),
        );
        setChannelsError("");
        setChannelsLoading(false);
        return;
      }
      setChannelsLoading(true);
      setChannelsError("");
      try {
        const res = await listChannels(repoId);
        setChannels(res.data || []);
        if (channelIdParam) setActiveChannelId(channelIdParam);
      } catch {
        setChannels([]);
        setChannelsError("Couldn't load channels. Please try again.");
      } finally {
        setChannelsLoading(false);
      }
    },
    [channelIdParam],
  );

  useEffect(() => {
    if (!activeWorkspaceId) {
      setChannels([]);
      setChannelsError("");
      return;
    }
    fetchWorkspaceChannels(activeWorkspaceId);
  }, [activeWorkspaceId, fetchWorkspaceChannels]);

  // ── Recent channels across the user's repos (only needed with no repo open) ──
  useEffect(() => {
    if (activeWorkspaceId || repositories.length === 0) return;
    const mine = [...repositories]
      .filter((r) => r._id && !String(r._id).startsWith("repo-"))
      .sort(
        (a, b) =>
          new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime(),
      )
      .slice(0, 4);
    if (mine.length === 0) {
      setRecentChannels([]);
      return;
    }
    let cancelled = false;
    Promise.all(
      mine.map((r) =>
        listChannels(r._id)
          .then((res) =>
            (res.data || []).map((c) => ({ ...c, repoId: r._id, repoName: r.name })),
          )
          .catch(() => []),
      ),
    ).then((lists) => {
      if (!cancelled) setRecentChannels(lists.flat().slice(0, 6));
    });
    return () => {
      cancelled = true;
    };
  }, [repositories, activeWorkspaceId]);

  // null when no repo has been selected yet
  const activeWorkspace = repositories.find((r) => r._id === activeWorkspaceId) || null;
  const lastRepo = repositories.find((r) => r._id === lastRepoId) || null;
  const exploreRepositories = useMemo(() => {
    const isDatabaseRepo = (repo) => /^[0-9a-fA-F]{24}$/.test(String(repo?._id || ""));
    const keyOf = (repo) =>
      `${String(repo.owner?.username || repo.ownerName || "").toLowerCase()}/${String(repo.name || "").toLowerCase()}`;
    const byOwnerAndName = new Map();
    [...suggestedRepos, ...repositories]
      .filter((repo) => isDatabaseRepo(repo) && repo.visibility !== false)
      .forEach((repo) => {
        const key = keyOf(repo);
        const previous = byOwnerAndName.get(key);
        if (
          !previous ||
          (repo.starCount ?? repo.starsCount ?? 0) >
            (previous.starCount ?? previous.starsCount ?? 0)
        ) {
          byOwnerAndName.set(key, repo);
        }
      });

    if (byOwnerAndName.size > 0) return [...byOwnerAndName.values()];
    if (!seedDataEnabled) return [];
    const seedRepos = new Map();
    SEEDED_COMMUNITY_REPOS.forEach((repo) => {
      const key = keyOf(repo);
      if (!seedRepos.has(key)) seedRepos.set(key, repo);
    });
    return [...seedRepos.values()];
  }, [repositories, suggestedRepos]);

  const openDashboardRepo = (repo, tab) => {
    const opened = openRepo(
      navigate,
      repo,
      () => setNotice("Demo repository (not in your database)"),
      tab,
    );
    if (opened) selectRepo(repo);
  };

  // Filter & Sort Repositories using your Mongoose Repository fields
  const filteredRepositories = repositories
    .filter((repo) => {
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        repo.name?.toLowerCase().includes(q) ||
        repo.description?.toLowerCase().includes(q) ||
        repo.language?.toLowerCase().includes(q) ||
        repo.latestCommit?.message?.toLowerCase().includes(q);

      const isCollaborator =
        (repo.collaborators || []).length > 0 &&
        String(repo.owner?._id || repo.owner) !== String(currentUserId);
      const matchesVis =
        visibilityFilter === "ALL" ||
        (visibilityFilter === "PUBLIC" && repo.visibility === true) ||
        (visibilityFilter === "PRIVATE" && repo.visibility === false) ||
        (visibilityFilter === "COLLAB" &&
          ((repo.collaborators || []).length > 0 || isCollaborator));

      return matchesQuery && matchesVis;
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "issues")
        return (b.openIssuesCount || 0) - (a.openIssuesCount || 0);
      return (
        new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      );
    });

  const handleToggleMode = () => {
    const next = mode === "light" ? "dark" : "light";
    setMode(next);
    document.documentElement.setAttribute("data-mode", next);
    window.dispatchEvent(
      new CustomEvent("komorebi-theme-change", { detail: { theme, mode: next } }),
    );
    setNotice(next === "dark" ? "Switched to Night Mode" : "Switched to Day Mode");
  };

  const handleToggleStar = async (repo) => {
    // Optimistic update
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(repo._id)) {
        next.delete(repo._id);
      } else {
        next.add(repo._id);
      }
      return next;
    });
    // Skip real API call for seed/demo ids
    if (/^[0-9a-fA-F]{24}$/.test(String(repo._id || ""))) {
      try {
        await apiToggleStar(repo._id);
        setNotice(
          starredIds.has(repo._id) ? `Unstarred ${repo.name}` : `Starred ${repo.name}`,
        );
      } catch {
        // Revert on error
        setStarredIds((prev) => {
          const next = new Set(prev);
          if (next.has(repo._id)) next.delete(repo._id);
          else next.add(repo._id);
          return next;
        });
        setNotice("Couldn't update star — please retry.");
      }
    } else {
      setNotice(
        starredIds.has(repo._id) ? `Unstarred ${repo.name}` : `Starred ${repo.name}`,
      );
    }
  };

  const featuredCloneRepo = suggestedRepos[0] || repositories[0];
  const featuredCloneCommand = featuredCloneRepo?._id
    ? cloneCommand(featuredCloneRepo._id)
    : "";

  const handleCopyClone = async (command) => {
    try {
      await copyToClipboard(command);
      setCopiedCommand(command);
      window.setTimeout(() => setCopiedCommand(""), 1500);
      setNotice(`Copied CLI command: ${command}`);
    } catch {
      setNotice("Couldn't copy the clone command.");
    }
  };

  const handleCreateRepository = async (e) => {
    e.preventDefault();
    const cleanName = newRepoForm.name.trim().toLowerCase().replace(/\s+/g, "-");
    if (!cleanName) return;

    try {
      const res = await apiCreateRepository({
        name: cleanName,
        description:
          newRepoForm.description.trim() || "Initialized in GitVerse Studio.",
        visibility: Boolean(newRepoForm.visibility),
      });
      const created = res.data?.repository || res.data;
      if (created?._id) {
        setRepositories((prev) => [created, ...prev]);
        selectRepo(created);
        setNewRepoOpen(false);
        setNewRepoForm({ name: "", visibility: true, description: "" });
        setNotice(
          `Created ${created.name} (with #general, #collab-requests, #meetings)`,
        );
        // Navigate to the new repo
        openDashboardRepo(created);
      }
    } catch (err) {
      setNotice(err.response?.data?.message || "Failed to create repository.");
    }
  };

  const handleToggleFeedReaction = (feedId) => {
    setFeedItems((prev) =>
      prev.map((item) =>
        item.id === feedId
          ? {
              ...item,
              reacted: !item.reacted,
              reactions: item.reacted ? item.reactions - 1 : item.reactions + 1,
            }
          : item,
      ),
    );
  };

  const handlePublishDevlog = (e) => {
    e.preventDefault();
    if (!newPostTitle.trim() || !newPostBody.trim()) return;
    if (!activeWorkspace) {
      setNotice("Pick a repository first to publish a devlog");
      return;
    }
    const newEntry = {
      id: `feed-${Date.now()}`,
      type: "blog",
      author: currentUsername,
      repoName: activeWorkspace.name,
      repoId: activeWorkspace._id,
      actionText: "published a devlog",
      timeAgo: "Just now",
      version: "Studio Devlog",
      title: newPostTitle.trim(),
      callout: null,
      summary: newPostBody.trim(),
      tags: ["Devlog", activeWorkspace.language || "MERN"],
      contributors: [currentUsername[0]?.toUpperCase() || "D"],
      reactions: 1,
      reacted: true,
    };
    setFeedItems((prev) => [newEntry, ...prev]);
    setNewPostTitle("");
    setNewPostBody("");
    setComposerOpen(false);
    setNotice("✿ Published update to Explore & Feed");
  };

  const dashboardIssues = seedDataEnabled ? SEEDED_ISSUES_AND_COLLAB : [];
  const openIssueCount = dashboardIssues.filter(
    (i) => i.status === "open" || i.status === "pending",
  ).length;

  // Recent issues/collabs shown at workspace level (no repo selected).
  // Adjust the field names below if your seed objects use different ones.
  const recentIssues = dashboardIssues.slice(0, 6);
  const issueRepoId = (i) => i.repoId || i.repo?._id || i.repo || "";
  const issueRepoName = (i) =>
    repositories.find((r) => String(r._id) === String(issueRepoId(i)))?.name ||
    i.repoName ||
    i.repo?.name ||
    "";
  const openRecentIssue = (i) => {
    const rid = issueRepoId(i);
    if (!rid) return;
    localStorage.setItem("gitv_last_repo", String(rid));
    openDashboardRepo({ _id: rid, name: issueRepoName(i) }, "issues");
  };
  const openRecentChannel = (ch) => {
    localStorage.setItem("gitv_last_repo", String(ch.repoId));
    openDashboardRepo({ _id: ch.repoId, name: ch.repoName }, "channels");
  };

  const activeRepoTab = {
    code: "code",
    commits: "commits",
    issues: "issues",
    studio: "channels",
    channels: "channels",
    collaborators: "collaborators",
  }[activeNav];

  if (activeWorkspace && activeRepoTab) {
    return (
      <Navigate to={`/repositories/${activeWorkspace._id}/${activeRepoTab}`} replace />
    );
  }

  if (!currUser || !localStorage.getItem("token")) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="komorebi-shell min-h-screen flex flex-col lg:flex-row">
      {/* ====================================================================
          1. LEFT STUDIO SIDEBAR (MATCHING REFERENCE LAYOUT + SEED CHANNELS)
          ==================================================================== */}
      <aside
        className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r flex flex-col justify-between"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <div className="p-3.5 space-y-4">
          {/* Brand Logo Header */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveNav("repositories")}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <GitVerseLogo showName={false} iconClassName="w-8 h-8 shrink-0" />
              <div>
                <div className="font-pixel text-base font-bold leading-none flex items-center gap-1.5">
                  <span>GitVerse</span>
                </div>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  @{currentUsername} / studio
                </span>
              </div>
            </button>
          </div>

          {/* Collapsible Sidebar Body */}
          <div className={`${mobileMenuOpen ? "block" : "hidden"} lg:block space-y-4`}>
            {/* ACTIVE WORKSPACE Selector */}
            <div>
              <label
                className="block text-xs font-semibold uppercase tracking-wider mb-1 px-1"
                style={{ color: "var(--text-muted)" }}
              >
                Active Repository
              </label>
              <select
                value={activeWorkspaceId}
                onChange={(e) => {
                  const chosen = repositories.find((r) => r._id === e.target.value);
                  if (chosen) {
                    selectRepo(chosen);
                    setNotice(`Switched active repository to ${chosen.name}`);
                  } else {
                    setActiveWorkspaceId("");
                  }
                }}
                className="w-full komorebi-input px-2.5 py-1.5 font-mono-code text-xs font-medium cursor-pointer"
              >
                <option value="">No repo selected</option>
                {repositories.map((repo) => (
                  <option key={repo._id} value={repo._id}>
                    {repo.name}
                  </option>
                ))}
              </select>

              {/* One-click resume of the last opened repo (not an active selection) */}
              {!activeWorkspace && lastRepo && (
                <button
                  type="button"
                  onClick={() => selectRepo(lastRepo)}
                  className="komorebi-btn w-full mt-1.5 px-2 py-1 text-xs font-mono-code text-left truncate"
                  style={{ color: "var(--text-secondary)" }}
                >
                  ↺ Last opened: {lastRepo.name}
                </button>
              )}
            </div>

            {/* Primary Navigation Links (Keeping sidebar clean & compact) */}
            <nav className="space-y-1">
              <button
                type="button"
                onClick={() => setActiveNav("repositories")}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded border border-transparent cursor-pointer ${
                  activeNav === "repositories" ? "nav-item-active" : "komorebi-nav-item"
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelIcon name="repository" />
                  <span>Repositories</span>
                </span>
                <span
                  className="font-mono-code text-xs px-1.5 rounded"
                  style={{ backgroundColor: "var(--bg-subtle)" }}
                >
                  {repositories.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav("explore")}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded border border-transparent cursor-pointer ${
                  activeNav === "explore" ? "nav-item-active" : "komorebi-nav-item"
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelIcon name="explore" />
                  <span>Explore & Feed</span>
                </span>
                <span
                  className="font-mono-code text-xs px-1.5 rounded"
                  style={{
                    backgroundColor: "var(--accent-secondary-soft)",
                    color: "var(--accent-secondary)",
                  }}
                >
                  New
                </span>
              </button>

              {/* Repo-scoped: disabled until a repo is selected */}
              <button
                type="button"
                disabled={!activeWorkspace}
                title={
                  activeWorkspace
                    ? undefined
                    : "Open a repo to see its commits and files"
                }
                onClick={() => setActiveNav("commits")}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded border border-transparent ${
                  activeWorkspace ? "cursor-pointer" : "opacity-40 cursor-not-allowed"
                } ${
                  activeNav === "commits" || activeNav === "snapshots"
                    ? "nav-item-active"
                    : activeWorkspace
                      ? "komorebi-nav-item"
                      : ""
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelIcon name="commit" />
                  <span>Commits & Files</span>
                </span>
                {!activeWorkspace && (
                  <span
                    className="font-mono-code text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    open a repo
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveNav("issues")}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded border border-transparent cursor-pointer ${
                  activeNav === "issues" ? "nav-item-active" : "komorebi-nav-item"
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelIcon name="issue" />
                  <span>Issues & Collabs</span>
                </span>
                <span
                  className="font-mono-code text-xs px-1.5 rounded font-semibold"
                  style={{
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm)",
                  }}
                >
                  {openIssueCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveNav("studio")}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded border border-transparent cursor-pointer ${
                  activeNav === "studio" || activeNav === "channels"
                    ? "nav-item-active"
                    : "komorebi-nav-item"
                }`}
              >
                <span className="flex items-center gap-2">
                  <PixelIcon name="channel" />
                  <span>Channels & .gitV</span>
                </span>
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: "var(--accent-secondary)" }}
                />
              </button>
            </nav>

            {/* CHANNELS: the active repo's channels, or recent channels across repos */}
            <div
              className="pt-2 border-t"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div
                className="text-xs font-semibold uppercase tracking-wider mb-1.5 px-1"
                style={{ color: "var(--text-muted)" }}
              >
                {activeWorkspace ? "Repo Channels" : "Recent Channels"}
              </div>
              <div className="space-y-1 font-mono-code text-xs">
                {activeWorkspace && channelsError ? (
                  <div className="space-y-2 px-2">
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      {channelsError}
                    </p>
                    <button
                      type="button"
                      onClick={() => fetchWorkspaceChannels(activeWorkspace._id)}
                      className="komorebi-btn px-2 py-1 text-xs"
                    >
                      Retry
                    </button>
                  </div>
                ) : activeWorkspace ? (
                  (channels.length > 0
                    ? channels
                    : seedDataEnabled
                      ? SEEDED_CHANNELS
                      : []
                  ).map((ch) => (
                    <button
                      key={ch._id || ch.name}
                      type="button"
                      onClick={() => {
                        if (ch._id && !ch._id.startsWith("seed-ch-")) {
                          navigate(
                            `/repositories/${activeWorkspace._id}/channels?channelId=${encodeURIComponent(ch._id)}`,
                          );
                          setActiveChannelId(ch._id);
                        } else {
                          setActiveNav("studio");
                        }
                        setNotice(`Opened #${ch.name} in ${activeWorkspace.name}`);
                      }}
                      className={`w-full text-left px-2 py-1 rounded flex items-center justify-between komorebi-nav-item cursor-pointer ${activeChannelId === (ch._id || ch.name) ? "nav-item-active" : ""}`}
                    >
                      <span className="truncate"># {ch.name}</span>
                      {(ch.unread ?? 0) > 0 ? (
                        <span
                          className="text-xs px-1 rounded"
                          style={{
                            backgroundColor: "var(--accent-primary-soft)",
                            color: "var(--accent-primary)",
                          }}
                        >
                          new
                        </span>
                      ) : (
                        <span
                          className="text-xs"
                          style={{ color: "var(--text-muted)" }}
                        >
                          live
                        </span>
                      )}
                    </button>
                  ))
                ) : recentChannels.length === 0 ? (
                  <div
                    className="px-2 py-1 text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    No recent channels
                  </div>
                ) : (
                  recentChannels.map((ch) => (
                    <button
                      key={`${ch.repoId}-${ch._id}`}
                      type="button"
                      onClick={() => openRecentChannel(ch)}
                      className="w-full text-left px-2 py-1 rounded flex items-center justify-between gap-2 komorebi-nav-item cursor-pointer"
                    >
                      <span className="truncate"># {ch.name}</span>
                      <span
                        className="text-xs truncate max-w-[45%]"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {ch.repoName}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Animated Pixel Studio Window */}
            <StudioWindowWidget theme={theme} mode={mode} />
          </div>
        </div>

        {/* User Footer */}
        <div
          className="hidden lg:flex px-3.5 py-2.5 border-t items-center justify-between text-xs"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-6 h-6 rounded flex items-center justify-center font-pixel text-xs font-bold uppercase"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-primary-fg)",
              }}
            >
              {currentUsername[0]}
            </div>
            <div>
              <div className="font-semibold text-xs leading-tight">
                @{currentUsername}
              </div>
              <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                {starredIds.size} starred repos
              </div>
            </div>
          </div>
          <span
            className="font-mono-code text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            S3
          </span>
        </div>
      </aside>

      {/* ====================================================================
          2. RIGHT WORKSPACE COLUMN (TOP COMMAND BAR + MAIN CONTENT)
          ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER BAR */}
        <header
          className="px-4 sm:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
          }}
        >
          {/* Breadcrumb: the repo segment only appears once a repo is selected */}
          <div className="flex items-center gap-1.5 text-xs font-mono-code min-w-0">
            <span style={{ color: "var(--text-muted)" }}>{currentUsername}</span>
            {activeWorkspace && (
              <>
                <span style={{ color: "var(--text-muted)" }}>/</span>
                <span className="font-semibold truncate">{activeWorkspace.name}</span>
              </>
            )}
            <span style={{ color: "var(--text-muted)" }}>/</span>
            <span
              className="px-1.5 py-0.5 rounded text-xs"
              style={{
                backgroundColor: "var(--accent-primary-soft)",
                color: "var(--accent-primary)",
              }}
            >
              {activeNav}
            </span>
          </div>

          {/* Right Action Controls: Search | Appearance | Theme | New Repo */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="komorebi-btn px-2.5 py-1 text-xs flex items-center gap-2"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>Search...</span>
              <kbd
                className="font-mono-code text-xs px-1 rounded border"
                style={{
                  borderColor: "var(--border-hairline)",
                  backgroundColor: "var(--bg-canvas)",
                }}
              >
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleToggleMode}
              title={mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={
                mode === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"
              }
              className="mode-toggle-btn px-2.5 py-1 font-pixel text-xs font-bold flex items-center gap-1.5"
            >
              <span style={{ color: "var(--accent-warm)" }}>
                <PixelIcon name={mode === "dark" ? "moon" : "sun"} />
              </span>
              <span>{mode === "dark" ? "NIGHT" : "DAY"}</span>
            </button>

            {/* Theme / Palette Selector */}
            <div className="palette-menu relative">
              <button
                type="button"
                className="btn px-2.5 py-1 text-xs flex items-center gap-1.5"
                aria-expanded={paletteOpen}
                aria-haspopup="menu"
                aria-label="Select color theme"
                onClick={() => setPaletteOpen((open) => !open)}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: `var(--palette-${theme})` }}
                />
                <span>
                  {ATMOSPHERES.find((item) => item.id === theme)?.label || "Theme"}
                </span>
                <span className="text-[10px] opacity-60" aria-hidden="true">
                  ▾
                </span>
              </button>

              {paletteOpen && (
                <div className="palette-menu-list" role="menu" aria-label="Color theme">
                  <div
                    className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Color Theme
                  </div>
                  {ATMOSPHERES.map((item) => {
                    const isSelected = theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isSelected}
                        className={`btn-ghost w-full justify-between px-2.5 py-1.5 text-xs flex items-center gap-2 ${
                          isSelected ? "nav-item-active" : ""
                        }`}
                        onClick={() => {
                          setTheme(item.id);
                          setPaletteOpen(false);
                          window.dispatchEvent(
                            new CustomEvent("komorebi-theme-change", {
                              detail: { theme: item.id, mode },
                            }),
                          );
                        }}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: `var(--palette-${item.id})` }}
                          />
                          <span>{item.label}</span>
                        </span>
                        {isSelected && (
                          <span className="text-[10px]" aria-hidden="true">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setNewRepoOpen(true)}
              title="Create a new repository"
              className="komorebi-btn-primary px-3 py-1 text-xs flex items-center gap-1.5"
            >
              <PixelIcon name="plus" size={14} />
              <span>New Repo</span>
            </button>

            <UserMenu />
          </div>
        </header>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-4">
          {/* ================================================================
              VIEW 1: YOUR REPOSITORIES (SEEDED REPOS + SUGGESTED REPOS)
              ================================================================ */}
          {activeNav === "repositories" && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-pixel text-xl font-bold tracking-tight flex items-center gap-2">
                    <span>Your Repositories</span>
                    <span
                      className="text-xs font-mono-code font-normal px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: "var(--bg-subtle)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      MongoDB + MinIO
                    </span>
                  </h1>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Version-controlled snapshot repositories, collaboration requests,
                    and rooms.
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono-code">
                  <div className="komorebi-card px-3 py-1.5 flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: "var(--accent-secondary)" }}
                    />
                    <span>{repositories.length} Active Repos</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav("issues")}
                    className="komorebi-card komorebi-card-hover px-3 py-1.5 cursor-pointer"
                  >
                    <span>
                      Open Issues & Collabs: <strong>{openIssueCount}</strong>
                    </span>
                  </button>
                </div>
              </div>

              {/* Search Input + Visibility/Role Filters + Sort Dropdown */}
              <div className="komorebi-card p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="flex-1 flex items-center gap-2 komorebi-input px-3 py-1.5">
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    ⌕
                  </span>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find a repository by name, description, or commit message..."
                    className="w-full bg-transparent outline-none text-xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-xs font-mono-code cursor-pointer"
                      style={{ color: "var(--text-muted)" }}
                    >
                      <PixelIcon name="close" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { id: "ALL", label: "All" },
                      { id: "PUBLIC", label: "Public" },
                      { id: "PRIVATE", label: "Private" },
                      { id: "COLLAB", label: "Collaborating" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setVisibilityFilter(f.id)}
                        className={`komorebi-btn px-2.5 py-1 text-xs ${
                          visibilityFilter === f.id ? "btn-primary-soft" : ""
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="komorebi-input px-2.5 py-1 text-xs cursor-pointer"
                  >
                    <option value="updated">Sort: Last commit</option>
                    <option value="issues">Sort: Open issues</option>
                    <option value="name">Sort: Name (A-Z)</option>
                  </select>
                </div>
              </div>

              {/* Repository Cards List */}
              {loadingRepos ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-24 rounded"
                      style={{ backgroundColor: "var(--bg-subtle)" }}
                    />
                  ))}
                </div>
              ) : repoError ? (
                <div className="komorebi-card p-6 text-center space-y-2">
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {repoError}
                  </p>
                  <button
                    type="button"
                    onClick={fetchDashboardRepos}
                    className="komorebi-btn px-3 py-1 text-xs"
                  >
                    Retry
                  </button>
                </div>
              ) : filteredRepositories.length === 0 ? (
                <div className="komorebi-card p-8 text-center space-y-2">
                  <div
                    className="font-pixel text-lg"
                    style={{ color: "var(--accent-primary)" }}
                  >
                    <PixelIcon name="plant" size={28} />
                  </div>
                  <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {searchQuery
                      ? "No repositories match your search."
                      : "You don't have any repositories yet."}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRepositories.map((repo) => {
                    const isOwner =
                      String(repo.owner?._id || repo.owner) === String(currentUserId);
                    const isStarred = starredIds.has(repo._id);
                    const command = cloneCommand(repo._id);
                    return (
                      <div
                        key={repo._id}
                        className="komorebi-card komorebi-card-hover p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                selectRepo(repo);
                                openDashboardRepo(repo);
                              }}
                              className="font-pixel text-base font-bold hover:underline text-left cursor-pointer"
                              style={{ color: "var(--accent-primary)" }}
                            >
                              {repo.name}
                            </button>

                            <span
                              className="font-mono-code text-xs px-1.5 py-0.5 rounded border"
                              style={{
                                borderColor: "var(--border-hairline)",
                                color: "var(--text-muted)",
                              }}
                            >
                              {repo.visibility ? "Public" : "Private"}
                            </span>

                            <span
                              className="font-mono-code text-xs px-1.5 py-0.5 rounded"
                              style={{
                                backgroundColor: isOwner
                                  ? "var(--accent-secondary-soft)"
                                  : "var(--accent-warm-soft)",
                                color: isOwner
                                  ? "var(--accent-secondary)"
                                  : "var(--accent-warm)",
                              }}
                            >
                              {isOwner ? "Owner" : "Collaborator"}
                            </span>

                            {(repo.collaborators || []).length > 0 && (
                              <span
                                className="font-mono-code text-xs px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor: "var(--bg-subtle)",
                                  color: "var(--text-secondary)",
                                }}
                              >
                                +{repo.collaborators.length} collab
                              </span>
                            )}
                          </div>

                          {repo.description && (
                            <p
                              className="text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {repo.description}
                            </p>
                          )}

                          <div
                            className="flex flex-wrap items-center gap-2 pt-1 text-xs font-mono-code"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {repo.language && (
                              <span
                                className="flex items-center gap-1.5 px-1.5 py-0.5 rounded"
                                style={{
                                  backgroundColor: "var(--bg-subtle)",
                                  color: "var(--text-primary)",
                                }}
                              >
                                <span
                                  className="w-2 h-2 rounded-full"
                                  style={{
                                    backgroundColor:
                                      repo.languageColor || "var(--accent-primary)",
                                  }}
                                />
                                {repo.language}
                              </span>
                            )}
                            {repo.latestCommit?.message && (
                              <>
                                <span>•</span>
                                <span className="truncate max-w-xs">
                                  {repo.latestCommit.message}
                                </span>
                              </>
                            )}
                            <span>•</span>
                            <span>{formatRelativeDays(repo.updatedAt)}</span>
                          </div>
                        </div>

                        {/* Right Action Buttons: gitv clone | Star | Open Repo */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleCopyClone(command);
                            }}
                            onKeyDown={(event) => event.stopPropagation()}
                            className="komorebi-btn px-2.5 py-1 text-xs font-mono-code"
                            title={`Copy: ${command}`}
                          >
                            {copiedCommand === command ? "Copied" : ".gitV Clone"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStar(repo)}
                            className="komorebi-btn px-2.5 py-1 text-xs flex items-center gap-1"
                          >
                            <span
                              style={{
                                color: isStarred
                                  ? "var(--accent-warm)"
                                  : "var(--text-muted)",
                              }}
                            >
                              <PixelIcon
                                name="star"
                                size={14}
                                fill={isStarred ? "currentColor" : "none"}
                              />
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              selectRepo(repo);
                              openDashboardRepo(repo);
                            }}
                            className="komorebi-btn px-3 py-1 text-xs"
                          >
                            Open Repo
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Suggested Public Repositories */}
              {suggestedRepos.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className="text-xs font-mono-code uppercase tracking-wider"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Suggested Public Repositories
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveNav("explore")}
                      className="text-xs font-mono-code hover:underline cursor-pointer"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      Open full Explore & Feed →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {suggestedRepos.map((sug) => {
                      const isStarred = starredIds.has(sug._id);
                      const openSuggested = () => openDashboardRepo(sug);
                      return (
                        <div
                          key={sug._id}
                          role="link"
                          tabIndex={0}
                          onClick={openSuggested}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              openSuggested();
                            }
                          }}
                          className="komorebi-card komorebi-card-hover min-w-0 p-3 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="font-mono-code text-xs font-semibold truncate hover:underline"
                                style={{ color: "var(--accent-primary)" }}
                              >
                                {sug.name}
                              </span>
                              {sug.owner?.username && (
                                <span
                                  className="text-xs font-mono-code"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  @{sug.owner.username}
                                </span>
                              )}
                            </div>
                            <div
                              className="text-xs truncate"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {sug.description}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation(); // starring shouldn't navigate
                              handleToggleStar(sug);
                            }}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="komorebi-btn px-2.5 py-1 text-xs font-mono-code shrink-0"
                          >
                            <PixelIcon
                              name="star"
                              size={14}
                              fill={isStarred ? "yellow" : ""}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ================================================================
              VIEW 1B: EXPLORE & FEED (RELEASES, DEVLOGS & TRENDING REPOS)
              ================================================================ */}
          {activeNav === "explore" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Main Feed Column (Left 8 cols) */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="font-pixel text-xl font-bold tracking-tight flex items-center gap-2">
                      <span>Explore & Feed</span>
                      <span
                        className="text-xs font-mono-code font-normal px-2 py-0.5 rounded"
                        style={{
                          backgroundColor: "var(--accent-primary-soft)",
                          color: "var(--accent-primary)",
                        }}
                      >
                        Community & Devlogs
                      </span>
                    </h1>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Releases, architecture blogs, and public repositories across
                      GitVerse.
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[
                      { id: "ALL", label: "All Feed" },
                      { id: "release", label: "Releases" },
                      { id: "blog", label: "Blogs & Devlogs" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFeedFilter(tab.id)}
                        className={`komorebi-btn px-2.5 py-1 text-xs ${feedFilter === tab.id ? "btn-primary-soft" : ""}`}
                      >
                        {tab.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setComposerOpen((v) => !v)}
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      + Post Update
                    </button>
                  </div>
                </div>

                {/* Collapsible Devlog / Release Composer */}
                {composerOpen && (
                  <form
                    onSubmit={handlePublishDevlog}
                    className="komorebi-panel p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-pixel text-sm font-bold">
                        Share a Devlog or Release Note for{" "}
                        {activeWorkspace ? activeWorkspace.name : "a repository"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setComposerOpen(false)}
                        className="text-xs font-mono-code"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <PixelIcon name="close" />
                      </button>
                    </div>
                    {!activeWorkspace && (
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        Pick a repository in the sidebar before publishing.
                      </p>
                    )}
                    <input
                      type="text"
                      required
                      value={newPostTitle}
                      onChange={(e) => setNewPostTitle(e.target.value)}
                      placeholder="Headline (e.g. v1.2.0 — Faster MinIO snapshot indexing)"
                      className="w-full komorebi-input px-3 py-1.5 text-xs"
                    />
                    <textarea
                      rows={3}
                      required
                      value={newPostBody}
                      onChange={(e) => setNewPostBody(e.target.value)}
                      placeholder="Write a calm summary of what changed, architecture notes, or lessons learned..."
                      className="w-full komorebi-input px-3 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setComposerOpen(false)}
                        className="komorebi-btn px-3 py-1 text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-secondary px-3.5 py-1 text-xs"
                      >
                        Publish to Feed
                      </button>
                    </div>
                  </form>
                )}
                <ExploreSearch
                  query={exploreQuery}
                  setQuery={setExploreQuery}
                  repos={[
                    ...repositories,
                    ...suggestedRepos,
                    ...(seedDataEnabled ? SEEDED_COMMUNITY_REPOS : []),
                  ]}
                  currentUserId={currentUserId}
                  starredIds={starredIds}
                  onToggleStar={handleToggleStar}
                  onOpenRepo={(repo) => openDashboardRepo(repo)}
                  onOpenUser={(user) => user._id && navigate(`/users/${user._id}`)}
                />

                {repoError && (
                  <div className="komorebi-card p-4 flex items-center justify-between gap-3">
                    <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                      {repoError}
                    </p>
                    <button
                      type="button"
                      onClick={fetchDashboardRepos}
                      className="komorebi-btn px-3 py-1 text-xs"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Chronological Feed Cards (Inspired by GitHub Feed layout) */}
                <div className="space-y-3.5">
                  {feedItems
                    .filter(
                      (item) =>
                        !exploreQuery.trim() &&
                        (feedFilter === "ALL" || item.type === feedFilter),
                    )
                    .map((item) => {
                      const isStarred = starredIds.has(item.repoId);
                      return (
                        <article key={item.id} className="komorebi-card p-4 space-y-3">
                          {/* Card Header: Author + Repo + Timestamp */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-7 h-7 rounded flex items-center justify-center font-pixel text-xs font-bold uppercase shrink-0"
                                style={{
                                  backgroundColor:
                                    item.type === "blog"
                                      ? "var(--accent-secondary)"
                                      : "var(--accent-primary)",
                                  color: "var(--accent-primary-fg)",
                                }}
                              >
                                {item.author[0]}
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs truncate">
                                  <span className="font-semibold">@{item.author}</span>{" "}
                                  <span
                                    className="font-mono-code text-xs"
                                    style={{ color: "var(--accent-primary)" }}
                                  >
                                    /{item.repoName}
                                  </span>{" "}
                                  <span style={{ color: "var(--text-secondary)" }}>
                                    {item.actionText}
                                  </span>
                                </div>
                                <div
                                  className="text-xs font-mono-code"
                                  style={{ color: "var(--text-muted)" }}
                                >
                                  {item.timeAgo}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                handleToggleStar({
                                  _id: item.repoId,
                                  name: item.repoName,
                                })
                              }
                              className="komorebi-btn px-2.5 py-1 text-xs font-mono-code shrink-0"
                            >
                              <PixelIcon
                                name="star"
                                size={14}
                                fill={isStarred ? "currentColor" : "none"}
                              />
                              {isStarred ? "Starred" : "Star"}
                            </button>
                          </div>

                          {/* Release / Blog Title */}
                          <div className="font-pixel text-base font-bold">
                            {item.version}
                          </div>

                          {/* Embedded Release / Blog Inner Box */}
                          <div
                            className="p-3.5 rounded border space-y-2"
                            style={{
                              borderColor: "var(--border-hairline)",
                              backgroundColor: "var(--bg-canvas)",
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="font-semibold text-sm">{item.title}</div>
                              <div className="flex items-center gap-1">
                                {item.tags.map((t) => (
                                  <span
                                    key={t}
                                    className="font-mono-code text-xs px-1.5 py-0.5 rounded"
                                    style={{
                                      backgroundColor: "var(--bg-subtle)",
                                      color: "var(--text-secondary)",
                                    }}
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>

                            {item.callout && (
                              <div
                                className="px-2.5 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5"
                                style={{
                                  backgroundColor: "var(--accent-warm-soft)",
                                  color: "var(--accent-warm)",
                                }}
                              >
                                <PixelIcon name="sparkle" size={14} />
                                <span>{item.callout}</span>
                              </div>
                            )}

                            <p
                              className="text-xs leading-relaxed"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {item.summary}
                            </p>
                          </div>

                          {/* Footer: Contributors Avatars & Reaction Pill */}
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-2">
                              <span
                                className="text-xs"
                                style={{ color: "var(--text-muted)" }}
                              >
                                Contributors
                              </span>
                              <div className="flex -space-x-1.5">
                                {item.contributors.map((initial, i) => (
                                  <span
                                    key={i}
                                    className="w-5 h-5 rounded-full border flex items-center justify-center font-pixel text-xs font-bold"
                                    style={{
                                      borderColor: "var(--bg-surface)",
                                      backgroundColor:
                                        i % 2 === 0
                                          ? "var(--accent-primary-soft)"
                                          : "var(--accent-secondary-soft)",
                                      color: "var(--text-primary)",
                                    }}
                                  >
                                    {initial}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleToggleFeedReaction(item.id)}
                              className={`komorebi-btn px-2.5 py-0.5 text-xs font-mono-code flex items-center gap-1.5 ${
                                item.reacted ? "btn-primary-soft" : ""
                              }`}
                            >
                              <span>✿</span>
                              <span>{item.reactions}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  {!exploreQuery.trim() &&
                    feedItems.filter(
                      (item) => feedFilter === "ALL" || item.type === feedFilter,
                    ).length === 0 && (
                      <div
                        className="komorebi-card p-8 text-center text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        Nothing new in your feed yet.
                      </div>
                    )}
                </div>
              </div>

              {/* Right Discovery Rail (4 cols — Spotlight, Trending Repos & Changelog) */}
              <div className="lg:col-span-4 space-y-4">
                {/* Spotlight Banner */}
                <div
                  className="komorebi-panel p-4 space-y-2.5"
                  style={{ backgroundColor: "var(--bg-sidebar)" }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="font-pixel text-sm font-bold tracking-wide"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      GITVERSE STUDIO // 26
                    </span>
                    <span
                      className="font-mono-code text-xs px-1.5 py-0.5 rounded"
                      style={{ backgroundColor: "var(--bg-surface)" }}
                    >
                      .gitV CLI
                    </span>
                  </div>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Push snapshot commits straight from your terminal to MinIO S3 and
                    collaborate live in WebRTC rooms.
                  </p>
                  {featuredCloneCommand && (
                    <button
                      type="button"
                      onClick={() => handleCopyClone(featuredCloneCommand)}
                      className="w-full komorebi-btn py-1.5 text-xs font-mono-code text-center"
                      title={`Copy: ${featuredCloneCommand}`}
                    >
                      {copiedCommand === featuredCloneCommand
                        ? "Copied"
                        : `Copy: ${featuredCloneCommand}`}
                    </button>
                  )}
                </div>

                {/* Explore Public Repositories */}
                <div className="komorebi-card p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-pixel text-sm font-bold">
                      Explore Repositories
                    </h3>
                    <span
                      className="text-xs font-mono-code"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Public
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {exploreRepositories.map((repo) => {
                      const isStarred = starredIds.has(repo._id);
                      const command = cloneCommand(repo._id);
                      const starCount =
                        repo.starCount ?? repo.starsCount ?? repo.stars ?? 0;
                      const displayedStarCount = Math.max(
                        0,
                        Number(starCount || 0) +
                          (isStarred === Boolean(repo.isStarred)
                            ? 0
                            : isStarred
                              ? 1
                              : -1),
                      );
                      return (
                        <div
                          key={repo._id}
                          role="link"
                          tabIndex={0}
                          aria-label={`Open ${repo.owner?.username || repo.ownerName}/${repo.name}`}
                          onClick={() => openDashboardRepo(repo)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              openDashboardRepo(repo);
                            }
                          }}
                          className="komorebi-card komorebi-card-hover p-2.5 space-y-1.5 cursor-pointer"
                          style={{
                            borderColor: "var(--border-hairline)",
                            backgroundColor: "var(--bg-canvas)",
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-mono-code text-xs font-semibold truncate"
                              style={{ color: "var(--accent-primary)" }}
                            >
                              {repo.owner?.username || repo.ownerName}/{repo.name}
                            </span>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleToggleStar(repo);
                              }}
                              onKeyDown={(event) => event.stopPropagation()}
                              className="komorebi-btn px-2 py-0.5 text-xs font-mono-code shrink-0"
                            >
                              <PixelIcon
                                name="star"
                                size={14}
                                fill={isStarred ? "currentColor" : "none"}
                              />{" "}
                              {displayedStarCount}
                            </button>
                          </div>
                          <p
                            className="text-xs line-clamp-2"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {repo.description}
                          </p>
                          <div
                            className="flex items-center justify-between text-xs font-mono-code"
                            style={{ color: "var(--text-muted)" }}
                          >
                            <span>● {repo.language}</span>
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                handleCopyClone(command);
                              }}
                              onKeyDown={(event) => event.stopPropagation()}
                              className="hover:underline cursor-pointer"
                              style={{ color: "var(--accent-secondary)" }}
                            >
                              {copiedCommand === command ? "Copied" : command}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Latest from Changelog */}
                <div className="komorebi-card p-3.5 space-y-2.5">
                  <h3 className="font-pixel text-sm font-bold">
                    Latest from our changelog
                  </h3>
                  <div
                    className="space-y-2.5 border-l-2 pl-3"
                    style={{ borderColor: "var(--border-hairline)" }}
                  >
                    {(seedDataEnabled ? SEEDED_CHANGELOG_UPDATES : []).map((log, i) => (
                      <div key={i} className="space-y-0.5">
                        <div
                          className="text-xs font-mono-code"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {log.time}
                        </div>
                        <div
                          className="text-xs leading-snug"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {log.title}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 2: COMMITS & DIFF (Shared Component)
              ================================================================ */}
          {(activeNav === "commits" || activeNav === "snapshots") &&
            !activeWorkspace && (
              <div className="komorebi-card p-8 text-center space-y-3">
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Open a repository to browse its commits and files.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveNav("repositories")}
                  className="komorebi-btn px-3 py-1 text-xs"
                >
                  Go to Repositories
                </button>
              </div>
            )}

          {(activeNav === "commits" || activeNav === "snapshots") &&
            activeWorkspace && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="font-pixel text-xl font-bold tracking-tight flex items-center gap-2">
                      <span>{activeWorkspace.name}</span>
                      <span style={{ color: "var(--text-muted)" }}>/</span>
                      <span>Commits &amp; Diff</span>
                    </h1>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Interactive commit history, MinIO snapshot browse, and
                      Unified/Split diff viewer.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveNav("code")}
                      className="komorebi-btn px-3 py-1 text-xs font-mono-code cursor-pointer"
                    >
                      Browse Files →
                    </button>
                    <button
                      type="button"
                      onClick={() => openDashboardRepo(activeWorkspace, "commits")}
                      className="komorebi-btn px-3 py-1 text-xs cursor-pointer"
                    >
                      Open Repo Page <PixelIcon name="external" size={14} />
                    </button>
                  </div>
                </div>

                <CommitHistory
                  repoId={activeWorkspace._id}
                  isOwner={
                    String(activeWorkspace.owner?._id || activeWorkspace.owner) ===
                    String(currentUserId)
                  }
                />
              </div>
            )}

          {/* ================================================================
              VIEW 3: CODE & FILES (Shared Component)
              ================================================================ */}
          {activeNav === "code" && !activeWorkspace && (
            <div className="komorebi-card p-8 text-center space-y-3">
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Open a repository to browse its commits and files.
              </p>
              <button
                type="button"
                onClick={() => setActiveNav("repositories")}
                className="komorebi-btn px-3 py-1 text-xs"
              >
                Go to Repositories
              </button>
            </div>
          )}

          {activeNav === "code" && activeWorkspace && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-pixel text-xl font-bold tracking-tight flex items-center gap-2">
                    <span>{activeWorkspace.name}</span>
                    <span style={{ color: "var(--text-muted)" }}>/</span>
                    <span>Code &amp; Tree</span>
                  </h1>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Inspect file snapshots, raw source code, and line numbers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav("commits")}
                  className="komorebi-btn px-3 py-1 text-xs font-mono-code cursor-pointer"
                >
                  View Commits →
                </button>
              </div>

              <RepoFiles repoId={activeWorkspace._id} />
            </div>
          )}

          {/* ================================================================
              VIEW 4: ISSUES & COLLABS
              - no repo selected: recent issues / collabs across repos
              - repo selected: that repo's issues (shared component)
              ================================================================ */}
          {activeNav === "issues" && !activeWorkspace && (
            <div className="space-y-4">
              <div>
                <h1 className="font-pixel text-xl font-bold tracking-tight">
                  Issues &amp; Collabs
                </h1>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Recent issues you opened or contributed to, and repos where you
                  collaborate. Open a repo to see all of its issues.
                </p>
              </div>

              {recentIssues.length === 0 ? (
                <div
                  className="komorebi-card p-8 text-center text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  No recent issues or collaborations yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {recentIssues.map((i, idx) => (
                    <button
                      key={i._id || i.id || idx}
                      type="button"
                      onClick={() => openRecentIssue(i)}
                      className="w-full text-left komorebi-card komorebi-card-hover p-3 flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {i.title || i.summary || "Untitled"}
                        </div>
                        <div
                          className="text-xs font-mono-code truncate"
                          style={{ color: "var(--text-muted)" }}
                        >
                          {issueRepoName(i)}
                        </div>
                      </div>
                      <span
                        className="font-mono-code text-xs px-1.5 py-0.5 rounded shrink-0"
                        style={{
                          backgroundColor: "var(--accent-warm-soft)",
                          color: "var(--accent-warm)",
                        }}
                      >
                        {i.status || "open"}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeNav === "issues" && activeWorkspace && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-pixel text-xl font-bold tracking-tight flex items-center gap-2">
                    <span>{activeWorkspace.name}</span>
                    <span style={{ color: "var(--text-muted)" }}>/</span>
                    <span>Issues &amp; Collabs</span>
                  </h1>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Report issues, request write collaboration, and manage PR approvals.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openDashboardRepo(activeWorkspace, "issues")}
                  className="komorebi-btn px-3 py-1 text-xs cursor-pointer"
                >
                  Full Issues View <PixelIcon name="external" size={14} />
                </button>
              </div>

              <div className="komorebi-card p-4">
                <RepoIssues
                  repoId={activeWorkspace._id}
                  isOwner={
                    String(activeWorkspace.owner?._id || activeWorkspace.owner) ===
                    String(currentUserId)
                  }
                  currentUserId={currentUserId}
                />
              </div>
            </div>
          )}

          {/* ================================================================
              VIEW 5: CHANNELS & MEETINGS
              - no repo selected: recent channels across repos
              - repo selected: that repo's channels (shared component)
              ================================================================ */}
          {(activeNav === "studio" || activeNav === "channels") && !activeWorkspace && (
            <div className="space-y-4">
              <div>
                <h1 className="font-pixel text-xl font-bold tracking-tight">
                  Channels &amp; .gitV
                </h1>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Recent channels from repos you own or collaborate on. Open a repo to
                  see all of its channels and meetings.
                </p>
              </div>

              {recentChannels.length === 0 ? (
                <div
                  className="komorebi-card p-8 text-center text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  No recent channels yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {recentChannels.map((ch) => (
                    <button
                      key={`${ch.repoId}-${ch._id}`}
                      type="button"
                      onClick={() => openRecentChannel(ch)}
                      className="text-left komorebi-card komorebi-card-hover p-3 cursor-pointer"
                    >
                      <div className="font-mono-code text-xs font-semibold">
                        # {ch.name}
                      </div>
                      <div
                        className="text-xs font-mono-code"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {ch.repoName}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* ====================================================================
          3. QUICK SEARCH COMMAND PALETTE (Ctrl+K)
          ==================================================================== */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-black/40"
          onClick={(e) => e.target === e.currentTarget && setCmdOpen(false)}
        >
          <div className="komorebi-panel w-full max-w-lg overflow-hidden">
            <div
              className="px-3.5 py-2.5 border-b flex items-center gap-2.5"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <span
                className="font-pixel text-sm"
                style={{ color: "var(--accent-primary)" }}
              >
                <PixelIcon name="search" />
              </span>
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to repository or toggle Day/Night mode..."
                className="w-full bg-transparent outline-none text-sm"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-xs font-mono-code px-1.5 py-0.5 rounded border"
                style={{
                  borderColor: "var(--border-hairline)",
                  color: "var(--text-muted)",
                }}
              >
                ESC
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
              <button
                type="button"
                onClick={() => {
                  handleToggleMode();
                  setCmdOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded flex items-center justify-between text-xs komorebi-nav-item cursor-pointer"
              >
                <span>Toggle Day / Night Mode</span>
                <span
                  className="font-mono-code text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  {mode.toUpperCase()}
                </span>
              </button>
              {repositories
                .filter((r) => r.name.toLowerCase().includes(cmdQuery.toLowerCase()))
                .map((r) => (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      setNotice(`Opening ${r.name}…`);
                      selectRepo(r);
                      openDashboardRepo(r);
                    }}
                    className="w-full text-left px-3 py-2 rounded flex items-center justify-between text-xs komorebi-nav-item cursor-pointer"
                  >
                    <span className="font-medium">Repo: {r.name}</span>
                    <span
                      className="font-mono-code text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {r.visibility ? "Public" : "Private"}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          4. + NEW REPO MODAL (Matches POST /api/repositories payload)
          ==================================================================== */}
      {newRepoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          onClick={(e) => e.target === e.currentTarget && setNewRepoOpen(false)}
        >
          <div className="komorebi-panel w-full max-w-md overflow-hidden">
            <div
              className="px-4 py-3 border-b flex items-center justify-between"
              style={{
                backgroundColor: "var(--bg-sidebar)",
                borderColor: "var(--border-hairline)",
              }}
            >
              <span className="font-pixel text-base font-bold">
                <PixelIcon name="plant" size={16} /> Create New Repository
              </span>
              <button
                type="button"
                onClick={() => setNewRepoOpen(false)}
                className="komorebi-btn px-2 py-0.5 text-xs"
              >
                <PixelIcon name="close" />
              </button>
            </div>
            <form onSubmit={handleCreateRepository} className="p-4 space-y-3">
              <div>
                <label
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Repository Name
                </label>
                <input
                  type="text"
                  required
                  value={newRepoForm.name}
                  onChange={(e) =>
                    setNewRepoForm({ ...newRepoForm, name: e.target.value })
                  }
                  placeholder="e.g. sojourn-mobile"
                  className="w-full komorebi-input px-3 py-1.5 font-mono-code text-xs"
                />
              </div>
              <div>
                <label
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Description
                </label>
                <input
                  type="text"
                  value={newRepoForm.description}
                  onChange={(e) =>
                    setNewRepoForm({ ...newRepoForm, description: e.target.value })
                  }
                  placeholder="Short description of your repository..."
                  className="w-full komorebi-input px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label
                  className="block text-xs font-semibold mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Visibility
                </label>
                <select
                  value={newRepoForm.visibility ? "true" : "false"}
                  onChange={(e) =>
                    setNewRepoForm({
                      ...newRepoForm,
                      visibility: e.target.value === "true",
                    })
                  }
                  className="w-full komorebi-input px-2.5 py-1.5 text-xs"
                >
                  <option value="true">Public</option>
                  <option value="false">Private</option>
                </select>
              </div>
              <div
                className="pt-2 border-t flex justify-end gap-2"
                style={{ borderColor: "var(--border-hairline)" }}
              >
                <button
                  type="button"
                  onClick={() => setNewRepoOpen(false)}
                  className="komorebi-btn px-3 py-1.5 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="komorebi-btn-primary px-3.5 py-1.5 text-xs"
                >
                  Create Repository
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pixel Toast Notification */}
      {notice && (
        <div className="fixed bottom-4 right-4 z-50 komorebi-panel px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium">
          <span
            className="font-pixel text-sm"
            style={{ color: "var(--accent-primary)" }}
          >
            ✿
          </span>
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}
