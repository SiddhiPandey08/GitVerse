import { useCallback, useEffect, useState } from "react";
import {
  getCollaborationRequests,
  getRepoIssues,
  grantCollaborator,
  rejectCollaborationRequest,
} from "../api/issues";
import { connectSocket } from "../utils/socketManager";
import { SOCKET_URL } from "../config/runtimeConfig";

export default function useCollabRequests(repoId, isOwner, currentUserId) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyRequest, setBusyRequest] = useState(null);
  const [revision, setRevision] = useState(0);

  const refreshRequests = useCallback(async () => {
    if (!repoId || !/^[0-9a-fA-F]{24}$/.test(repoId)) {
      setRequests([]);
      return;
    }

    setLoading(true);
    setError("");
    try {
      if (isOwner) {
        const response = await getCollaborationRequests(repoId, "pending");
        setRequests(Array.isArray(response.data) ? response.data : []);
      } else {
        const response = await getRepoIssues(repoId);
        const ownRequests = (Array.isArray(response.data) ? response.data : [])
          .filter((issue) => issue.requestCollaboration)
          .filter(
            (issue) =>
              String(issue.author?._id || issue.author) ===
              String(currentUserId),
          );
        setRequests(ownRequests);
      }
      setRevision((value) => value + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          requestError.message ||
          "Failed to load collaboration requests.",
      );
    } finally {
      setLoading(false);
    }
  }, [currentUserId, isOwner, repoId]);

  useEffect(() => {
    refreshRequests();
  }, [refreshRequests]);

  useEffect(() => {
    if (!repoId || !/^[0-9a-fA-F]{24}$/.test(repoId)) return undefined;
    const socket = connectSocket(SOCKET_URL, {
      auth: { token: localStorage.getItem("token") },
      transports: ["websocket", "polling"],
    });
    const joinRepoRoom = () => socket.emit("join-repo-room", repoId);
    socket.on("connect", joinRepoRoom);
    socket.on("collaboration:updated", (event) => {
      if (!event?.repoId || String(event.repoId) === String(repoId)) {
        refreshRequests();
      }
    });
    if (socket.connected) joinRepoRoom();

    const refreshOnFocus = () => {
      if (document.visibilityState === "visible") refreshRequests();
    };
    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnFocus);

    return () => {
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnFocus);
      socket.disconnect();
    };
  }, [refreshRequests, repoId]);

  const resolveRequest = useCallback(
    async (requestId, decision, onResolved) => {
      setBusyRequest(requestId);
      setError("");
      try {
        const response =
          decision === "grant"
            ? await grantCollaborator(requestId)
            : await rejectCollaborationRequest(requestId);
        await refreshRequests();
        if (onResolved) await onResolved();
        return response.data;
      } finally {
        setBusyRequest(null);
      }
    },
    [refreshRequests],
  );

  const pendingRequests = isOwner
    ? requests.filter((request) => request.status === "pending")
    : [];
  const myRequest = !isOwner
    ? requests.find((request) => request.status === "pending") || null
    : null;

  return {
    requests,
    pendingRequests,
    myRequest,
    loading,
    error,
    busyRequest,
    revision,
    refreshRequests,
    resolveRequest,
  };
}
