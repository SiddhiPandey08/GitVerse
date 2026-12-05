// utils/meetingScheduler.js
// Background job (no extra dependencies) that runs every 30s and:
//   1. posts a "starting soon" notice in #meetings ~5 min before a scheduled meeting
//   2. cancels scheduled meetings nobody started within 2h of their time
//   3. ends "live" meetings that nobody ever joined (e.g. Start pressed, host left)
//
// Wire it up once in server.js, after the socket.io server exists:
//   import { startMeetingScheduler } from "./utils/meetingScheduler.js";
//   startMeetingScheduler(io);

import mongoose from "mongoose";
import Meeting from "../models/meetingModel.js";
import {
  postChannelMessage,
  updateChannelMessageMetadata,
} from "./chatHelpers.js";

const TICK_MS = 30_000;
const REMINDER_LEAD_MS = 5 * 60_000; // notice goes out 5 min before
const SCHEDULED_EXPIRY_MS = 2 * 60 * 60_000; // never started → cancelled after 2h
const EMPTY_LIVE_GRACE_MS = 10 * 60_000; // live but nobody joined → ended after 10 min

const metadata = (m) => ({
  meetingId: m._id,
  title: m.title,
  scheduledFor: m.scheduledFor,
  status: m.status,
  roomId: m.roomId,
  duration:
    m.startedAt && m.endedAt
      ? new Date(m.endedAt).getTime() - new Date(m.startedAt).getTime()
      : null,
});

const repoRoom = (m) => `repo:${m.repoId}`;

async function sendReminders(io) {
  const due = await Meeting.find({
    status: "scheduled",
    reminderSentAt: null, // matches missing or null
    scheduledFor: { $lte: new Date(Date.now() + REMINDER_LEAD_MS) },
  });

  for (const m of due) {
    // Atomic claim: only one tick / server instance gets to send the reminder
    const claimed = await Meeting.findOneAndUpdate(
      { _id: m._id, status: "scheduled", reminderSentAt: null },
      { $set: { reminderSentAt: new Date() } },
    );
    if (!claimed) continue;

    const msLeft = new Date(m.scheduledFor).getTime() - Date.now();
    const when =
      msLeft <= 0
        ? "is scheduled to start now"
        : `starts in ${Math.max(1, Math.ceil(msLeft / 60_000))} min`;

    const creator = await mongoose
      .model("User")
      .findById(m.createdBy)
      .select("username");
    await postChannelMessage(
      io,
      String(m.repoId),
      "meetings",
      m.createdBy,
      `⏰ "${m.title}" ${when}. Collaborators can start it from Voice & Meetings.`,
      creator?.username ?? "system",
    );
    io.to(repoRoom(m)).emit("meeting:reminder", {
      meetingId: m._id,
      title: m.title,
    });
  }
}

async function finish(io, m, status, event) {
  m.status = status;
  if (status === "ended") m.endedAt = new Date();
  await m.save();
  if (m.messageId) {
    await updateChannelMessageMetadata(io, m.messageId, metadata(m));
  }
  io.to(repoRoom(m)).emit(event, { meetingId: m._id, ...metadata(m) });
}

async function expireUnstarted(io) {
  const stale = await Meeting.find({
    status: "scheduled",
    scheduledFor: { $lt: new Date(Date.now() - SCHEDULED_EXPIRY_MS) },
  });
  for (const m of stale) await finish(io, m, "cancelled", "meeting:cancelled");
}

async function endEmptyLive(io) {
  const live = await Meeting.find({
    status: "live",
    startedAt: { $lt: new Date(Date.now() - EMPTY_LIVE_GRACE_MS) },
  });
  for (const m of live) {
    const someoneInCall = m.participants.some((p) => !p.leftAt);
    if (!someoneInCall) await finish(io, m, "ended", "meeting:ended");
  }
}

export function startMeetingScheduler(io) {
  let running = false;
  const tick = async () => {
    if (running) return; // don't overlap slow ticks
    running = true;
    try {
      await sendReminders(io);
      await expireUnstarted(io);
      await endEmptyLive(io);
    } catch (err) {
      console.error("[meetingScheduler]", err);
    } finally {
      running = false;
    }
  };
  tick();
  const timer = setInterval(tick, TICK_MS);
  timer.unref?.();
  return () => clearInterval(timer);
}
