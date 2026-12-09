import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import {
  getCommitDiff,
  markCommitReviewed,
  revertCommit,
} from "../../api/repositories";
import useCommits from "../../hooks/useCommits";
import useRepository from "../../hooks/useRepository";
import { getCommitsForRepo } from "../../seed/seed";
import { seedDataEnabled } from "../../utils/seedData";
import PixelIcon from "../shared/PixelIcons";
import ErrorState from "../common/ErrorState";

function relativeTime(value) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "date unavailable";

  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
  ];
  const [unit, size] = units.find(([, unitSize]) => Math.abs(seconds) >= unitSize) || [
    "second",
    1,
  ];
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(
    Math.round(seconds / size),
    unit,
  );
}

function getSeedDiff(commit) {
  if (!commit?.diff) return null;
  const sourceLines = commit.diff.lines || [];
  const lines = sourceLines.map((line) => {
    if (line.type === "add") return `+${line.text.replace(/^\+/, "")}`;
    if (line.type === "del") return `-${line.text.replace(/^-/, "")}`;
    return ` ${line.text}`;
  });
  const oldLines = sourceLines.filter((line) => line.type !== "add").length;
  const newLines = sourceLines.filter((line) => line.type !== "del").length;
  const oldStart = sourceLines.find((line) => line.oldNum != null)?.oldNum || 0;
  const newStart = sourceLines.find((line) => line.newNum != null)?.newNum || 0;
  const additions = sourceLines.filter((line) => line.type === "add").length;
  const deletions = sourceLines.filter((line) => line.type === "del").length;
  return {
    files: [
      {
        path: commit.diff.file || "unknown",
        status: oldLines === 0 ? "added" : newLines === 0 ? "deleted" : "modified",
        additions: commit.diff.stats?.added ?? additions,
        deletions: commit.diff.stats?.removed ?? deletions,
        hunks: [
          {
            oldStart,
            oldLines,
            newStart,
            newLines,
            lines,
          },
        ],
      },
    ],
    fileCount: 1,
    additions: commit.diff.stats?.added ?? additions,
    deletions: commit.diff.stats?.removed ?? deletions,
  };
}

function lineStyle(type) {
  if (type === "add") {
    return {
      background: "var(--accent-secondary-soft)",
      color: "var(--text-primary)",
    };
  }
  if (type === "del") {
    return {
      background: "var(--btn-danger-soft)",
      color: "var(--text-primary)",
    };
  }
  if (type === "meta") {
    return { color: "var(--text-muted)" };
  }
  return {};
}

function displayHash(hash) {
  const value = String(hash || "");
  return /^[0-9a-f]{24}$/i.test(value) ? value.slice(-7) : value.slice(0, 7);
}

