import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getLiveMeeting, startMeeting } from "../api/meetings";
import { connectSocket } from "../utils/socketManager";
import { SOCKET_URL } from "../config/runtimeConfig";

export default function useRepoMeetingContext(repoId, repository) {
  const navigate = useNavigate();
  const [liveMeeting, setLiveMeeting] = useState(null);
  const [callLoading, setCallLoading] = useState(false);
  const [meetingError, setMeetingError] = useState("");

  const currentUserId = localStorage.getItem("userId");
  const ownerId = repository?.owner?._id || repository?.owner;
  const isOwner =
    repository?.role === "owner" ||
    (Boolean(currentUserId) && String(ownerId) === currentUserId);
  const isCollaborator =
    repository?.role === "collaborator" ||
    (!repository?.role &&
      (repository?.collaborators || []).some(
        (collaborator) =>
          String(collaborator?._id || collaborator) === currentUserId,
      ));
  const canWrite = isOwner || isCollaborator;

  useEffect(() => {
    if (!repoId) {
      setLiveMeeting(null);
      return undefined;
    }

    setLiveMeeting(null);
    getLiveMeeting(repoId)
      .then((response) =>
        setLiveMeeting(response.data?.meeting || response.data || null),
      )
      .catch(() => setLiveMeeting(null));

    const socket = connectSocket(SOCKET_URL, {
      auth: { token: localStorage.getItem("token") },
      transports: ["websocket", "polling"],
    });
    socket.on("connect", () => {
      socket.emit("join-repo-room", repoId);
    });
    socket.on("meeting:started", setLiveMeeting);
    socket.on("meeting:ended", () => setLiveMeeting(null));

    return () => socket.disconnect();
  }, [repoId]);

  const onMeetingStart = useCallback(async () => {
    if (!repoId || !canWrite || callLoading) return;
    setMeetingError("");
    setCallLoading(true);
    try {
      const response = await startMeeting(repoId);
      const roomId =
        response.data?.meeting?.roomId || response.data?.roomId;
      if (roomId) {
        navigate(`/meet/${roomId}`);
      } else {
        setMeetingError("The meeting started without a room ID.");
      }
    } catch (error) {
      setMeetingError(
        error.response?.data?.message || "Failed to start meeting.",
      );
    } finally {
      setCallLoading(false);
    }
  }, [callLoading, canWrite, navigate, repoId]);

  return {
    isOwner,
    canWrite,
    liveMeeting,
    onMeetingStart,
    callLoading,
    meetingError,
  };
}
