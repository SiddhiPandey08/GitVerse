import Meeting from "../models/meetingModel.js";
import mongoose from "mongoose";
import { getRepoAccess, sameId } from "../utils/repoAccess.js";
import {
  postChannelMessage,
  updateChannelMessageMetadata,
} from "../utils/chatHelpers.js";
import { handleControllerError } from "../utils/handleControllerError.js";

const getMeetingAccess = async (repoId, user) => getRepoAccess(repoId, user);

const getIo = (req) => {
  const io = req.app.get("io");
  if (!io) throw new Error("Socket server is unavailable");
  return io;
};

const meetingMetadata = (meeting) => ({
  meetingId: meeting._id,
  title: meeting.title,
  scheduledFor: meeting.scheduledFor,
  status: meeting.status,
  roomId: meeting.roomId,
});

// Existing history functions (kept for backward compatibility)
export const getHistory = async (req, res) => {
  const meetings = await Meeting.find({ user: req.user._id }).sort({
    date: -1,
  });
  res.json(meetings);
};

// New helper to build meeting metadata (used in responses)
const meetingMeta = (m) => ({
  meetingId: m._id,
  _id: m._id,
  title: m.title,
  repoId: m.repoId,
  status: m.status,
  scheduledFor: m.scheduledFor,
  startedAt: m.startedAt,
  endedAt: m.endedAt,
  createdBy: m.createdBy,
  roomId: m.roomId,
  participants: m.participants?.length ?? 0,
  participantCount: m.participants?.length ?? 0,
  duration:
    m.startedAt && m.endedAt
      ? new Date(m.endedAt).getTime() - new Date(m.startedAt).getTime()
      : null,
});

/**
 * POST /repositories/:repoId/meetings
 * Start an instant meeting or schedule one (if scheduledFor provided).
 * Collaborators only. If a live meeting exists, return it.
 */
export const createOrStartMeeting = async (req, res) => {
  const { repoId } = req.params;
  const { title, scheduledFor } = req.body || {};
  const user = req.user;
  // access check
  const access = await getRepoAccess(repoId, user);
  if (!access) return res.status(404).json({ message: "Repository not found" });
  if (!access.isOwner && !access.isCollaborator) {
    return res
      .status(403)
      .json({ message: "Only collaborators may create meetings" });
  }
  // If a live meeting already exists, return it
  const live = await Meeting.findOne({ repoId, status: "live" });
  if (live) return res.status(200).json(live);

  const now = new Date();
  const meeting = new Meeting({
    repoId,
    title: title?.trim() || "Instant meeting",
    hostId: user._id,
    status: scheduledFor ? "scheduled" : "live",
    scheduledFor: scheduledFor ? new Date(scheduledFor) : undefined,
    startedAt: scheduledFor ? undefined : now,
    createdBy: user._id,
    user: user._id,
    roomId: `repo-${repoId}-${new mongoose.Types.ObjectId()}`,
  });
  await meeting.save();

  // Emit start event if live
  if (meeting.status === "live") {
    const io = getIo(req);
    io.to(`repo:${repoId}`).emit("meeting:started", meetingMeta(meeting));
    // post system chat message
    await postChannelMessage(
      io,
      repoId,
      "meetings",
      user._id,
      meeting.title,
      user.username,
      "meeting",
      { meetingId: meeting._id },
    );
  }
  res.status(201).json(meeting);
};

/** GET live meeting */
export const getLiveMeeting = async (req, res) => {
  const { repoId } = req.params;
  const access = await getRepoAccess(repoId, req.user);
  if (!access) return res.status(404).json({ message: "Repository not found" });
  // any viewer can call – getRepoAccess already returns null for denied viewers
  const live = await Meeting.findOne({ repoId, status: "live" });
  res.json(live || null);
};

/** GET paginated meetings list */
export const listMeetings = async (req, res) => {
  const { repoId } = req.params;
  const { status, cursor, limit = 20 } = req.query;
  const access = await getRepoAccess(repoId, req.user);
  if (!access) return res.status(404).json({ message: "Repository not found" });

  const query = { repoId };
  if (status) query.status = { $in: status.split(",") };

  const pageSize = Math.max(1, Number(limit));
  const live = await Meeting.find({ ...query, status: "live" })
    .sort({ startedAt: -1 })
    .limit(pageSize);
  const scheduled = await Meeting.find({ ...query, status: "scheduled" }).sort({
    scheduledFor: 1,
  });

  const endedQuery = { ...query, status: { $in: ["ended", "cancelled"] } };
  if (cursor) endedQuery._id = { $lt: cursor };
  const ended = await Meeting.find(endedQuery)
    .sort({ endedAt: -1, _id: -1 })
    .limit(pageSize + 1);
  const hasNext = ended.length > pageSize;
  if (hasNext) ended.pop();

  res.json({
    live: live.map(meetingMeta),
    scheduled: scheduled.map(meetingMeta),
    ended: ended.map(meetingMeta),
    nextCursor: hasNext ? ended[ended.length - 1]._id : null,
  });
};

