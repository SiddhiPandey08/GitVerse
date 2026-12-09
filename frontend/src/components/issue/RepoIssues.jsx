// RepoIssues.jsx — issue tracker panel for repositories with collaboration requests.
// Supports creating issues, flagging collaboration requests, and owner approval.
// Talks to: api/issues.js (getRepoIssues, createIssue, updateIssue, deleteIssue, grantCollaborator).

import { Link, useParams } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { SEEDED_ISSUES_AND_COLLAB, getRepoById } from "../../seed/seed";
import { seedDataEnabled } from "../../utils/seedData";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Chip,
  Checkbox,
  FormControlLabel,
  Alert,
  CircularProgress,
} from "@mui/material";
import {
  getRepoIssues,
  createIssue,
  updateIssue,
  deleteIssue,
} from "../../api/issues";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";
import ErrorState from "../common/ErrorState";

// Computes relative time for issue timestamps.
function timeAgo(dateString) {
  const seconds = Math.round((new Date(dateString) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(seconds) >= secs) {
      return rtf.format(Math.round(seconds / secs), unit);
    }
  }
  return "just now";
}

// Renders the repository issues list, creation form, and collaborator grant actions.
export default function RepoIssues({
  repoId: propRepoId,
  isOwner = false,
  canWrite = false,
  currentUserId,
  collabRequestState,
}) {
  const { repoId: routeRepoId, id: routeId } = useParams();
  const repoId = propRepoId || routeRepoId || routeId;

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Form inputs
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [requestCollab, setRequestCollab] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const myCollaborationRequest = collabRequestState?.myRequest || issues.find(
    (issue) =>
      issue.requestCollaboration &&
      String(issue.author?._id || issue.author) === String(currentUserId),
  );

  // Loads issues from the server.
  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError("");

    // Fallback seed issues
    const seedRepo = seedDataEnabled ? getRepoById(repoId) : null;
    const seedIssues = seedDataEnabled
      ? SEEDED_ISSUES_AND_COLLAB.filter(
          (iss) =>
            iss.repository === repoId ||
            iss.repositoryName === repoId ||
            (seedRepo &&
              (iss.repository === seedRepo._id ||
                iss.repositoryName === seedRepo.name)),
        )
      : [];

    const isMongoId = /^[0-9a-fA-F]{24}$/.test(repoId);
    if (!isMongoId && seedDataEnabled && seedIssues.length > 0) {
      setIssues(seedIssues);
      setLoading(false);
      return;
    }

    try {
      const res = await getRepoIssues(repoId);
      if (Array.isArray(res.data) && res.data.length > 0) {
        setIssues(res.data);
      } else if (seedDataEnabled && seedIssues.length > 0) {
        setIssues(seedIssues);
      } else {
        setIssues(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      setIssues([]);
      setError(err.response?.data?.message || err.message || "Failed to load issues.");
    } finally {
      setLoading(false);
    }
  }, [repoId]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  useEffect(() => {
    if (collabRequestState?.revision > 0) loadIssues();
  }, [collabRequestState?.revision, loadIssues]);

  // Handles new issue creation.
  const handleCreateIssue = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setFormError("Title and description are required.");
      return;
    }

    setCreating(true);
    setFormError("");
    try {
      await createIssue({
        repository: repoId,
        title: title.trim(),
        description: description.trim(),
        requestCollaboration: requestCollab && !canWrite,
      });
      setTitle("");
      setDescription("");
      setRequestCollab(false);
      setShowCreateForm(false);
      setActionNotice("Issue created successfully.");
      await loadIssues();
      await collabRequestState?.refreshRequests();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || "Failed to create issue.");
    } finally {
      setCreating(false);
    }
  };

  const handleCollaborationDecision = async (issueId, decision, authorName) => {
    setBusyId(issueId);
    setActionError("");
    setActionNotice("");
    try {
      const response = await collabRequestState.resolveRequest(
        issueId,
        decision,
        loadIssues,
      );
      setActionNotice(
        response?.message ||
          (decision === "grant"
            ? `Granted collaborator access to ${authorName}.`
            : "Collaboration request rejected."),
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message ||
          err.message ||
          `Failed to ${decision} collaboration request.`,
      );
    } finally {
      setBusyId(null);
    }
  };

  // Toggles issue status between open and closed.
  const handleToggleStatus = async (issue) => {
    setBusyId(issue._id);
    setActionError("");
    setActionNotice("");
    const newStatus = issue.status === "open" ? "closed" : "open";
    try {
      await updateIssue(issue._id, { status: newStatus });
      setActionNotice(`Issue marked as ${newStatus}.`);
      await loadIssues();
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || "Failed to update issue status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  // Deletes an issue.
  const handleDeleteIssue = async (issueId) => {
    if (!window.confirm("Are you sure you want to delete this issue?")) return;
    setBusyId(issueId);
    setActionError("");
    setActionNotice("");
    try {
      await deleteIssue(issueId);
      setActionNotice("Issue deleted.");
      await loadIssues();
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || "Failed to delete issue.",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Paper
      elevation={0}
      className="komorebi-card komorebi-card-hover"
      sx={{
        backgroundColor: "var(--bg-surface)",
        border: "1px solid var(--border-hairline)",
        borderRadius: "6px",
        mb: 3,
        overflow: "hidden",
      }}
    >
      {/* Header bar */}
      <Box
        sx={{
          p: 2,
          backgroundColor: "var(--bg-sidebar)",
          borderBottom: "1px solid var(--border-hairline)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 1.5,
        }}
      >
        <Typography sx={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
          Issues ({issues.length})
        </Typography>

        <Button
          className={showCreateForm ? "btn" : "btn-primary"}
          size="small"
          variant="contained"
          onClick={() => setShowCreateForm((prev) => !prev)}
          sx={{
            backgroundColor: showCreateForm
              ? "var(--btn-neutral)"
              : "var(--btn-primary)",
            color: showCreateForm
              ? "var(--btn-neutral-fg)"
              : "var(--btn-primary-fg)",
            textTransform: "none",
            fontSize: "12px",
            fontWeight: 600,
            "&:hover": {
              backgroundColor: showCreateForm
                ? "var(--btn-neutral-soft)"
                : "var(--btn-primary)",
            },
          }}
        >
          {showCreateForm ? "Cancel" : "New Issue"}
        </Button>
        {!canWrite && (
          <Button
            className="btn-info-soft"
            size="small"
            variant="outlined"
            disabled={myCollaborationRequest?.status === "pending" || creating}
            onClick={() => {
              setRequestCollab(true);
              setShowCreateForm(true);
            }}
          >
            {myCollaborationRequest?.status === "pending"
              ? "Request pending"
              : myCollaborationRequest?.status === "rejected"
                ? "Request rejected"
                : myCollaborationRequest?.status === "approved"
                  ? "Collaborator approved"
                  : "Ask to collaborate"}
          </Button>
        )}
      </Box>

      {/* Global Action Notices */}
      {actionNotice && (
        <Alert
          severity="success"
          onClose={() => setActionNotice("")}
          sx={{ borderRadius: 0, backgroundColor: "var(--btn-success-soft)", color: "var(--btn-success)" }}
        >
          {actionNotice}
        </Alert>
      )}
      {actionError && (
        <Alert
          severity="error"
          onClose={() => setActionError("")}
          sx={{ borderRadius: 0, backgroundColor: "var(--btn-danger-soft)", color: "var(--btn-danger)" }}
        >
          {actionError}
        </Alert>
      )}
      {!isOwner && myCollaborationRequest?.status === "rejected" && (
        <Alert severity="info" sx={{ borderRadius: 0 }}>
          Your collaboration request was rejected by the repository owner.
        </Alert>
      )}

      {/* New Issue Collapsible Form */}
      {showCreateForm && (
        <Box
          component="form"
          onSubmit={handleCreateIssue}
          sx={{
            p: 2.5,
            borderBottom: "1px solid var(--border-hairline)",
            backgroundColor: "var(--bg-sidebar)",
          }}
        >
          <Typography sx={{ fontSize: "14px", fontWeight: 600, mb: 1.5, color: "var(--text-primary)" }}>
            Open a New Issue
          </Typography>

          {formError && (
            <Alert severity="error" sx={{ mb: 2, py: 0, fontSize: "12px" }}>
              {formError}
            </Alert>
          )}

          <TextField
            className="komorebi-input"
            fullWidth
            size="small"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={creating}
            sx={{
              mb: 1.5,
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--bg-canvas)",
                color: "var(--text-secondary)",
                "& fieldset": { borderColor: "var(--border-hairline)" },
                "&:hover fieldset": { borderColor: "var(--accent-primary)" },
              },
            }}
          />

          <TextField
            className="komorebi-input"
            fullWidth
            multiline
            rows={3}
            size="small"
            placeholder="Describe the issue or propose your collaboration..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={creating}
            sx={{
              mb: 1.5,
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--bg-canvas)",
                color: "var(--text-secondary)",
                "& fieldset": { borderColor: "var(--border-hairline)" },
                "&:hover fieldset": { borderColor: "var(--accent-primary)" },
              },
            }}
          />

          {!canWrite && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={requestCollab}
                  onChange={(e) => setRequestCollab(e.target.checked)}
                  disabled={creating}
                  sx={{
                    color: "var(--text-muted)",
                    "&.Mui-checked": { color: "var(--accent-primary)" },
                  }}
                />
              }
              label={
                <Typography sx={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                  Request to be added as a collaborator on this repository
                </Typography>
              }
              sx={{ mb: 1.5 }}
            />
          )}

          <Box sx={{ display: "flex", gap: 1 }}>
            <Button
              className="btn-primary"
              type="submit"
              size="small"
              variant="contained"
              disabled={creating}
              sx={{
                backgroundColor: "var(--btn-primary)",
                color: "var(--btn-primary-fg)",
                textTransform: "none",
                fontSize: "12px",
                fontWeight: 600,
                "&:hover": { backgroundColor: "var(--btn-primary)" },
              }}
            >
              {creating ? <CircularProgress size={14} sx={{ color: "var(--btn-primary-fg)" }} /> : "Submit Issue"}
            </Button>
            <Button
              className="btn"
              size="small"
              variant="outlined"
              disabled={creating}
              onClick={() => setShowCreateForm(false)}
              sx={{
                color: "var(--text-muted)",
                borderColor: "var(--border-hairline)",
                textTransform: "none",
                fontSize: "12px",
              }}
            >
              Cancel
            </Button>
          </Box>
        </Box>
      )}

      {loading && <LoadingState message="Loading issues..." />}

      {!loading && error && (
        <Box sx={{ p: 2 }}>
          <ErrorState message={error} onRetry={loadIssues} />
        </Box>
      )}

      {!loading && !error && issues.length === 0 && (
        <EmptyState message="It's quiet in here... the next little bug report can start a story." />
      )}

      {/* Issues list */}
      {!loading &&
        !error &&
        issues.map((issue, idx) => {
          const isAuthor =
            currentUserId && String(issue.author?._id || issue.author) === String(currentUserId);
          const canManage = isOwner || isAuthor;
          const isBusy = busyId === issue._id;

          return (
            <Box
              key={issue._id}
              sx={{
                p: 2,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 2,
                borderTop: idx === 0 ? "none" : "1px solid var(--border-hairline)",
              }}
            >
              <Box sx={{ minWidth: 0, flex: "1 1 300px" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 0.5 }}>
                  {/* Status chip */}
                  <Chip
                    label={issue.status}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: 12,
                      fontWeight: 600,
                      textTransform: "capitalize",
                      backgroundColor:
                        issue.status === "open"
                          ? "var(--btn-success-soft)"
                          : "var(--btn-neutral-soft)",
                      color:
                        issue.status === "open"
                          ? "var(--btn-success)"
                          : "var(--btn-neutral-fg)",
                      border: "1px solid var(--border-hairline)",
                    }}
                  />

                  <Typography sx={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                    <Link to={`/repositories/${repoId}/issues/${issue._id}`}>
                      {issue.title}
                    </Link>
                  </Typography>

                  {/* Collaboration request badge */}
                  {issue.requestCollaboration && (
                    <Chip
                      label="Collaboration Request"
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: 12,
                        backgroundColor: "var(--btn-info-soft)",
                        color: "var(--btn-info)",
                        border: "1px solid var(--border-hairline)",
                      }}
                    />
                  )}
                </Box>

                <Typography sx={{ fontSize: "13px", color: "var(--text-secondary)", mb: 0.75, whiteSpace: "pre-wrap" }}>
                  {issue.description}
                </Typography>

                <Typography sx={{ fontSize: "12px", color: "var(--text-muted)" }}>
                  opened by{" "}
                  {issue.author?._id ? (
                    <Link to={`/users/${issue.author._id}`}>
                      {issue.author.username}
                    </Link>
                  ) : (
                    "Unknown"
                  )}{" "}
                  {timeAgo(issue.createdAt)}
                </Typography>
              </Box>

              {/* Action Buttons */}
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                {/* Owner Grant Collaborator button */}
                {isOwner && issue.requestCollaboration && issue.status === "pending" && (
                  <>
                    <Button
                      className="btn-success-soft"
                      size="small"
                      variant="outlined"
                      disabled={isBusy || collabRequestState?.busyRequest === issue._id}
                      onClick={() =>
                        handleCollaborationDecision(
                          issue._id,
                          "grant",
                          issue.author?.username || "user",
                        )
                      }
                      sx={{
                        fontSize: "12px",
                        py: 0.25,
                        px: 1,
                        textTransform: "none",
                        color: "var(--btn-success)",
                        borderColor: "var(--btn-success)",
                        backgroundColor: "var(--btn-success-soft)",
                        "&:hover": { backgroundColor: "var(--btn-success-soft)" },
                      }}
                    >
                      Grant Collaborator
                    </Button>
                    <Button
                      className="btn-danger-soft"
                      size="small"
                      variant="outlined"
                      disabled={isBusy || collabRequestState?.busyRequest === issue._id}
                      onClick={() =>
                        handleCollaborationDecision(issue._id, "reject")
                      }
                      sx={{
                        fontSize: "12px",
                        py: 0.25,
                        px: 1,
                        textTransform: "none",
                        color: "var(--btn-danger)",
                        borderColor: "var(--btn-danger)",
                      }}
                    >
                      Reject
                    </Button>
                  </>
                )}

                {/* Status Toggle Button (Author or Owner) */}
                {canManage && !issue.requestCollaboration && (
                  <Button
                    className="btn"
                    size="small"
                    variant="outlined"
                    disabled={isBusy}
                    onClick={() => handleToggleStatus(issue)}
                    sx={{
                      fontSize: "12px",
                      py: 0.25,
                      px: 1,
                      textTransform: "none",
                      color: "var(--text-secondary)",
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-subtle)",
                      "&:hover": { backgroundColor: "var(--border-hairline)" },
                    }}
                  >
                    {issue.status === "open" ? "Close" : "Reopen"}
                  </Button>
                )}

                {/* Delete Button (Author or Owner) */}
                {canManage && (
                  <Button
                    className="btn-danger-soft"
                    size="small"
                    variant="outlined"
                    color="error"
                    disabled={isBusy}
                    onClick={() => handleDeleteIssue(issue._id)}
                    sx={{
                      fontSize: "12px",
                      py: 0.25,
                      px: 1,
                      textTransform: "none",
                      color: "var(--btn-danger)",
                      borderColor: "var(--border-hairline)",
                      backgroundColor: "var(--bg-subtle)",
                      "&:hover": { backgroundColor: "var(--btn-danger-soft)" },
                    }}
                  >
                    Delete
                  </Button>
                )}
              </Box>
            </Box>
          );
        })}
    </Paper>
  );
}
