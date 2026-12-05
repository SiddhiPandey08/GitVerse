// chatHelpers.js — shared helpers for programmatically posting channel messages from controllers.
// Talks to: channelModel.js (upsert), chatMessageModel.js (save message),
//           socket.io instance (emit to room). Used by issueControllers.js.

import Channel from "../models/channelModel.js";
import ChatMessage from "../models/chatMessageModel.js";
import Meeting from "../models/meetingModel.js";

const meetingView = (meeting, meetingId) => ({
  meetingId,
  title: meeting?.title || "Meeting",
  scheduledFor: meeting?.scheduledFor || null,
  status: meeting?.status || "ended",
  roomId: meeting?.roomId || null,
  duration:
    meeting?.startedAt && meeting?.endedAt
      ? new Date(meeting.endedAt).getTime() -
        new Date(meeting.startedAt).getTime()
      : null,
  participantCount: meeting?.participants?.length || 0,
});

export async function resolveMeetingMetadata(messages) {
  const meetingIds = messages
    .filter((message) => message.type === "meeting")
    .map((message) => message.metadata?.meetingId)
    .filter(Boolean);
  if (!meetingIds.length) return messages;

  const meetings = await Meeting.find({ _id: { $in: meetingIds } });
  const byId = new Map(meetings.map((meeting) => [String(meeting._id), meeting]));
  return messages.map((message) => {
    if (message.type !== "meeting") return message;
    const meetingId = message.metadata?.meetingId;
    const value =
      typeof message.toObject === "function" ? message.toObject() : message;
    return {
      ...value,
      metadata: meetingView(byId.get(String(meetingId)), meetingId),
    };
  });
}

/**
 * Finds or creates a channel by name inside a repo.
 * Using upsert means calling this twice is safe — it won't create duplicates.
 * "createdBy" is only written on the first insert because of $setOnInsert.
 */
export async function ensureChannel(repoId, name, createdBy) {
  return Channel.findOneAndUpdate(
    { repo: repoId, name },
    { $setOnInsert: { repo: repoId, name, createdBy } },
    { upsert: true, new: true },
  );
}

/**
 * Saves a ChatMessage to the database and emits it to the matching socket.io room.
 * Using this helper keeps the payload shape identical whether a message comes from
 * the socket handler or from a server-side action (like opening an issue).
 *
 * The room name follows the same convention used in sockets/channels.js:
 *   `channel:<channelId>`
 *
 * @param {import("socket.io").Server} io        - the Socket.io server instance
 * @param {string} repoId                        - MongoDB id of the repo
 * @param {string} channelName                   - e.g. "general" or "collab-requests"
 * @param {string} senderId                      - MongoDB id of the User posting the message
 * @param {string} text                          - message body (max 2000 chars)
 * @param {string} senderUsername                - display name to include in the payload
 * @param {"user"|"meeting"} [type="user"]      - message category
 * @param {object|null} [metadata=null]           - optional structured metadata
 */
export async function postChannelMessage(
  io,
  repoId,
  channelName,
  senderId,
  text,
  senderUsername,
  type = "user",
  metadata = null,
) {
  // Make sure the channel row exists before we try to attach a message to it.
  const channel = await ensureChannel(repoId, channelName, senderId);

  const msg = await ChatMessage.create({
    channel: channel._id,
    sender: senderId,
    text: type === "meeting" ? "" : String(text).trim().slice(0, 2000),
    type,
    metadata,
  });

  // Emit using the same shape that the socket handler produces, so the
  // frontend doesn't need separate handling for automated vs. user messages.
  const payload = {
    _id: msg._id,
    channel: msg.channel,
    text: msg.text,
    type: msg.type,
    metadata: msg.metadata,
    createdAt: msg.createdAt,
    sender: {
      _id: senderId,
      username: senderUsername,
    },
  };

  if (type === "meeting") {
    payload.metadata = meetingView(
      await Meeting.findById(metadata?.meetingId),
      metadata?.meetingId,
    );
  }
  io.to(`channel:${channel._id}`).emit("channel:message", payload);

  return msg;
}

export async function updateChannelMessageMetadata(io, messageId, metadata) {
  const storedMetadata = metadata?.meetingId
    ? { meetingId: metadata.meetingId }
    : metadata;
  const msg = await ChatMessage.findByIdAndUpdate(
    messageId,
    { $set: { metadata: storedMetadata } },
    { new: true },
  )
    .populate("sender", "username")
    .populate("channel", "repo");

  if (!msg) {
    throw new Error("Chat message not found");
  }

  const metadataPayload =
    msg.type === "meeting"
      ? meetingView(
          await Meeting.findById(storedMetadata?.meetingId),
          storedMetadata?.meetingId,
        )
      : msg.metadata;
  io.to(`channel:${msg.channel._id}`).emit("message-updated", {
    _id: msg._id,
    channel: msg.channel._id,
    text: msg.text,
    type: msg.type,
    metadata: metadataPayload,
    createdAt: msg.createdAt,
    sender: msg.sender,
  });

  return msg;
}