function DiffHunk({ hunk, mode }) {
  let oldNumber = hunk.oldStart;
  let newNumber = hunk.newStart;
  const rows = hunk.lines.map((value, index) => {
    const marker = value[0];
    const type =
      marker === "+"
        ? "add"
        : marker === "-"
          ? "del"
          : marker === "\\"
            ? "meta"
            : "context";
    const row = {
      key: `${index}-${value}`,
      text: type === "meta" ? value : value.slice(1),
      type,
      oldNumber: null,
      newNumber: null,
    };
    if (type === "add") {
      row.newNumber = newNumber++;
    } else if (type === "del") {
      row.oldNumber = oldNumber++;
    } else if (type === "context") {
      row.oldNumber = oldNumber++;
      row.newNumber = newNumber++;
    }
    return row;
  });

  const header = `@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`;
  if (mode === "split") {
    const oldRows = rows.filter((row) => row.type !== "add");
    const newRows = rows.filter((row) => row.type !== "del");
    return (
      <div
        key={header}
        className="mb-3 border rounded overflow-hidden"
        style={{ borderColor: "var(--border-hairline)" }}
      >
        <div
          className="px-2 py-1 font-mono-code text-xs"
          style={{ background: "var(--bg-sidebar)", color: "var(--accent-primary)" }}
        >
          {header}
        </div>
        <div
          className="grid grid-cols-2 divide-x"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          {[oldRows, newRows].map((sideRows, sideIndex) => (
            <table key={sideIndex} className="w-full border-collapse">
              <tbody>
                {sideRows.map((row) => {
                  const number = sideIndex === 0 ? row.oldNumber : row.newNumber;
                  const rowType =
                    row.type === "meta"
                      ? "meta"
                      : sideIndex === 0 && row.type === "del"
                        ? "del"
                        : sideIndex === 1 && row.type === "add"
                          ? "add"
                          : "context";
                  return (
                    <tr key={row.key} style={lineStyle(rowType)}>
                      <td
                        className="select-none text-right px-2 py-0.5 text-xs"
                        style={{
                          width: 42,
                          color: "var(--text-muted)",
                          borderRight: "1px solid var(--border-hairline)",
                        }}
                      >
                        {number ?? ""}
                      </td>
                      <td className="px-2 py-0.5 whitespace-pre font-mono-code text-xs">
                        {row.text || " "}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      key={header}
      className="mb-3 border rounded overflow-hidden"
      style={{ borderColor: "var(--border-hairline)" }}
    >
      <div
        className="px-2 py-1 font-mono-code text-xs"
        style={{ background: "var(--bg-sidebar)", color: "var(--accent-primary)" }}
      >
        {header}
      </div>
      <table className="w-full border-collapse">
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} style={lineStyle(row.type)}>
              <td
                className="select-none text-right px-2 py-0.5 text-xs"
                style={{
                  width: 42,
                  color: "var(--text-muted)",
                  borderRight: "1px solid var(--border-hairline)",
                }}
              >
                {row.oldNumber ?? ""}
              </td>
              <td
                className="select-none text-right px-2 py-0.5 text-xs"
                style={{
                  width: 42,
                  color: "var(--text-muted)",
                  borderRight: "1px solid var(--border-hairline)",
                }}
              >
                {row.newNumber ?? ""}
              </td>
              <td
                className="select-none text-center px-1 text-xs font-bold"
                style={{
                  width: 20,
                  color:
                    row.type === "add"
                      ? "var(--accent-secondary)"
                      : row.type === "del"
                        ? "var(--btn-danger)"
                        : "var(--text-muted)",
                }}
              >
                {row.type === "add" ? "+" : row.type === "del" ? "-" : " "}
              </td>
              <td className="px-2 py-0.5 whitespace-pre font-mono-code text-xs">
                {row.text || " "}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DiffFile({ file, fileId, mode }) {
  const lineCount = file.hunks.reduce((count, hunk) => count + hunk.lines.length, 0);
  const [open, setOpen] = useState(lineCount <= 120);
  const statusColor =
    file.status === "added"
      ? "var(--accent-secondary)"
      : file.status === "deleted"
        ? "var(--btn-danger)"
        : "var(--accent-primary)";

  return (
    <section
      id={fileId}
      className="border rounded overflow-hidden"
      style={{ borderColor: "var(--border-hairline)" }}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-left cursor-pointer"
        style={{ background: "var(--bg-sidebar)", color: "var(--text-primary)" }}
      >
        <span className="font-mono-code text-xs break-all">{file.path}</span>
        <span className="flex items-center gap-2 text-xs font-mono-code shrink-0">
          <span className="uppercase font-bold" style={{ color: statusColor }}>
            {file.status}
          </span>
          <span style={{ color: "var(--accent-secondary)" }}>+{file.additions}</span>
          <span style={{ color: "var(--btn-danger)" }}>-{file.deletions}</span>
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </span>
      </button>
      {open && (
        <div className="p-2 overflow-x-auto" style={{ background: "var(--bg-canvas)" }}>
          {file.hunks.length ? (
            file.hunks.map((hunk) => (
              <DiffHunk
                key={`${hunk.oldStart}-${hunk.newStart}`}
                hunk={hunk}
                mode={mode}
              />
            ))
          ) : (
            <p className="px-2 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
              No textual diff is available for this file.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function DiffPanel({ entry, mode, setMode, commitId }) {
  if (entry?.loading) {
    return (
      <div className="space-y-2 p-4" aria-label="Loading commit diff">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-8 rounded animate-pulse"
            style={{ background: "var(--bg-sidebar)" }}
          />
        ))}
      </div>
    );
  }
  if (entry?.error) {
    return (
      <div className="p-4 text-sm" role="alert" style={{ color: "var(--btn-danger)" }}>
        <span>{entry.error} </span>
        <button
          type="button"
          className="underline cursor-pointer"
          onClick={entry.onRetry}
        >
          Retry
        </button>
      </div>
    );
  }

  const files = entry?.data?.files || [];
  return (
    <div className="space-y-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="font-mono-code" style={{ color: "var(--text-muted)" }}>
          {entry?.data?.fileCount ?? files.length} files changed{" "}
          <span style={{ color: "var(--accent-secondary)" }}>
            +{entry?.data?.additions ?? 0}
          </span>{" "}
          <span style={{ color: "var(--btn-danger)" }}>
            -{entry?.data?.deletions ?? 0}
          </span>
        </div>
        <div
          className="flex items-center gap-1 border rounded p-0.5"
          style={{
            borderColor: "var(--border-hairline)",
            background: "var(--bg-canvas)",
          }}
        >
          {["unified", "split"].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`px-2.5 py-1 rounded text-xs capitalize cursor-pointer ${mode === value ? "btn-primary-soft" : "btn"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      {files.length ? (
        <>
          <nav className="flex flex-wrap gap-2" aria-label="Changed files">
            {files.map((file, index) => {
              const fileId = `diff-${encodeURIComponent(commitId)}-${index}`;
              return (
                <button
                  type="button"
                  key={fileId}
                  onClick={() =>
                    document
                      .getElementById(fileId)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }
                  className="font-mono-code text-xs underline cursor-pointer"
                  style={{ color: "var(--accent-primary)" }}
                >
                  {file.path}
                </button>
              );
            })}
          </nav>
          {files.map((file, index) => (
            <DiffFile
              key={`${file.path}-${index}`}
              file={file}
              fileId={`diff-${encodeURIComponent(commitId)}-${index}`}
              mode={mode}
            />
          ))}
        </>
      ) : (
        <p className="py-4 text-xs" style={{ color: "var(--text-muted)" }}>
          No files changed in this commit.
        </p>
      )}
    </div>
  );
}

export default function CommitHistory({
  repoId: propRepoId,
  commitsState: propCommitsState,
  isOwner = false,
}) {
  const { repoId: routeRepoId, id: routeId } = useParams();
  const location = useLocation();
  const activeRepoId = propRepoId || routeRepoId || routeId;
  const { data: repo } = useRepository(activeRepoId);
  const commitsState = useCommits(activeRepoId, propCommitsState);
  const commits = useMemo(() => {
    if (commitsState?.commits) return commitsState.commits;
    return seedDataEnabled ? getCommitsForRepo(activeRepoId) || [] : [];
  }, [commitsState?.commits, activeRepoId]);
  const diffStore = {}; // module level, above the component
  // then seed state from it:
  const [diffCache, setDiffCache] = useState(() => diffStore[activeRepoId] || {});
  useEffect(() => {
    diffStore[activeRepoId] = diffCache;
  }, [activeRepoId, diffCache]);
  const [expandedCommitId, setExpandedCommitId] = useState(null);
  const [diffRetry, setDiffRetry] = useState(0);
  const [diffMode, setDiffMode] = useState("unified");
  const [commitOverrides, setCommitOverrides] = useState({});
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState("");
  const [copyState, setCopyState] = useState({ id: "", status: "" });

  const copyHash = async (commitId, value) => {
    let status = "ok";
    try {
      await navigator.clipboard.writeText(String(value));
    } catch {
      status = "error";
    }
    setCopyState({ id: commitId, status });
    setTimeout(() => setCopyState({ id: "", status: "" }), 1500);
  };
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const requestedCommit = params.get("diff");
    const requestedPath = params.get("path");
    if (requestedCommit) {
      const commit = commits.find((item) =>
        [item._id, item.hash].some((value) => String(value || "") === requestedCommit),
      );
      if (commit) setExpandedCommitId(String(commit._id || commit.hash));
      return;
    }
    if (requestedPath) {
      const commit = [...commits]
        .reverse()
        .find((item) =>
          [...(item.changedFiles || []), ...(item.files || [])].some((file) =>
            String(file.path || file).endsWith(requestedPath),
          ),
        );
      if (commit) setExpandedCommitId(String(commit._id || commit.hash));
    }
  }, [commits, location.search]);

  useEffect(() => {
    if (!expandedCommitId || !activeRepoId || diffCache[expandedCommitId])
      return undefined;
    if (!/^[0-9a-fA-F]{24}$/.test(activeRepoId)) {
      const sourceCommit = commits.find(
        (commit) => String(commit._id || commit.hash) === expandedCommitId,
      );
      const data = getSeedDiff(sourceCommit);
      setDiffCache((cache) => ({
        ...cache,
        [expandedCommitId]: data
          ? { data }
          : { error: "No diff is available for this sample commit." },
      }));
      return undefined;
    }

    setDiffCache((cache) => ({
      ...cache,
      [expandedCommitId]: { loading: true },
    }));
    getCommitDiff(activeRepoId, expandedCommitId)
      .then(({ data }) => {
        setDiffCache((cache) => ({
          ...cache,
          [expandedCommitId]: { data },
        }));
      })
      .catch((error) => {
        setDiffCache((cache) => ({
          ...cache,
          [expandedCommitId]: {
            error: error.response?.data?.message || "Could not load this commit diff.",
            onRetry: () => {
              setDiffCache((current) => {
                const next = { ...current };
                delete next[expandedCommitId];
                return next;
              });
              setDiffRetry((value) => value + 1);
            },
          },
        }));
      });
    return undefined;
  }, [activeRepoId, expandedCommitId, diffCache, diffRetry, commits]);

  const handleMarkReviewed = async (commitId) => {
    setActionLoading(commitId);
    setActionError("");
    try {
      const { data } = await markCommitReviewed(activeRepoId, commitId);
      setCommitOverrides((current) => ({
        ...current,
        [commitId]: { reviewedAt: data.reviewedAt, reviewedBy: data.reviewedBy },
      }));
    } catch (error) {
      setActionError(
        error.response?.data?.message || "Could not mark commit reviewed.",
      );
    } finally {
      setActionLoading("");
    }
  };

  const handleRevert = async (commit) => {
    const commitId = String(commit._id);
    if (!window.confirm(`Revert "${commit.message}"?`)) return;
    setActionLoading(commitId);
    setActionError("");
    try {
      await revertCommit(activeRepoId, commitId);
      await commitsState.reload?.();
    } catch (error) {
      setActionError(error.response?.data?.message || "Could not revert this commit.");
    } finally {
      setActionLoading("");
    }
  };

  return (
    <div className="space-y-4">
      <div
        className="komorebi-card rounded p-4 space-y-4"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-hairline)",
          boxShadow: "var(--shadow-pixel-sm)",
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div>
            <h2
              className="font-pixel text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              Commit Snapshots
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
              Expand a commit to inspect its changed files and diff.
            </p>
          </div>
          <span
            className="font-mono-code text-xs font-semibold"
            style={{ color: "var(--text-muted)" }}
          >
            {commits.length} total commits
          </span>
        </div>

        {actionError && (
          <p role="alert" className="text-xs" style={{ color: "var(--btn-danger)" }}>
            {actionError}
          </p>
        )}
        {commitsState?.error && (
          <ErrorState
            message={commitsState.error}
            onRetry={commitsState.reload}
          />
        )}

        <div className="space-y-2.5">
          {commits.length === 0 && (
            <div className="komorebi-empty-state">
              <span className="komorebi-empty-illustration">
                <PixelIcon name="plant" size={30} />
              </span>
              <span className="font-pixel">No commits just yet</span>
              <span>
                It's a quiet little branch. Your first snapshot will show up here.
              </span>
            </div>
          )}
          {commits.map((sourceCommit, index) => {
            const commit = {
              ...sourceCommit,
              ...commitOverrides[String(sourceCommit._id)],
            };
            const commitId = String(commit._id || commit.hash || index);
            const isExpanded = expandedCommitId === commitId;
            const isHead = commit.isHead ?? index === commits.length - 1;
            const hash = String(commit.hash || commit._id || "");
            const shortHash = displayHash(hash);
            const fileCount = commit.fileCount ?? commit.files?.length ?? 0;
            const additions = commit.additions ?? commit.fileStats?.added ?? 0;
            const deletions = commit.deletions ?? commit.fileStats?.removed ?? 0;
            const authorName =
              commit.author?.username || repo?.owner?.username || "unknown";
            const committedAt = commit.createdAt || commit.timestamp;
            const reviewed = Boolean(commit.reviewedAt);

            return (
              <article
                key={commitId}
                className="komorebi-card komorebi-card-hover rounded overflow-hidden"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: isExpanded
                    ? "var(--accent-primary)"
                    : "var(--border-hairline)",
                }}
              >
                <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="font-semibold text-xs"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {commit.message}
                      </span>
                      {isHead && (
                        <span
                          className="font-mono-code text-xs px-1.5 py-0.5 rounded font-bold"
                          style={{
                            color: "var(--accent-secondary)",
                            border: "1px solid var(--accent-secondary)",
                          }}
                        >
                          HEAD
                        </span>
                      )}
                      {commit.reviewRequested && (
                        <span
                          className="font-mono-code text-xs px-1.5 py-0.5 rounded"
                          style={{
                            color: "var(--accent-primary)",
                            border: "1px solid var(--accent-primary)",
                          }}
                        >
                          Review requested
                        </span>
                      )}
                      {reviewed && (
                        <span
                          className="font-mono-code text-xs px-1.5 py-0.5 rounded"
                          style={{
                            color: "var(--accent-secondary)",
                            border: "1px solid var(--accent-secondary)",
                          }}
                        >
                          Reviewed
                        </span>
                      )}
                    </div>
                    <div
                      className="font-mono-code text-xs"
                      style={{ color: "var(--text-muted)" }}
                    >
                      @{authorName} committed{" "}
                      <time
                        dateTime={committedAt}
                        title={
                          committedAt
                            ? new Date(committedAt).toLocaleString()
                            : undefined
                        }
                      >
                        {committedAt ? relativeTime(committedAt) : "time unavailable"}
                      </time>
                      {" · "}
                      {fileCount} {fileCount === 1 ? "file" : "files"} changed{" "}
                      <span style={{ color: "var(--accent-secondary)" }}>
                        +{additions}
                      </span>{" "}
                      <span style={{ color: "var(--btn-danger)" }}>-{deletions}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      title={hash}
                      className="font-mono-code text-xs px-2 py-1 rounded"
                      style={{/* unchanged */}}
                    >
                      {shortHash || "unknown"}
                    </span>
                    <button
                      type="button"
                      title="Copy commit hash"
                      aria-label={`Copy commit hash ${shortHash}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        copyHash(commitId, hash);
                      }}
                      className="komorebi-btn px-2 py-1 text-xs cursor-pointer"
                      style={{ minWidth: 120 }}
                    >
                      {copyState.id === commitId
                        ? copyState.status === "ok"
                          ? "Copied ✓"
                          : "Copy failed"
                        : "Copy CommitHash"}
                    </button>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedCommitId(isExpanded ? null : commitId)}
                      className="komorebi-btn px-2.5 py-1 text-xs font-mono-code cursor-pointer"
                    >
                      {isExpanded ? "Hide Diff ↑" : "View Diff ↓"}
                    </button>
                  </div>
                </div>

                {isOwner && (
                  <div className="px-3.5 pb-3 flex flex-wrap gap-2">
                    {commit.reviewRequested && !reviewed && (
                      <button
                        type="button"
                        disabled={actionLoading === commitId}
                        onClick={() => handleMarkReviewed(commitId)}
                        className="komorebi-btn px-2.5 py-1 text-xs cursor-pointer disabled:opacity-50"
                      >
                        {actionLoading === commitId ? "Saving…" : "Mark reviewed"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={actionLoading === commitId}
                      onClick={() => handleRevert(commit)}
                      className="komorebi-btn px-2.5 py-1 text-xs cursor-pointer disabled:opacity-50"
                    >
                      Revert
                    </button>
                  </div>
                )}

                {isExpanded && (
                  <div
                    className="border-t"
                    style={{
                      borderColor: "var(--border-hairline)",
                      background: "var(--bg-surface)",
                    }}
                  >
                    <DiffPanel
                      entry={diffCache[commitId]}
                      mode={diffMode}
                      setMode={setDiffMode}
                      commitId={commitId}
                    />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