/** POST /meetings/:meetingId/join */
export const joinMeeting = async (req, res) => {
  const { meetingId } = req.params;
  const user = req.user;
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) return res.status(404).json({ message: "Meeting not found" });
  const canJoin = await (
    await import("../utils/meetingAccess.js")
  ).canJoinRepoMeeting(user, meeting.repoId);
  if (!canJoin) return res.status(403).json({ message: "Forbidden" });
  // add participant if not already
  if (
    !meeting.participants.some((p) => String(p.userId) === String(user._id))
  ) {
    meeting.participants.push({ userId: user._id, joinedAt: new Date() });
    await meeting.save();
  }
  res.json(meetingMeta(meeting));
};

/** POST /meetings/:meetingId/end */
export const endMeeting = async (req, res) => {
  const { meetingId } = req.params;
  const user = req.user;
  const meeting = await Meeting.findById(meetingId);
  if (!meeting) return res.status(404).json({ message: "Meeting not found" });
  const access = await getRepoAccess(meeting.repoId, user);
  if (!access) return res.status(404).json({ message: "Repository not found" });
  const isHost = String(meeting.hostId) === String(user._id);
  if (!isHost && !access.isOwner) {
    return res.status(403).json({ message: "Only host or repo owner may end" });
  }
  meeting.status = "ended";
  meeting.endedAt = new Date();
  await meeting.save();
  const io = getIo(req);
  io.to(`repo:${meeting.repoId}`).emit("meeting:ended", meetingMeta(meeting));
  res.json(meetingMeta(meeting));
};

// Existing schedule/cancel/start endpoints retained below.

export const addToHistory = async (req, res) => {
  const { meeting_code } = req.body;
  if (!meeting_code) {
    return res.status(400).json({ message: "meeting_code is required" });
  }
  await Meeting.create({ user: req.user._id, meetingCode: meeting_code });
  res.status(201).json({ message: "Added code to history" });
};

export const scheduleMeeting = async (req, res) => {
  const { repoId } = req.params;
  const { title, scheduledFor } = req.body;
  const date = new Date(scheduledFor);
  const cleanTitle = String(title || "").trim();
  if (
    !cleanTitle ||
    !scheduledFor ||
    Number.isNaN(date.getTime()) ||
    date <= new Date()
  ) {
    return res
      .status(400)
      .json({ message: "title and a future scheduledFor are required" });
  }

  try {
    const access = await getMeetingAccess(repoId, req.user);
    if (!access)
      return res.status(404).json({ message: "Repository not found" });
    if (!access.canPush) {
      return res
        .status(403)
        .json({
          message: "Only owners and collaborators can schedule meetings",
        });
    }

    const io = getIo(req);
    const meeting = await Meeting.create({
      repoId,
      title: cleanTitle,
      hostId: req.user._id,
      scheduledFor: date,
      status: "scheduled",
      createdBy: req.user._id,
      user: req.user._id,
      roomId: `repo-${repoId}`,
    });
    meeting.roomId = `repo-${repoId}-${meeting._id}`;

    // full metadata so the chat card has title / status / roomId
    const message = await postChannelMessage(
      io,
      repoId,
      "meetings",
      req.user._id,
      meeting.title,
      req.user.username,
      "meeting",
      meetingMetadata(meeting),
    );
    meeting.messageId = message._id;
    await meeting.save();

    // lets every open page (not just people viewing #meetings) refresh its sidebar
    io.to(`repo:${repoId}`).emit("meeting:scheduled", meetingMeta(meeting));
    return res.status(201).json(meeting);
  } catch (error) {
    return handleControllerError(res, error, "meetingControllers");
  }
};

