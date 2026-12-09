import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getRepositoriesForCurrentUser } from "../../api/repositories";
import { getUserProfile } from "../../api/users";
import Navbar from "../navbar/Navbar";
import HeatMapProfile from "./HeatMap";
import LoadingState from "../common/LoadingState";
import ErrorState from "../common/ErrorState";

/* ─────────────────────────────────────────────
   Language → colour map (matches Dashboard seed)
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

function langColor(lang) {
  return lang ? (LANG_COLORS[lang] || LANG_COLORS.default) : LANG_COLORS.default;
}

export default function Profile() {
  const navigate = useNavigate();
  const [userDetails, setUserDetails] = useState({
    username: "",
    email: "",
    bio: "",
    followersCount: 0,
    followingCount: 0,
  });

  const userId = localStorage.getItem("userId");
  const [userRepos, setUserRepos] = useState([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [reposError, setReposError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileLoading, setProfileLoading] = useState(true);

  const fetchUserRepos = useCallback(async () => {
    if (!userId) return;
    setLoadingRepos(true);
    setReposError("");
    try {
      const repositories = await getRepositoriesForCurrentUser(userId);
      setUserRepos(repositories);
    } catch (err) {
      setUserRepos([]);
      setReposError(
        err.response?.data?.message || "Couldn't load repositories. Please try again.",
      );
    } finally {
      setLoadingRepos(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUserRepos();
  }, [fetchUserRepos]);

  useEffect(() => {
    const fetchUserDetails = async () => {
      if (!userId) return;
      try {
        const response = await getUserProfile(userId);
        setUserDetails(response.data);
      } catch (err) {
        setProfileError(err.response?.data?.message || "Could not load your profile.");
      } finally {
        setProfileLoading(false);
      }
    };
    fetchUserDetails();
  }, [userId]);

  if (profileLoading) return <><Navbar /><LoadingState message="Loading profile..." /></>;
  if (profileError)
    return (
      <>
        <Navbar />
        <div style={{ padding: "24px" }}>
          <ErrorState message={profileError} onRetry={() => window.location.reload()} />
        </div>
      </>
    );

  /* Avatar colour derived from username */
  const hue = [...String(userDetails.username || "u")].reduce(
    (h, c) => ((h * 31 + c.charCodeAt(0)) >>> 0), 7
  ) % 360;
  const avatarBg = `hsl(${hue} 45% 38%)`;

  const ownerRepos = userRepos.filter((r) => r.role !== "collaborator");
  const collabRepos = userRepos.filter((r) => r.role === "collaborator");

  return (
    <div className="komorebi-profile-shell">
      <Navbar />

      {/* ── Tab Bar ───────────────────────────────────────────────── */}
      <div className="kp-tab-bar" style={{ paddingLeft: "clamp(16px, 4vw, 48px)" }}>
        <button className="kp-tab active">
          <svg height="16" viewBox="0 0 16 16" width="16" fill="currentColor">
            <path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Z" />
          </svg>
          Overview
        </button>
        <button
          className="kp-tab"
          onClick={() => navigate("/starredRepo")}
        >
          <svg height="16" viewBox="0 0 16 16" width="16" fill="currentColor">
            <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" />
          </svg>
          Starred
        </button>
      </div>

      {/* ── Main 2-col layout ─────────────────────────────────────── */}
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto",
          padding: "32px clamp(16px,4vw,48px)",
          display: "flex",
          flexDirection: "row",
          gap: 32,
          alignItems: "flex-start",
        }}
      >
        {/* LEFT: sidebar ─────────────────────────────────────────── */}
        <aside style={{ width: 296, flexShrink: 0 }}>
          {/* Avatar */}
          <div
            className="kp-avatar"
            style={{
              width: 260,
              height: 260,
              fontSize: 96,
              backgroundColor: avatarBg,
              marginBottom: 16,
            }}
          >
            {userDetails.username?.charAt(0)?.toUpperCase() || "?"}
          </div>

          {/* Name */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.25, color: "var(--text-primary,#f0f6fc)" }}>
              {userDetails.name || userDetails.username}
            </div>
            <div style={{ fontSize: 18, fontWeight: 300, color: "var(--text-muted,#8b949e)", marginTop: 2 }}>
              {userDetails.username}
            </div>
          </div>

          {/* Edit profile button */}
          <button className="kp-btn" onClick={() => navigate("/edit-profile")} style={{ marginBottom: 16 }}>
            Edit profile
          </button>

          {/* Bio */}
          {userDetails.bio && (
            <p style={{ fontSize: 14, color: "var(--text-secondary,#c5bec9)", marginBottom: 16, lineHeight: 1.5 }}>
              {userDetails.bio}
            </p>
          )}

          {/* Followers / Following */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, color: "var(--text-muted,#8b949e)", marginBottom: 8 }}>
            <svg height="16" viewBox="0 0 16 16" width="16" fill="currentColor">
              <path d="M2 5.5a3.5 3.5 0 1 1 5.898 2.549 5.508 5.508 0 0 1 3.034 4.084.75.75 0 1 1-1.482.235 4.001 4.001 0 0 0-7.9 0 .75.75 0 0 1-1.482-.236A5.507 5.507 0 0 1 3.102 8.05 3.493 3.493 0 0 1 2 5.5zM5.5 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6.095 7.19a4 4 0 0 1 2.776 3.796.75.75 0 0 1-1.5 0 2.5 2.5 0 0 0-1.735-2.374.75.75 0 0 1 .459-1.422zM11 4a3.001 3.001 0 0 1 2.22 5.018.75.75 0 1 1-1.11-1.01A1.5 1.5 0 0 0 11 5.5a.75.75 0 0 1 0-1.5z" />
            </svg>
            <span>
              <strong style={{ color: "var(--text-primary,#f0f6fc)" }}>{userDetails.followersCount || 0}</strong>
              {" "}followers
            </span>
            <span style={{ color: "var(--border-pixel,#444)" }}>·</span>
            <span>
              <strong style={{ color: "var(--text-primary,#f0f6fc)" }}>{userDetails.followingCount || 0}</strong>
              {" "}following
            </span>
          </div>

          {/* Location / Website from profile */}
          {userDetails.location && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, color: "var(--text-muted,#8b949e)", marginBottom: 6 }}>
              <svg height="14" viewBox="0 0 16 16" width="14" fill="currentColor">
                <path d="m12.596 11.596-3.535 3.536a1.5 1.5 0 0 1-2.122 0l-3.535-3.536a6.5 6.5 0 1 1 9.192-9.193 6.5 6.5 0 0 1 0 9.193Zm-1.06-8.132v-.001a5 5 0 1 0-7.072 7.072L8 14.07l3.536-3.534a5 5 0 0 0 0-7.072ZM8 9a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 9Z" />
              </svg>
              {userDetails.location}
            </div>
          )}
          {userDetails.website && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, marginBottom: 6 }}>
              <svg height="14" viewBox="0 0 16 16" width="14" fill="var(--text-muted,#8b949e)">
                <path d="M7.775 3.275a.75.75 0 0 0 1.06 1.06l1.25-1.25a2 2 0 1 1 2.83 2.83l-2.5 2.5a2 2 0 0 1-2.83 0 .75.75 0 0 0-1.06 1.06 3.5 3.5 0 0 0 4.95 0l2.5-2.5a3.5 3.5 0 0 0-4.95-4.95l-1.25 1.25Zm-4.69 9.64a2 2 0 0 1 0-2.83l2.5-2.5a2 2 0 0 1 2.83 0 .75.75 0 0 0 1.06-1.06 3.5 3.5 0 0 0-4.95 0l-2.5 2.5a3.5 3.5 0 0 0 4.95 4.95l1.25-1.25a.75.75 0 0 0-1.06-1.06l-1.25 1.25a2 2 0 0 1-2.83 0Z" />
              </svg>
              <a href={userDetails.website} target="_blank" rel="noreferrer"
                style={{ color: "var(--accent-primary,#58a6ff)", fontSize: 14, textDecoration: "none" }}
              >
                {userDetails.website.replace(/^https?:\/\//, "")}
              </a>
            </div>
          )}
        </aside>

        {/* RIGHT: main content ────────────────────────────────────── */}
        <main style={{ flex: 1, minWidth: 0 }}>

          {/* ── Repositories grid ─────────────────────────────────── */}
          <section style={{ marginBottom: 32 }}>
            <div className="kp-section-label">Your Repositories</div>

            {reposError ? (
              <ErrorState message={reposError} onRetry={fetchUserRepos} />
            ) : loadingRepos ? (
              <p style={{ fontSize: 14, color: "var(--text-muted,#8b949e)" }}>Loading repositories…</p>
            ) : userRepos.length === 0 ? (
              <div className="kp-card" style={{ padding: "32px", textAlign: "center" }}>
                <p style={{ color: "var(--text-muted,#8b949e)", fontSize: 14, margin: 0 }}>
                  No repositories yet.{" "}
                  <button
                    onClick={() => navigate("/dashboard/repositories")}
                    style={{ background: "none", border: "none", color: "var(--accent-primary,#58a6ff)", cursor: "pointer", fontSize: 14, padding: 0 }}
                  >
                    Create one →
                  </button>
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                  gap: 12,
                }}
              >
                {userRepos.slice(0, 6).map((repo) => (
                  <div
                    key={repo._id}
                    className="kp-card kp-card-hover"
                    onClick={() => navigate(`/repositories/${repo._id}`)}
                    style={{ padding: "14px 16px", display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 110 }}
                  >
                    <div>
                      {/* Header row */}
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                          <svg height="14" viewBox="0 0 16 16" width="14" fill="var(--text-muted,#8b949e)">
                            <path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-11h-8a1 1 0 0 0-1 1v11.5a.75.75 0 0 1-1.5 0V2.5zM1.75 6A1.75 1.75 0 0 0 0 7.75v6.5C0 15.216.784 16 1.75 16h8.5A1.75 1.75 0 0 0 12 14.25v-6.5A1.75 1.75 0 0 0 10.25 6h-8.5z" />
                          </svg>
                          <span className="kp-repo-name">{repo.name}</span>
                        </div>
                        <div style={{ display: "flex", gap: 4 }}>
                          <span className="kp-badge">
                            {repo.visibility === true || repo.visibility === "Public" ? "Public" : "Private"}
                          </span>
                          {repo.role === "collaborator" && (
                            <span className="kp-badge" style={{ color: "var(--accent-secondary,#7fb8a6)", borderColor: "var(--accent-secondary,#7fb8a6)" }}>
                              Collab
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Description */}
                      {repo.description && (
                        <p style={{ fontSize: 12, color: "var(--text-muted,#8b949e)", margin: "0 0 10px", lineHeight: 1.5 }}>
                          {repo.description.length > 70 ? repo.description.slice(0, 70) + "…" : repo.description}
                        </p>
                      )}
                    </div>

                    {/* Footer: language */}
                    {repo.language && (
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span className="kp-lang-dot" style={{ backgroundColor: langColor(repo.language) }} />
                        <span style={{ fontSize: 12, color: "var(--text-muted,#8b949e)" }}>{repo.language}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {userRepos.length > 6 && (
              <button
                className="kp-btn"
                style={{ marginTop: 12, width: "auto", fontSize: 13 }}
                onClick={() => navigate("/dashboard/repositories")}
              >
                View all {userRepos.length} repositories →
              </button>
            )}
          </section>

          {/* ── Contribution heatmap ───────────────────────────────── */}
          <section>
            <div className="kp-section-label">Contribution Activity</div>
            <div className="kp-card" style={{ padding: "16px 20px" }}>
              <HeatMapProfile userId={userId} />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
