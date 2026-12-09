// RepoCollaborators.jsx — collaborator management panel for repositories.
// Allows owners to list, add, and remove repository collaborators with live socket room eviction.
// Talks to: api/repositories.js (listCollaborators, addCollaborator, removeCollaborator).

import { useState, useEffect, useCallback } from "react";
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  Chip,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import { Link, useParams } from "react-router-dom";
import { getRepoById } from "../../seed/seed";
import { seedDataEnabled } from "../../utils/seedData";
import CharacterAvatar from "../common/CharacterAvatar";
import {
  listCollaborators,
  addCollaborator,
  removeCollaborator,
} from "../../api/repositories";
import LoadingState from "../common/LoadingState";
import ErrorState from "../common/ErrorState";

const timeAgo = (value) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

// Displays and manages collaborators for a repository.
export default function RepoCollaborators({
  repoId: propRepoId,
  isOwner = false,
  collabRequestState,
}) {
  const { repoId: routeRepoId, id: routeId } = useParams();
  const repoId = propRepoId || routeRepoId || routeId;

  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionNotice, setActionNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyUser, setBusyUser] = useState(null);
  const {
    pendingRequests = [],
    loading: requestsLoading = false,
    error: requestsError = "",
    busyRequest = null,
    revision = 0,
    resolveRequest,
  } = collabRequestState || {};

  // Loads current collaborators list.
  const loadCollaborators = useCallback(async () => {
    setLoading(true);
    setError("");

    const seedRepo = seedDataEnabled ? getRepoById(repoId) : null;
    const seedCollabs = seedRepo?.collaborators || [];
    const isMongoId = /^[0-9a-fA-F]{24}$/.test(repoId);

    if (!isMongoId && seedDataEnabled) {
      setCollaborators(seedCollabs);
      setLoading(false);
      return;
    }

    try {
      const res = await listCollaborators(repoId);
      const list = res.data?.collaborators || [];
      setCollaborators(list.length === 0 && seedDataEnabled ? seedCollabs : list);
    } catch (err) {
      if (err.response?.status === 403) {
        setError("Only repository owners can view the detailed collaborators management list.");
      } else {
        setCollaborators([]);
        setError(err.response?.data?.message || "Couldn't load collaborators. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, [repoId]);

  useEffect(() => {
    loadCollaborators();
  }, [loadCollaborators]);

  useEffect(() => {
    if (revision > 0) loadCollaborators();
  }, [loadCollaborators, revision]);

  const handleRequestDecision = async (request, decision) => {
    const author = request.author?.username || "this user";
    const action = decision === "grant" ? "grant" : "reject";
    if (!window.confirm(`Are you sure you want to ${action} ${author}'s request?`)) {
      return;
    }
    setActionError("");
    setActionNotice("");
    try {
      if (!resolveRequest) {
        throw new Error("Collaboration request actions are unavailable.");
      }
      const response = await resolveRequest(
        request._id,
        decision,
        loadCollaborators,
      );
      setActionNotice(
        response?.message ||
          (decision === "grant" ? "Request granted." : "Request rejected."),
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || `Failed to ${action} request.`,
      );
    }
  };

  // Adds a user as a collaborator.
  const handleAddCollaborator = async (e) => {
    e.preventDefault();
    const target = username.trim();
    if (!target) return;

    setSubmitting(true);
    setActionError("");
    setActionNotice("");
    try {
      const res = await addCollaborator(repoId, target);
      setCollaborators(res.data?.collaborators || []);
      setUsername("");
      setActionNotice(res.data?.message || `Added ${target} as collaborator.`);
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || "Failed to add collaborator.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Removes a collaborator by username.
  const handleRemoveCollaborator = async (targetUsername) => {
    if (!window.confirm(`Remove ${targetUsername} from collaborators?`)) return;

    setBusyUser(targetUsername);
    setActionError("");
    setActionNotice("");
    try {
      const res = await removeCollaborator(repoId, targetUsername);
      setCollaborators(res.data?.collaborators || []);
      setActionNotice(
        res.data?.message || `Removed ${targetUsername} from collaborators.`,
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message || err.message || "Failed to remove collaborator.",
      );
    } finally {
      setBusyUser(null);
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
      {/* Header */}
      <Box
        sx={{
          p: 2,
          backgroundColor: "var(--bg-sidebar)",
          borderBottom: "1px solid var(--border-hairline)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography sx={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
          Collaborators ({collaborators.length})
        </Typography>
        {isOwner ? (
          <Chip
            label="Owner Access"
            size="small"
            sx={{
              height: 20,
              fontSize: 12,
              backgroundColor: "var(--btn-success-soft)",
              color: "var(--btn-success)",
              border: "1px solid var(--btn-success)",
            }}
          />
        ) : (
          <Chip
            label="Read-Only"
            size="small"
            sx={{
              height: 20,
              fontSize: 12,
              backgroundColor: "var(--btn-neutral-soft)",
              color: "var(--text-muted)",
            }}
          />
        )}
      </Box>

      {/* Global Notices */}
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
      {isOwner && requestsError && (
        <Box sx={{ p: 2 }}>
          <ErrorState message={requestsError} />
        </Box>
      )}

      {/* Add collaborator form (owner only) */}
      {isOwner && (
        <Box
          component="form"
          onSubmit={handleAddCollaborator}
          sx={{
            p: 2,
            borderBottom: "1px solid var(--border-hairline)",
            backgroundColor: "var(--bg-sidebar)",
            display: "flex",
            gap: 1.5,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <TextField
            className="komorebi-input"
            size="small"
            placeholder="Username to add..."
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={submitting}
            sx={{
              flex: "1 1 200px",
              "& .MuiOutlinedInput-root": {
                backgroundColor: "var(--bg-canvas)",
                color: "var(--text-secondary)",
                fontSize: "13px",
                "& fieldset": { borderColor: "var(--border-hairline)" },
                "&:hover fieldset": { borderColor: "var(--accent-primary)" },
              },
            }}
          />
          <Button
            className="btn-primary"
            type="submit"
            size="small"
            variant="contained"
            disabled={submitting || !username.trim()}
            sx={{
              backgroundColor: "var(--btn-primary)",
              color: "var(--btn-primary-fg)",
              textTransform: "none",
              fontSize: "12px",
              fontWeight: 600,
              "&:hover": { backgroundColor: "var(--btn-primary)" },
            }}
          >
            {submitting ? (
              <CircularProgress size={14} sx={{ color: "var(--btn-primary-fg)" }} />
            ) : (
              "Add Collaborator"
            )}
          </Button>
        </Box>
      )}

      {loading && <LoadingState message="Loading collaborators..." />}

      {!loading && error && (
        <Box sx={{ p: 2 }}>
          <ErrorState message={error} onRetry={loadCollaborators} />
        </Box>
      )}

      {isOwner && pendingRequests.length > 0 && (
        <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid var(--border-hairline)" }}>
          <Typography sx={{ fontSize: "13px", fontWeight: 600, mb: 0.5 }}>
            Pending requests ({pendingRequests.length})
          </Typography>
          {requestsLoading ? (
            <LoadingState message="Refreshing requests..." />
          ) : (
            pendingRequests.map((request) => {
              const requester = request.author?.username || "Unknown";
              return (
                <Box
                  key={request._id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.25,
                    py: 1.25,
                    borderTop: "1px solid var(--border-hairline)",
                    "&:first-of-type": { borderTop: "none" },
                  }}
                >
                  <CharacterAvatar username={requester} size={34} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
                      @{requester}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {request.description}
                    </Typography>
                    <Typography sx={{ fontSize: 12, color: "var(--text-muted)", mt: 0.25 }}>
                      opened {timeAgo(request.createdAt)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", gap: 0.75, flexShrink: 0 }}>
                    <Button
                      className="btn-success-soft"
                      size="small"
                      variant="outlined"
                      disabled={busyRequest === request._id}
                      onClick={() => handleRequestDecision(request, "grant")}
                      sx={{ fontSize: 12, textTransform: "none", color: "var(--btn-success)" }}
                    >
                      Grant
                    </Button>
                    <Button
                      className="btn-danger-soft"
                      size="small"
                      variant="outlined"
                      color="error"
                      disabled={busyRequest === request._id}
                      onClick={() => handleRequestDecision(request, "reject")}
                      sx={{ fontSize: 12, textTransform: "none", color: "var(--btn-danger)" }}
                    >
                      Reject
                    </Button>
                  </Box>
                </Box>
              );
            })
          )}
        </Box>
      )}

      {!loading && !error && collaborators.length === 0 && (
        <Box sx={{ p: 3, textAlign: "center" }}>
          <Typography sx={{ color: "var(--text-muted)", fontSize: 13 }}>
            It's quiet in here... invite someone to the studio.
          </Typography>
        </Box>
      )}

      {/* Collaborator List */}
      {!loading && !error && collaborators.length > 0 && (
        <List disablePadding>
          {collaborators.map((collab, index) => {
            const name = typeof collab === "string" ? collab : collab?.username || "Unknown";
            const isBusy = busyUser === name;

            return (
              <ListItem
                key={collab._id || name || index}
                sx={{
                  borderTop: index === 0 ? "none" : "1px solid var(--border-hairline)",
                  px: 2,
                  py: 1.5,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <ListItemText
                  primary={
                    <Typography sx={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                      {collab?._id ? (
                        <Link to={`/users/${collab._id}`}>{name}</Link>
                      ) : name}
                    </Typography>
                  }
                  secondary={
                    <Typography sx={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      Write access to push code and participate in team channels
                    </Typography>
                  }
                />

                {isOwner && (
                  <Button
                    className="btn-danger-soft"
                    size="small"
                    variant="outlined"
                    color="error"
                    disabled={isBusy}
                    onClick={() => handleRemoveCollaborator(name)}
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
                    Remove
                  </Button>
                )}

              </ListItem>
            );
          })}
        </List>
      )}
    </Paper>
  );
}
