// RepositoryDetails.jsx — Redesigned Komorebi-style repository detail view.
// Tabs: Code | Commits | Issues | Channels | Collaborators
// "Channels" merges Chat + Meetings (Discord-style with TEXT CHANNELS + VOICE & MEETINGS sidebar).

import { useEffect, useState } from "react";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { Popover } from "@mui/material";
import {
  deleteRepository,
  toggleStar,
  toggleVisibility,
  updateRepositoryDescription,
} from "../../api/repositories";
import { createIssue } from "../../api/issues";
import Navbar from "../navbar/Navbar";
import CommitHistory from "./CommitHistory";
import RepoFiles from "./RepoFiles";
import RepoAbout from "./RepoAbout";
import RepoIssues from "../issue/RepoIssues";
import RepoCollaborators from "./RepoCollaborators";
import DiscordChannels from "./DiscordChannels";
import useRepository from "../../hooks/useRepository";
import useCommits from "../../hooks/useCommits";
import useRepoMeetingContext from "../../hooks/useRepoMeetingContext";
import useCollabRequests from "../../hooks/useCollabRequests";
import AppLoadingState from "../common/AppLoadingState";
import ErrorState from "../common/ErrorState";
import { REPO_TABS, VALID_REPO_TABS } from "../shared/navConfig";
import PixelIcon from "../shared/PixelIcons";
import { cloneCommand, copyToClipboard, SETUP_NOTE } from "../../utils/cliCommands";

const [setupNoteBefore, setupNoteCommand, setupNoteAfter] = SETUP_NOTE.split("`");

function InitialsAvatar({ username, size = 28 }) {
  return (
    <div
      className="repo-header-avatar"
      style={{
        width: size,
        height: size,
      }}
    >
      {(username || "?")[0].toUpperCase()}
    </div>
  );
}

