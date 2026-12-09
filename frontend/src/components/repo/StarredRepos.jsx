import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllRepositories } from "../../api/repositories";
import Navbar from "../navbar/Navbar";
import LoadingState from "../common/LoadingState";
import ErrorState from "../common/ErrorState";
import PixelIcon from "../shared/PixelIcons";

/* ─────────────────────────────────────────────
   Language → colour map
───────────────────────────────────────────────*/
const LANG_COLORS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  Ruby: "#701516",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Shell: "#89e051",
  default: "#58a6ff",
};
const langColor = (lang) => (lang ? LANG_COLORS[lang] || LANG_COLORS.default : LANG_COLORS.default);

export default function StarredRepos() {
  const navigate = useNavigate();
  const [starredRepos, setStarredRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const userId = localStorage.getItem("userId");

  const fetchStarredRepos = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const response = await getAllRepositories();
      const repos = response.data.repositories || response.data || [];
      setStarredRepos(repos.filter((repo) => repo.isStarred === true));
    } catch (err) {
      console.error("Error fetching repositories:", err);
      setStarredRepos([]);
      setError("Couldn't load starred repositories.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchStarredRepos();
  }, [fetchStarredRepos]);

  const filtered = query.trim()
    ? starredRepos.filter(
        (r) =>
          r.name?.toLowerCase().includes(query.toLowerCase()) ||
          r.description?.toLowerCase().includes(query.toLowerCase())
      )
    : starredRepos;

  return (
    <div className="komorebi-starred-shell">
      <Navbar />

      {/* ── Tab Bar ───────────────────────────────────────────────── */}
      <div className="ks-tab-bar" style={{ paddingLeft: "clamp(16px, 4vw, 48px)" }}>
        <button className="ks-tab" onClick={() => navigate("/profile")}>
          <PixelIcon name="repository" size={16} />
          Overview
        </button>
        <button className="ks-tab active">
          <PixelIcon name="star" size={16} fill="currentColor" />
          Starred
        </button>
      </div>

      {/* ── Content ───────────────────────────────────────────────── */}
      <div
        style={{
          maxWidth: 1024,
          margin: "0 auto",
          padding: "32px clamp(16px,4vw,48px)",
        }}
      >
        {/* Header row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                fontFamily: "'Pixelify Sans', sans-serif",
                fontSize: 20,
                fontWeight: 700,
                color: "var(--text-primary)",
              }}
            >
              <PixelIcon name="star" size={20} style={{ color: "var(--accent-warm)" }} />
              Starred Repositories
              {starredRepos.length > 0 && (
                <span
                  style={{
                    fontSize: 12,
                    fontFamily: "'JetBrains Mono', monospace",
                    padding: "1px 8px",
                    borderRadius: 10,
                    backgroundColor: "var(--accent-warm-soft)",
                    color: "var(--accent-warm)",
                    border: "1px solid var(--accent-warm)",
                  }}
                >
                  {starredRepos.length}
                </span>
              )}
            </div>
            <p style={{ fontSize: 13, color: "var(--text-muted)", margin: "4px 0 0" }}>
              Repositories you've starred across GitVerse.
            </p>
          </div>

          {/* Search */}
          {starredRepos.length > 0 && (
            <input
              className="ks-search"
              type="text"
              placeholder="Filter by name or description…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
        </div>

        {/* Body */}
        {loading ? (
          <LoadingState message="Loading starred repositories…" />
        ) : error ? (
          <div style={{ padding: 24 }}>
            <ErrorState message={error} onRetry={fetchStarredRepos} />
          </div>
        ) : starredRepos.length === 0 ? (
          /* Empty state */
          <div
            className="ks-card"
            style={{ padding: "56px 32px", textAlign: "center" }}
          >
            <div className="komorebi-empty-illustration"><PixelIcon name="plant" size={30} /></div>
            <p style={{ fontSize: 16, fontWeight: 600, color: "var(--text-primary)", margin: "0 0 8px" }}>
              It's a quiet corner... no starred repos yet.
            </p>
            <p style={{ fontSize: 14, color: "var(--text-muted)", margin: "0 0 20px" }}>
              Star repositories you find interesting to easily come back to them.
            </p>
            <button className="btn" onClick={() => navigate("/dashboard/repositories")}>
              Explore repositories <PixelIcon name="external" size={14} />
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
            No starred repos match "<strong>{query}</strong>".
          </p>
        ) : (
          /* Repo list */
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map((repo) => (
              <div
                key={repo._id}
                className="ks-card ks-card-hover"
                onClick={() => navigate(`/repositories/${repo._id}`)}
                style={{ padding: "16px 20px" }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                  {/* Star icon */}
                  <PixelIcon className="ks-star-icon" name="star" size={16} fill="currentColor" style={{ marginTop: 2 }} />

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* Name row */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5, flexWrap: "wrap" }}>
                      <span className="ks-repo-name">{repo.name}</span>
                      <span className="ks-badge">
                        {repo.visibility === true || repo.visibility === "Public" ? "Public" : "Private"}
                      </span>
                      {repo.owner?.username && (
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                          by{" "}
                          <span
                            style={{ color: "var(--accent-secondary)", cursor: "pointer" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (repo.owner?._id) navigate(`/users/${repo.owner._id}`);
                            }}
                          >
                            {repo.owner.username}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    {repo.description && (
                      <p style={{ fontSize: 13, color: "var(--text-secondary)", margin: "0 0 10px", lineHeight: 1.5 }}>
                        {repo.description}
                      </p>
                    )}

                    {/* Footer: language + stars */}
                    <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 12, color: "var(--text-muted)" }}>
                      {repo.language && (
                        <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                          <span className="ks-lang-dot" style={{ backgroundColor: langColor(repo.language) }} />
                          {repo.language}
                        </span>
                      )}
                      {repo.starsCount != null && (
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          <PixelIcon name="star" size={12} />
                          {repo.starsCount}
                        </span>
                      )}
                      {repo.updatedAt && (
                        <span>
                          Updated{" "}
                          {new Date(repo.updatedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year:
                              new Date(repo.updatedAt).getFullYear() !== new Date().getFullYear()
                                ? "numeric"
                                : undefined,
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