export const getUpcomingMeetings = async (req, res) => {
  try {
    const access = await getMeetingAccess(req.params.repoId, req.user);
    if (!access)
      return res.status(404).json({ message: "Repository not found" });
    const meetings = await Meeting.find({
      repoId: req.params.repoId,
      status: "scheduled",
      scheduledFor: { $gt: new Date() },
    }).sort({ scheduledFor: 1 });
    res.json(meetings);
  } catch (error) {
    return handleControllerError(res, error, "meetingControllers");
  }
};

// Replace scheduleMeeting, cancelMeeting and startMeeting in meetingController.js with these.
// They rely on helpers already defined at the top of that file:
//   getIo, getMeetingAccess, meetingMetadata, meetingMeta, sameId,
//   Meeting, mongoose, postChannelMessage, updateChannelMessageMetadata

export const cancelMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({
      _id: req.params.meetingId,
      repoId: req.params.repoId,
    });
    if (!meeting) return res.status(404).json({ message: "Meeting not found" });
    const access = await getMeetingAccess(req.params.repoId, req.user);
    if (!access)
      return res.status(404).json({ message: "Repository not found" });
    if (!access.isOwner && !sameId(meeting.createdBy, req.user._id)) {
      return res
        .status(403)
        .json({
          message: "Only the meeting creator or repository owner can cancel it",
        });
    }
    if (meeting.status !== "scheduled") {
      return res
        .status(409)
        .json({ message: "Only scheduled meetings can be cancelled" });
    }
    meeting.status = "cancelled";
    await meeting.save();

    const io = getIo(req);
    if (meeting.messageId) {
      await updateChannelMessageMetadata(
        io,
        meeting.messageId,
        meetingMetadata(meeting),
      );
    }
    io.to(`repo:${meeting.repoId}`).emit(
      "meeting:cancelled",
      meetingMeta(meeting),
    );
    res.json(meeting);
  } catch (error) {
    return handleControllerError(res, error, "meetingControllers");
  }
};

export const startMeeting = async (req, res) => {
  const { repoId } = req.params;
  try {
    const access = await getMeetingAccess(repoId, req.user);
    if (!access)
      return res.status(404).json({ message: "Repository not found" });
    if (!access.canPush) {
      return res
        .status(403)
        .json({ message: "Only owners and collaborators can start meetings" });
    }

    const io = getIo(req);
    const { meetingId } = req.body || {};

    // ── Start a previously scheduled meeting ────────────────────────────────
    if (meetingId) {
      if (!mongoose.isValidObjectId(meetingId)) {
        return res.status(400).json({ message: "Invalid meetingId" });
      }
      const meeting = await Meeting.findOne({ _id: meetingId, repoId });
      if (!meeting)
        return res.status(404).json({ message: "Meeting not found" });
      if (meeting.status !== "scheduled") {
        return res
          .status(409)
          .json({ message: "Only scheduled meetings can be started" });
      }

      // one live meeting per repo
      const alreadyLive = await Meeting.findOne({ repoId, status: "live" });
      if (alreadyLive) {
        return res
          .status(409)
          .json({
            message: "Another meeting is already live in this repository",
          });
      }

      meeting.status = "live";
      meeting.startedAt = new Date(); // was never set before → duration was always null
      meeting.hostId = req.user._id; // whoever presses Start is the host
      await meeting.save();

      if (meeting.messageId) {
        await updateChannelMessageMetadata(
          io,
          meeting.messageId,
          meetingMetadata(meeting),
        );
      }
      io.to(`repo:${repoId}`).emit("meeting:started", meetingMeta(meeting));
      return res.json(meeting);
    }

    // ── Instant meeting ─────────────────────────────────────────────────────
    const existing = await Meeting.findOne({ repoId, status: "live" });
    if (existing) return res.json(existing);

    const meeting = await Meeting.create({
      repoId,
      title: "Instant meeting",
      status: "live",
      startedAt: new Date(),
      hostId: req.user._id,
      createdBy: req.user._id,
      user: req.user._id,
      roomId: `repo-${repoId}`,
    });
    meeting.roomId = `repo-${repoId}-${meeting._id}`;
    const message = await postChannelMessage(
      io,
      repoId,
      "meetings",
      req.user._id,
      meeting.title,
      req.user.username,
      "meeting",
      meetingMetadata(meeting),
    );
    meeting.messageId = message._id;
    await meeting.save();
    io.to(`repo:${repoId}`).emit("meeting:started", meetingMeta(meeting));
    res.status(201).json(meeting);
  } catch (error) {
    return handleControllerError(res, error, "meetingControllers");
  }
};