function languagesFromFiles(files = []) {
  const names = {
    js: "JavaScript",
    jsx: "JavaScript",
    ts: "TypeScript",
    tsx: "TypeScript",
    java: "Java",
    py: "Python",
    css: "CSS",
    scss: "CSS",
    html: "HTML",
    go: "Go",
    rs: "Rust",
    rb: "Ruby",
    md: "Markdown",
    json: "JSON",
  };
  const totals = new Map();
  for (const file of files) {
    const path = typeof file === "string" ? file : file.path || file.name || "";
    const extension = path.split("/").pop().split(".").pop().toLowerCase();
    const language = names[extension] || "Other";
    totals.set(language, (totals.get(language) || 0) + 1);
  }
  const count = [...totals.values()].reduce((sum, value) => sum + value, 0);
  return [...totals]
    .map(([name, value]) => ({
      name,
      percent: count ? Math.round((value / count) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.percent - a.percent);
}

export default function RepositoryDetails() {
  const { repoId, tab } = useParams();
  const activeId = repoId;
  const cloneCmd = cloneCommand(activeId);
  const navigate = useNavigate();
  const location = useLocation();
  const repoBasePath = `/repositories/${activeId}`;

  const { data: repoData, loading, error, reload } = useRepository(activeId);
  const commitsState = useCommits(activeId);
  const [repoOverride, setRepoOverride] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [isStarred, setIsStarred] = useState(false);
  const [starring, setStarring] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savingDescription, setSavingDescription] = useState(false);
  const [requestingCollaboration, setRequestingCollaboration] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [cloneCopied, setCloneCopied] = useState(false);
  const [cloneAnchorEl, setCloneAnchorEl] = useState(null);
  const displayedRepo = repoOverride || repoData;
  const {
    isOwner,
    canWrite,
    liveMeeting,
    onMeetingStart: handleStartCall,
    callLoading,
    meetingError,
  } = useRepoMeetingContext(activeId, displayedRepo);
  const isCollaborator = canWrite && !isOwner;
  const currentUserId = localStorage.getItem("userId");
  const collabRequestState = useCollabRequests(activeId, isOwner, currentUserId);

  const [repoTab, setRepoTab] = useState(() =>
    VALID_REPO_TABS.includes(tab) ? tab : "code",
  );
  useEffect(() => {
    if (tab && VALID_REPO_TABS.includes(tab)) setRepoTab(tab);
  }, [tab]);

  const handleTabChange = (tabId) => {
    setRepoTab(tabId);
    navigate(`/repositories/${activeId}/${tabId}`, { replace: true });
  };

  const requestedPath = new URLSearchParams(location.search).get("path") || "";
  const requestedSnapshot = new URLSearchParams(location.search).get("snapshot");
  const selectedSnapshot =
    commitsState?.commits?.find((commit) =>
      [commit._id, commit.hash].some(
        (value) => String(value || "") === requestedSnapshot,
      ),
    ) ||
    commitsState?.commits?.find((commit) => commit.isHead) ||
    [...(commitsState?.commits || [])].reverse()[0];
  const aboutFiles = Array.isArray(selectedSnapshot?.snapshotFiles)
    ? selectedSnapshot.snapshotFiles
    : displayedRepo?.files || [];
  const isFileView =
    Boolean(requestedPath) &&
    aboutFiles.some((file) => {
      const path = typeof file === "string" ? file : file.path || file.name || "";
      return path === requestedPath;
    });
  const aboutLanguages = displayedRepo?.languages?.length
    ? displayedRepo.languages
    : languagesFromFiles(aboutFiles);
  useEffect(() => {
    setIsStarred(Boolean(repoData?.isStarred || repoData?.starred));
  }, [repoData]);

  useEffect(() => {
    if (activeId) localStorage.setItem("gitv_last_repo", activeId);
  }, [activeId]);

  useEffect(() => {
    if (collabRequestState.revision > 0) reload();
  }, [collabRequestState.revision, reload]);

  const mergeRepoOverride = (updated) => {
    setRepoOverride((current) => ({
      ...repoData,
      ...current,
      ...updated,
      owner: current?.owner || repoData?.owner,
      collaborators: current?.collaborators || repoData?.collaborators,
      role: current?.role || repoData?.role,
    }));
  };

  // Dismiss notice after 3s
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  const handleToggleVisibility = async () => {
    if (!activeId) return;
    setToggling(true);
    try {
      const response = await toggleVisibility(activeId);
      if (response.data?.updatedRepo) mergeRepoOverride(response.data.updatedRepo);
      else if (response.data) mergeRepoOverride(response.data);
      setNotice("Visibility updated.");
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to update visibility.");
    } finally {
      setToggling(false);
    }
  };

  const handleStarToggle = async () => {
    if (!activeId || starring) return;
    setStarring(true);
    const prev = isStarred;
    setIsStarred(!prev);
    try {
      const response = await toggleStar(activeId);
      if (response.data?.updatedRepo) {
        mergeRepoOverride(response.data.updatedRepo);
        setIsStarred(Boolean(response.data.updatedRepo.isStarred));
        setNotice(response.data.updatedRepo.isStarred ? "Starred" : "Unstarred");
      }
    } catch (error) {
      setIsStarred(prev);
      setActionError(error.response?.data?.message || "Failed to update star.");
    } finally {
      setStarring(false);
    }
  };

  const handleEditDescription = async () => {
    const description = window.prompt(
      "Edit repository description (500 characters max):",
      displayedRepo?.description || "",
    );
    if (description === null || !activeId) return;
    setSavingDescription(true);
    setActionError("");
    try {
      const { data } = await updateRepositoryDescription(activeId, description);
      mergeRepoOverride(data.updatedRepo || data);
      setNotice("Description updated.");
    } catch (error) {
      setActionError(error.response?.data?.message || "Failed to update description.");
    } finally {
      setSavingDescription(false);
    }
  };

  const handleRequestCollaboration = async () => {
    if (collabRequestState.myRequest) return;
    if (!activeId || requestingCollaboration) return;
    setRequestingCollaboration(true);
    setActionError("");
    try {
      await createIssue({
        repository: activeId,
        title: `Request collaboration: ${displayedRepo?.name}`,
        description: `I would like to collaborate on ${displayedRepo?.name}.`,
        requestCollaboration: true,
      });
      await collabRequestState.refreshRequests();
      setNotice("Collaboration request sent.");
    } catch (error) {
      setActionError(
        error.response?.data?.message || "Couldn't send the collaboration request.",
      );
    } finally {
      setRequestingCollaboration(false);
    }
  };

  const copyCloneCommand = async () => {
    try {
      setActionError("");
      await copyToClipboard(cloneCmd);
      setCloneCopied(true);
      window.setTimeout(() => setCloneCopied(false), 1500);
    } catch {
      setActionError("Couldn't copy the clone command.");
    }
  };

  const handleDeleteRepo = async () => {
    if (!window.confirm(`Delete "${displayedRepo?.name}"? This cannot be undone.`))
      return;
    if (!activeId) return;
    setDeleting(true);
    try {
      await deleteRepository(activeId);
      navigate("/dashboard", { state: { message: "Repository deleted." } });
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to delete.");
    } finally {
      setDeleting(false);
    }
  };

  const isPublic = displayedRepo?.visibility === true;

  if (loading)
    return <AppLoadingState message="Loading repository…" />;

  if (error || !repoData)
    return (
      <div className="komorebi-shell">
        <Navbar />
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "32px 24px" }}>
          <ErrorState message={error || "Repository not found."} onRetry={reload} />
        </div>
      </div>
    );

  // Count commits for tab badge
  const commitCount = commitsState?.commits?.length ?? 0;

  const tabs = REPO_TABS.map((t) => {
    let badge = null;
    let badgeColor = null;
    if (t.id === "commits") badge = commitCount || null;
    else if (t.id === "issues") badge = displayedRepo?.openIssuesCount || null;
    else if (t.id === "channels") {
      badge = liveMeeting ? "●" : null;
      badgeColor = "var(--accent-secondary)";
    } else if (t.id === "collaborators") {
      badge =
        displayedRepo?.acceptedCollaboratorCount ??
        displayedRepo?.collaborators?.filter(
          (collaborator) => collaborator?.role === "collaborator",
        ).length ??
        0;
    }
    return {
      ...t,
      badge,
      badgeColor,
      pendingCount:
        t.id === "collaborators" && isOwner
          ? collabRequestState.pendingRequests.length
          : 0,
    };
  });

  return (
    <div className="komorebi-shell">
      <Navbar />

      {/* ── Repo Header ─────────────────────────────────────────────── */}
      <div
        className="repo-page-header"
        style={{
          borderBottom: "1.5px solid var(--border-hairline)",
          background: "var(--bg-sidebar)",
          padding: "12px 24px",
        }}
      >
        {/* Breadcrumb */}
        <div
          style={{
            fontSize: 12,
            color: "var(--text-muted)",
            marginBottom: 10,
            fontFamily: "JetBrains Mono, monospace",
          }}
        >
          <Link
            to="/dashboard"
            style={{ color: "var(--accent-primary)", textDecoration: "none" }}
          >
            ← Repositories
          </Link>
          <span style={{ margin: "0 6px" }}>·</span>
          <span style={{ color: "var(--accent-primary)", fontWeight: 700 }}>
            GitVerse
          </span>
          <span style={{ margin: "0 4px" }}>/</span>
          <span>{displayedRepo?.owner?.username || "owner"}</span>
          <span style={{ margin: "0 4px" }}>/</span>
          <strong style={{ color: "var(--text-primary)" }}>
            {displayedRepo?.name}
          </strong>
        </div>

        {/* Title row */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <InitialsAvatar username={displayedRepo?.owner?.username} size={32} />
              <h2
                style={{
                  margin: 0,
                  fontSize: 22,
                  fontWeight: 700,
                  color: "var(--text-primary)",
                  fontFamily: "Pixelify Sans, sans-serif",
                }}
              >
                <Link
                  to={`/users/${displayedRepo?.owner?._id}`}
                  style={{
                    color: "var(--accent-primary)",
                    textDecoration: "none",
                    fontWeight: 500,
                    fontSize: 18,
                  }}
                >
                  {displayedRepo?.owner?.username || "owner"}
                </Link>
                <span style={{ color: "var(--text-muted)", margin: "0 6px" }}>/</span>
                {displayedRepo?.name}
              </h2>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: 3,
                  border: "1px solid var(--border-hairline)",
                  color: "var(--text-muted)",
                  fontFamily: "JetBrains Mono, monospace",
                }}
              >
                {isPublic ? "Public" : "Private"}
              </span>
              {displayedRepo?.role && (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: 3,
                    background: "var(--accent-primary-soft)",
                    color: "var(--accent-primary)",
                    border: "1px solid var(--accent-primary)",
                    textTransform: "capitalize",
                  }}
                >
                  {displayedRepo.role}
                </span>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div
            style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}
          >
            <button
              type="button"
              onClick={(event) => setCloneAnchorEl(event.currentTarget)}
              aria-controls={cloneAnchorEl ? "clone-command-popover" : undefined}
              aria-haspopup="true"
              aria-expanded={Boolean(cloneAnchorEl)}
              className="btn px-3 py-1 text-xs"
            >
              Clone
            </button>
            <Popover
              id="clone-command-popover"
              open={Boolean(cloneAnchorEl)}
              anchorEl={cloneAnchorEl}
              onClose={() => setCloneAnchorEl(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              PaperProps={{
                sx: {
                  p: 2,
                  mt: 1,
                  width: "min(420px, calc(100vw - 32px))",
                  bgcolor: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-hairline)",
                  boxShadow: "var(--shadow-pixel)",
                },
              }}
            >
              <div style={{ display: "grid", gap: 12 }}>
                <strong style={{ fontSize: 13 }}>Clone this repository</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <code
                    style={{
                      flex: 1,
                      minWidth: 0,
                      overflowX: "auto",
                      whiteSpace: "nowrap",
                      fontFamily: "JetBrains Mono, monospace",
                      fontSize: 12,
                      padding: "8px 10px",
                      border: "1.5px solid var(--border-hairline)",
                      borderRadius: 3,
                      background: "var(--bg-canvas)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {cloneCmd}
                  </code>
                  <button
                    type="button"
                    onClick={copyCloneCommand}
                    aria-label="Copy clone command"
                    title="Copy clone command"
                    className="btn px-2 py-1 text-xs"
                    style={{ flexShrink: 0 }}
                  >
                    {cloneCopied ? "Copied" : "Copy"}
                  </button>
                </div>
                <small style={{ color: "var(--text-muted)" }}>
                  {setupNoteBefore}
                  <code>{setupNoteCommand}</code>
                  {setupNoteAfter}
                </small>
              </div>
            </Popover>

            {liveMeeting && (
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "var(--accent-secondary)",
                  padding: "4px 10px",
                  border: "1px solid var(--accent-secondary)",
                  borderRadius: 3,
                  background: "var(--accent-secondary-soft)",
                }}
              >
                ● Live
              </span>
            )}

            {(canWrite || liveMeeting) && (
              <button
                onClick={handleStartCall}
                disabled={callLoading}
                className={`${liveMeeting ? "btn-success" : "btn-secondary"} px-3 py-1 text-xs`}
              >
                <PixelIcon name="camera" />
                {callLoading ? "Starting…" : liveMeeting ? "Join call" : "Start Call"}
              </button>
            )}

            <button
              onClick={handleStarToggle}
              disabled={starring}
              className="btn px-3 py-1 text-xs"
            >
              <PixelIcon name="star" size={14} fill={isStarred ? "yellow" : ""} />
              {displayedRepo?.starCount ?? displayedRepo?.stars ?? 0}
            </button>

            {isOwner && (
              <button
                onClick={handleToggleVisibility}
                disabled={toggling}
                className="btn px-3 py-1 text-xs"
              >
                {toggling ? "Updating…" : isPublic ? "Make Private" : "Make Public"}
              </button>
            )}
          </div>
        </div>

        {/* Error / notice strip */}
        {(actionError || meetingError) && (
          <div
            style={{
              marginTop: 10,
              padding: "6px 12px",
              background: "var(--accent-primary-soft)",
              color: "var(--accent-primary)",
              borderRadius: 3,
              fontSize: 12,
            }}
          >
            {actionError || meetingError}{" "}
            <button
              onClick={() => setActionError("")}
              className="btn-ghost"
              style={{ marginLeft: 8 }}
            >
              <PixelIcon name="close" />
            </button>
          </div>
        )}

        {/* ── Tab bar ─────────────────────────────────────────────── */}
        <div
          style={{
            display: "flex",
            gap: 0,
            marginTop: 14,
            borderBottom: "none",
            overflowX: "auto",
          }}
        >
          {tabs.map((t) => {
            const active = repoTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleTabChange(t.id)}
                className={`repo-tab${active ? " repo-tab-active" : ""}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "7px 16px",
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  background: "transparent",
                  border: "none",
                  borderBottom: active
                    ? "2px solid var(--accent-primary)"
                    : "2px solid transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "color 0.12s, border-color 0.12s",
                }}
              >
                <PixelIcon name={t.icon} />
                {t.label}
                {t.badge != null && (
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "1px 6px",
                      borderRadius: 3,
                      background: active
                        ? "var(--accent-primary-soft)"
                        : "var(--bg-subtle)",
                      color:
                        t.badgeColor ||
                        (active ? "var(--accent-primary)" : "var(--text-muted)"),
                      fontFamily: "JetBrains Mono, monospace",
                    }}
                  >
                    {t.badge}
                    {t.pendingCount > 0 && ` · ${t.pendingCount} pending`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Tab content ──────────────────────────────────────────────── */}
      <div
        className={`repo-tab-content${repoTab === "code" && isFileView ? " is-file-view" : ""}`}
      >
        {/* Code tab */}
        {repoTab === "code" && (
          <div className="repo-code-layout">
            <RepoFiles
              repoId={activeId}
              repoData={displayedRepo}
              commitsState={commitsState}
              canWrite={canWrite}
            />
            {!isFileView && (
              <RepoAbout
                repo={displayedRepo}
                commitsHref={`${repoBasePath}/commits`}
                languages={aboutLanguages}
                commits={commitsState?.commits || []}
                isOwner={isOwner}
                isCollaborator={isCollaborator}
                isPublic={isPublic}
                onEditDescription={handleEditDescription}
                onDelete={handleDeleteRepo}
                onRequestCollaboration={handleRequestCollaboration}
                requestPending={Boolean(collabRequestState.myRequest)}
                savingDescription={savingDescription}
                deleting={deleting}
                requestingCollaboration={requestingCollaboration}
              />
            )}
          </div>
        )}

        {/* Commits tab */}
        {repoTab === "commits" && (
          <div style={{ padding: "20px 0" }}>
            <CommitHistory
              repoId={activeId}
              commitsState={commitsState}
              isOwner={isOwner}
            />
          </div>
        )}

        {/* Issues tab */}
        {repoTab === "issues" && (
          <div style={{ padding: "20px 0" }}>
            <RepoIssues
              repoId={activeId}
              isOwner={isOwner}
              canWrite={canWrite}
              currentUserId={currentUserId}
              collabRequestState={collabRequestState}
            />
          </div>
        )}

        {/* Channels tab — Discord-style combining Chat + Meetings */}
        {repoTab === "channels" && (
          <DiscordChannels
            repoId={activeId}
            isOwner={isOwner}
            canWrite={canWrite}
            liveMeeting={liveMeeting}
            onMeetingStart={handleStartCall}
            callLoading={callLoading}
          />
        )}

        {/* Collaborators tab */}
        {repoTab === "collaborators" && (
          <div style={{ padding: "20px 0" }}>
            <RepoCollaborators
              repoId={activeId}
              isOwner={isOwner}
              collabRequestState={collabRequestState}
            />
          </div>
        )}
      </div>

      {/* Toast notification */}
      {notice && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            right: 20,
            zIndex: 50,
            padding: "10px 16px",
            borderRadius: 3,
            background: "var(--bg-surface)",
            border: "1.5px solid var(--border-hairline)",
            boxShadow: "var(--shadow-pixel)",
            fontSize: 12,
            fontWeight: 500,
            color: "var(--text-primary)",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ color: "var(--accent-primary)", fontFamily: "Pixelify Sans" }}>
            ✿
          </span>
          {notice}
        </div>
      )}
    </div>
  );
}
