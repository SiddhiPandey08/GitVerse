// sockets/meeting.js — WebRTC signalling and in‑call chat for video meetings.
// Connected to by server.js via registerMeetingSockets(io).

import Meeting from "../models/meetingModel.js";
import { getRepoAccess } from "../utils/repoAccess.js";
import { canJoinRepoMeeting } from "../utils/meetingAccess.js";

let ioInstance;

const connections = {}; // roomId → [{ socketId, username }]
const messages = {}; // roomId → [{ sender, data, "socket-id-sender" }]
const timeOnline = {}; // socketId → Date
const mediaStatus = {}; // socketId → { audio, video }
const socketMeetingMap = {}; // socketId → roomId (meeting room)
const roomTimers = {}; // roomId → Timeout

// Helpers
const parseRepoId = (roomId) => {
  const match = String(roomId).match(/^repo-([a-f0-9]{24})(?:-[a-f0-9]{24})?$/i);
  return match ? match[1] : null;
};

const parseMeetingId = (roomId) => {
  const match = String(roomId).match(/^repo-[a-f0-9]{24}-([a-f0-9]{24})$/i);
  return match ? match[1] : null;
};

const scheduleAutoEnd = async (roomId) => {
  if (roomTimers[roomId]) return; // already scheduled
  roomTimers[roomId] = setTimeout(async () => {
    delete roomTimers[roomId];
    const repoId = parseRepoId(roomId);
    if (!repoId) return;
    const meeting = await Meeting.findOne({ roomId });
    if (!meeting || meeting.status !== "live") return;
    meeting.status = "ended";
    meeting.endedAt = new Date();
    await meeting.save();
    // Emit to repo‑wide room so badge updates propagate
    if (ioInstance) {
      ioInstance.to(`repo:${repoId}`).emit("meeting:ended", {
        meetingId: meeting._id,
      });
    }
  }, 60_000);
};

const cancelAutoEnd = (roomId) => {
  if (roomTimers[roomId]) {
    clearTimeout(roomTimers[roomId]);
    delete roomTimers[roomId];
  }
};

// Access check for meeting rooms
const canJoin = async (roomId, user) => {
  if (!user) return false;
  const match = String(roomId).split("?")[0].split("/").pop().match(/^repo-([a-f0-9]{24})(?:-([a-f0-9]{24}))?$/i);
  if (!match) return true; // ad‑hoc room – any logged‑in user
  const repoId = match[1];
  return await canJoinRepoMeeting(user, repoId);
};

export default function registerMeetingSockets(io) {
  ioInstance = io;
  io.on("connection", (socket) => {
    console.log("New client connected:", socket.id);

    // Join a meeting call (repo‑specific room)
    socket.on("join-call", async (roomId) => {
      if (!socket.user) return socket.emit("join-denied", { reason: "Unauthenticated" });
      if (!(await canJoin(roomId, socket.user))) return socket.emit("join-denied", { reason: "No access" });

      if (!connections[roomId]) connections[roomId] = [];

      const displayName = socket.user.username;
      connections[roomId].push({ socketId: socket.id, username: displayName });
      socketMeetingMap[socket.id] = roomId;
      timeOnline[socket.id] = new Date();
      mediaStatus[socket.id] = { audio: true, video: true };

      // Notify existing participants about the new user
      const enriched = connections[roomId].map((p) => ({
        socketId: p.socketId,
        username: p.username,
        audio: mediaStatus[p.socketId]?.audio ?? true,
        video: mediaStatus[p.socketId]?.video ?? true,
      }));
      connections[roomId].forEach((p) => {
        io.to(p.socketId).emit("user-joined", socket.id, enriched);
      });

      const meetingId = parseMeetingId(roomId);
      if (meetingId) {
        const meeting = await Meeting.findById(meetingId);
        if (meeting) {
          const participant = meeting.participants.find(
            (p) => String(p.userId) === String(socket.user._id),
          );
          if (participant) {
            participant.joinedAt = new Date();
            participant.leftAt = undefined;
          } else {
            meeting.participants.push({
              userId: socket.user._id,
              joinedAt: new Date(),
            });
          }
          await meeting.save();
          cancelAutoEnd(roomId);
        }
      }

      // Send any buffered chat messages
      if (messages[roomId]) {
        messages[roomId].forEach((msg) => {
          io.to(socket.id).emit("chat-message", msg.data, msg.sender, msg["socket-id-sender"]);
        });
      }
    });

    // Join repo‑wide room for live badge updates (viewers allowed)
    socket.on("join-repo-room", async (repoId) => {
      if (!socket.user) return socket.emit("join-denied", { reason: "Unauthenticated" });
      const access = await getRepoAccess(repoId, socket.user);
      if (!access) return socket.emit("join-denied", { reason: "No repo access" });
      const roomName = `repo:${repoId}`;
      socket.join(roomName);
      socket.emit("joined-repo-room", roomName);
    });

    // Signalling helper
    socket.on("signal", (toId, message) => {
      io.to(toId).emit("signal", socket.id, message);
    });

    // Media status updates
    socket.on("media-status", (audio, video) => {
      mediaStatus[socket.id] = { audio, video };
      // Broadcast to participants in the same meeting room
      for (const [roomId, participants] of Object.entries(connections)) {
        if (participants.some((p) => p.socketId === socket.id)) {
          participants.forEach((p) => {
            io.to(p.socketId).emit("media-status", socket.id, audio, video);
          });
          break;
        }
      }
    });

    // Chat messages within a meeting room
    socket.on("chat-message", (message) => {
      const sender = socket.user?.username ?? "Unknown";
      // Find the room this socket belongs to
      const roomId = socketMeetingMap[socket.id];
      if (!roomId) return; // not in a meeting
      if (!messages[roomId]) messages[roomId] = [];
      messages[roomId].push({ sender, data: message, "socket-id-sender": socket.id });
      connections[roomId].forEach((p) => {
        io.to(p.socketId).emit("chat-message", message, sender, socket.id);
      });
    });

    // Disconnect handling – record leftAt, schedule auto‑end if empty
    socket.on("disconnect", async () => {
      const roomId = socketMeetingMap[socket.id];
      // Clean up connection list
      if (roomId && connections[roomId]) {
        connections[roomId] = connections[roomId].filter((p) => p.socketId !== socket.id);
        connections[roomId].forEach((p) => io.to(p.socketId).emit("user-left", socket.id));
        if (connections[roomId].length === 0) delete connections[roomId];
      }

      // Update Meeting document
      const meetingId = parseMeetingId(roomId);
      if (meetingId) {
        const meeting = await Meeting.findById(meetingId);
        if (meeting) {
          const participant = meeting.participants.find((p) => String(p.userId) === String(socket.user?._id));
          if (participant && !participant.leftAt) {
            participant.leftAt = new Date();
            await meeting.save();
          }
          const active = meeting.participants.filter((p) => !p.leftAt).length;
          if (active === 0) scheduleAutoEnd(roomId);
        }
      }

      // Cleanup maps
      delete mediaStatus[socket.id];
      delete timeOnline[socket.id];
      delete socketMeetingMap[socket.id];
    });
  });
}
