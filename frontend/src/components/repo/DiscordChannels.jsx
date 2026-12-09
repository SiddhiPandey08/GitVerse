// DiscordChannels.jsx — Discord-style unified Channels + Meetings panel.
// Left sidebar: TEXT CHANNELS + VOICE & MEETINGS (Live now / Upcoming).
// Right main: chat for the selected channel. Past meetings are listed in #meetings.

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { SEEDED_CHANNELS } from "../../seed/seed";
import { seedDataEnabled } from "../../utils/seedData";
import {
  listMeetings,
  scheduleMeeting,
  startMeeting as startMeetingApi,
  cancelMeeting as cancelMeetingApi,
} from "../../api/meetings";
import client from "../../api/client";
import LoadingState from "../common/LoadingState";
import ErrorState from "../common/ErrorState";
import { connectSocket } from "../../utils/socketManager";
import PixelIcon from "../shared/PixelIcons";
import { SOCKET_URL } from "../../config/runtimeConfig";

const MAX_MSG_LEN = 2000;
const MEETINGS_REFRESH_MS = 30000;

function hashUsername(u = "x") {
  return [...String(u)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 360;
}

function InitialsAvatar({ username, size = 28 }) {
  const hue = hashUsername(username);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: `hsl(${hue} 45% 45%)`,
        color: "#fff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.max(12, size * 0.4),
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {(username || "?")[0].toUpperCase()}
    </div>
  );
}

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatWhen(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(ms) {
  if (!ms || ms <= 0) return "";
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

// "YYYY-MM-DDTHH:mm" in LOCAL time (toISOString() would give UTC and break `min`)
function toLocalInputValue(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const sectionLabel = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.8px",
  color: "var(--text-muted)",
};

const subLabel = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.6px",
  color: "var(--text-muted)",
  padding: "8px 10px 2px",
};

// ── Sidebar ───────────────────────────────────────────────────────────────────

function Sidebar({
  repoId,
  channels,
  selectedChannel,
  onSelectChannel,
  isOwner,
  onAddChannel,
  liveMeetings,
  upcomingMeetings,
  hasPast,
  onOpenMeetingsChannel,
  canWrite,
  onStartMeeting,
  callLoading,
  onJoin,
  onScheduled,
  now,
  busyId,
  onStartScheduled,
  onCancelScheduled,
}) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [addErr, setAddErr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [schedulingOpen, setSchedulingOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [saving, setSaving] = useState(false);
  const [schedErr, setSchedErr] = useState("");

  const handleAddChannel = async () => {
    const name = newName.trim().toLowerCase();
    if (!name) return;
    setSubmitting(true);
    setAddErr("");
    try {
      await onAddChannel(name);
      setNewName("");
      setAdding(false);
    } catch (err) {
      setAddErr(err?.response?.data?.message || "Failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSchedule = async () => {
    if (!title.trim() || !scheduledFor) return;
    setSaving(true);
    setSchedErr("");
    try {
      // datetime-local has no timezone — convert to a real ISO instant
      await scheduleMeeting(repoId, {
        title: title.trim(),
        scheduledFor: new Date(scheduledFor).toISOString(),
      });
      setSchedulingOpen(false);
      setTitle("");
      setScheduledFor("");
      onScheduled?.(); // refresh the list so the new meeting appears immediately
    } catch (err) {
      console.error(err);
      setSchedErr(err?.response?.data?.message || "Failed to schedule meeting.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        width: 220,
        minWidth: 180,
        flexShrink: 0,
        background: "var(--bg-sidebar)",
        borderRight: "1.5px solid var(--border-hairline)",
        display: "flex",
        flexDirection: "column",
        overflowY: "auto",
      }}
    >
      {/* TEXT CHANNELS */}
      <div style={{ padding: "16px 8px 4px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 8px",
            marginBottom: 4,
          }}
        >
          <span style={sectionLabel}>Text Channels</span>
          {isOwner && (
            <button
              onClick={() => {
                setAdding(true);
                setAddErr("");
              }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--text-muted)",
                fontSize: 16,
                lineHeight: 1,
                padding: 0,
              }}
              title="Add channel"
            >
              +
            </button>
          )}
        </div>

        {channels.map((ch) => (
          <button
            key={ch._id}
            onClick={() => onSelectChannel(ch)}
            style={{
              width: "100%",
              textAlign: "left",
              border: "none",
              cursor: "pointer",
              padding: "5px 10px",
              borderRadius: 4,
              margin: "1px 0",
              background:
                selectedChannel?._id === ch._id ? "var(--bg-subtle)" : "transparent",
              color:
                selectedChannel?._id === ch._id
                  ? "var(--text-primary)"
                  : "var(--text-muted)",
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 4,
              transition: "background 0.1s",
            }}
            onMouseEnter={(e) => {
              if (selectedChannel?._id !== ch._id)
                e.currentTarget.style.background = "var(--bg-subtle)";
            }}
            onMouseLeave={(e) => {
              if (selectedChannel?._id !== ch._id)
                e.currentTarget.style.background = "transparent";
            }}
          >
            <span style={{ color: "var(--text-muted)", fontWeight: 700 }}>#</span>
            <span
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {ch.name}
            </span>
          </button>
        ))}

        {adding && (
          <div style={{ padding: "6px 8px" }}>
            <input
              autoFocus
              value={newName}
              onChange={(e) =>
                setNewName(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAddChannel();
                if (e.key === "Escape") {
                  setAdding(false);
                  setNewName("");
                }
              }}
              placeholder="channel-name"
              style={{
                width: "100%",
                padding: "4px 8px",
                fontSize: 12,
                border: "1.5px solid var(--accent-primary)",
                borderRadius: 3,
                background: "var(--bg-surface)",
                color: "var(--text-primary)",
                boxSizing: "border-box",
              }}
            />
            {addErr && (
              <div
                style={{ fontSize: 12, color: "var(--btn-danger)", marginTop: 2 }}
              >
                {addErr}
              </div>
            )}
            <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
              <button
                className="btn-secondary"
                onClick={handleAddChannel}
                disabled={submitting}
                style={{
                  flex: 1,
                  padding: "3px 0",
                  fontSize: 12,
                }}
              >
                {submitting ? "…" : "Add"}
              </button>
              <button
                className="btn"
                onClick={() => {
                  setAdding(false);
                  setNewName("");
                }}
                style={{
                  flex: 1,
                  padding: "3px 0",
                  fontSize: 12,
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* VOICE & MEETINGS */}
      <div
        style={{
          padding: "12px 8px 4px",
          borderTop: "1px solid var(--border-hairline)",
          marginTop: 8,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 8px",
            marginBottom: 4,
          }}
        >
          <span style={sectionLabel}>Voice &amp; Meetings</span>
          {canWrite && (
            <button
              onClick={onStartMeeting}
              disabled={callLoading}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--accent-secondary)",
                fontSize: 15,
                lineHeight: 1,
                padding: 0,
              }}
              title="Start instant call"
            >
              +
            </button>
          )}
        </div>

        {/* Live now */}
        <div style={subLabel}>Live now</div>
        {liveMeetings.length === 0 && (
          <div
            style={{ fontSize: 12, color: "var(--text-muted)", padding: "2px 10px" }}
          >
            It's quiet in here... schedule a cozy study session.
          </div>
        )}
        {liveMeetings.map((m) => (
          <div
            key={m._id || m.roomId}
            style={{
              margin: "2px 0",
              padding: "5px 10px",
              borderRadius: 4,
              background: "var(--accent-secondary-soft)",
              border: "1px solid var(--accent-secondary)",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}
            >
              <span               style={{ color: "var(--accent-secondary)", fontSize: 12 }}>●</span>
              <span
                style={{
                  color: "var(--text-primary)",
                  fontWeight: 600,
                  flex: 1,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {m.title || "Live meeting"}
              </span>
            </div>
            {(m.participantCount ?? m.participants?.length ?? 0) > 0 && (
              <div
                style={{
                  fontSize: 12,
                  color: "var(--text-secondary)",
                  padding: "2px 0 0 16px",
                }}
              >
                {m.participantCount ?? m.participants?.length} joined
              </div>
            )}
            {canWrite && m.roomId && (
              <button
                className="btn-success"
                onClick={() => onJoin(m.roomId)}
                style={{
                  marginTop: 4,
                  width: "100%",
                  padding: "3px 0",
                  fontSize: 12,
                }}
              >
                Join
              </button>
            )}
          </div>
        ))}

        {/* Upcoming */}
        <div style={subLabel}>Upcoming</div>
        {upcomingMeetings.length === 0 && (
          <div
            style={{ fontSize: 12, color: "var(--text-muted)", padding: "2px 10px" }}
          >
            Nothing scheduled
          </div>
        )}
        {upcomingMeetings.map((m) => {
          const msLeft = m.scheduledFor
            ? new Date(m.scheduledFor).getTime() - now
            : Infinity;
          const due = msLeft <= 5 * 60_000;
          const busy = busyId === m._id;
          return (
            <div
              key={m._id}
              style={{
                margin: "2px 0",
                padding: "5px 10px",
                borderRadius: 4,
                border: due
                  ? "1px solid var(--accent-secondary)"
                  : "1px solid transparent",
                background: due ? "var(--accent-secondary-soft)" : "transparent",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12 }}
              >
                <PixelIcon name="calendar" />
                <span
                  style={{
                    color: "var(--text-primary)",
                    flex: 1,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={m.title}
                >
                  {m.title || "Meeting"}
                </span>
                {canWrite && (
                  <button
                    onClick={() => onCancelScheduled(m)}
                    disabled={busy}
                    title="Cancel meeting"
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--text-muted)",
                      fontSize: 12,
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    <PixelIcon name="close" />
                  </button>
                )}
              </div>
              {m.scheduledFor && (
                <div
                  style={{
                    fontSize: 12,
                    color: due ? "var(--accent-secondary)" : "var(--text-muted)",
                    fontWeight: due ? 700 : 400,
                    paddingLeft: 20,
                  }}
                >
                  {due
                    ? msLeft <= 0
                      ? "Due now"
                      : `Starts in ${Math.max(1, Math.ceil(msLeft / 60000))}m`
                    : formatWhen(m.scheduledFor)}
                </div>
              )}
              {canWrite && (
                <button
                  className={due ? "btn-success" : "btn-success-soft"}
                  onClick={() => onStartScheduled(m)}
                  disabled={busy}
                  style={{
                    marginTop: 4,
                    width: "100%",
                    padding: "3px 0",
                    fontSize: 12,
                  }}
                >
                  {busy ? "…" : due ? "Start meeting" : "Start early"}
                </button>
              )}
            </div>
          );
        })}

        {/* Past → lives in #meetings */}
        {hasPast && (
          <button
            className="btn-ghost"
            onClick={onOpenMeetingsChannel}
            style={{
              marginTop: 8,
              width: "100%",
              textAlign: "left",
              padding: "4px 10px",
              fontSize: 12,
            }}
          >
            Past meetings → #meetings
          </button>
        )}

        {canWrite && (
          <button
            className="btn-secondary-soft"
            onClick={() => {
              setSchedErr("");
              setSchedulingOpen(true);
            }}
            style={{
              marginTop: 6,
              width: "100%",
              padding: "5px 0",
              fontSize: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 4,
            }}
          >
            + Schedule meeting
          </button>
        )}
      </div>

      {/* Schedule dialog */}
      {schedulingOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            background: "var(--overlay-backdrop)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          onClick={(e) => e.target === e.currentTarget && setSchedulingOpen(false)}
        >
          <div
            style={{
              background: "var(--bg-surface)",
              border: "1.5px solid var(--border-pixel)",
              borderRadius: 3,
              boxShadow: "var(--shadow-pixel)",
              padding: 24,
              minWidth: 320,
              maxWidth: 400,
            }}
          >
            <div
              style={{
                fontWeight: 700,
                fontSize: 15,
                marginBottom: 16,
                fontFamily: "Pixelify Sans, sans-serif",
              }}
            >
              Schedule Meeting
            </div>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting title"
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: 13,
                border: "1.5px solid var(--border-hairline)",
                borderRadius: 3,
                background: "var(--bg-canvas)",
                color: "var(--text-primary)",
                boxSizing: "border-box",
                marginBottom: 10,
              }}
            />
            <input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              min={toLocalInputValue()}
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: 13,
                border: "1.5px solid var(--border-hairline)",
                borderRadius: 3,
                background: "var(--bg-canvas)",
                color: "var(--text-primary)",
                boxSizing: "border-box",
                marginBottom: 16,
              }}
            />
            {schedErr && (
              <div
                style={{
                  fontSize: 12,
                  color: "var(--accent-primary)",
                  marginBottom: 10,
                }}
              >
                {schedErr}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button
                className="btn"
                onClick={() => setSchedulingOpen(false)}
                style={{
                  padding: "6px 16px",
                  fontSize: 12,
                }}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={handleSchedule}
                disabled={saving || !title.trim() || !scheduledFor}
                style={{
                  padding: "6px 16px",
                  fontSize: 12,
                }}
              >
                {saving ? "Saving…" : "Schedule"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Past meetings panel (shown at the top of #meetings) ───────────────────────

function PastMeetingsPanel({ pastMeetings }) {
  const [open, setOpen] = useState(true);
  if (!pastMeetings.length) return null;

  return (
    <div
      className="komorebi-card"
      style={{
        margin: "12px 16px 4px",
        border: "1.5px solid var(--border-hairline)",
        borderRadius: 4,
        background: "var(--bg-surface)",
      }}
    >
      <button
        className="btn-ghost"
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "8px 12px",
          fontSize: 12,
          fontWeight: 700,
        }}
      >
        <span>Past meetings ({pastMeetings.length})</span>
        <span style={{ color: "var(--text-muted)" }}>{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div style={{ borderTop: "1px solid var(--border-hairline)" }}>
          {pastMeetings.length === 0 && (
            <div className="komorebi-empty-meeting">No meeting memories yet. The first one will appear here.</div>
          )}
          {pastMeetings.map((m) => (
            <div
              key={m._id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "6px 12px",
                fontSize: 12,
              }}
            >
              <PixelIcon name="calendar" />
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  color: "var(--text-primary)",
                }}
              >
                {m.title || "Meeting"}
              </span>
              <span style={{ color: "var(--text-muted)", fontSize: 12, flexShrink: 0 }}>
                {formatWhen(m.endedAt || m.startedAt || m.scheduledFor)}
                {m.duration > 0 && ` · ${formatDuration(m.duration)}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main chat area ────────────────────────────────────────────────────────────

function ChatArea({
  selectedChannel,
  messages,
  msgsLoading,
  msgsError,
  hasOlder,
  loadingOlder,
  onLoadOlder,
  text,
  setText,
  onSend,
  joinError,
  onRetry,
  messagesBoxRef,
  messagesEndRef,
  canWrite,
  pastMeetings,
}) {
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSend();
    }
  };
  const navigate = useNavigate();
  const isMeetingsChannel = selectedChannel?.name === "meetings";

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
        background: "var(--bg-canvas)",
      }}
    >
      {/* Channel header */}
      <div
        style={{
          padding: "10px 16px",
          borderBottom: "1.5px solid var(--border-hairline)",
          background: "var(--bg-sidebar)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "var(--text-muted)", fontWeight: 700, fontSize: 16 }}>
            #
          </span>
          <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text-primary)" }}>
            {selectedChannel?.name || "general"}
          </span>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            —{" "}
            {selectedChannel?.name === "general"
              ? "Repository discussion & automated event stream"
              : isMeetingsChannel
                ? "Meeting notifications, voice room links & past meetings"
                : selectedChannel?.name === "collab-requests"
                  ? "Collaboration request notifications"
                  : "Team channel"}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messagesBoxRef}
        style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}
      >
        {isMeetingsChannel && <PastMeetingsPanel pastMeetings={pastMeetings || []} />}

        {hasOlder && !msgsLoading && (
          <div style={{ display: "flex", justifyContent: "center", padding: "12px 0" }}>
            <button
              className="btn"
              onClick={onLoadOlder}
              disabled={loadingOlder}
              style={{
                padding: "4px 16px",
                fontSize: 12,
              }}
            >
              {loadingOlder ? "Loading…" : "Load older messages"}
            </button>
          </div>
        )}

        {msgsLoading && <LoadingState message="Loading messages…" />}
        {!msgsLoading && msgsError && (
          <ErrorState message={msgsError} onRetry={onRetry} />
        )}
        {joinError && <ErrorState message={joinError} onRetry={onRetry} />}

        {!msgsLoading && !msgsError && !joinError && messages.length === 0 && (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-muted)",
              gap: 8,
              padding: 24,
            }}
          >
            <span className="komorebi-empty-illustration"><PixelIcon name="plant" size={30} /></span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>
              It's quiet in #{selectedChannel?.name || "channel"}...
            </span>
            <span style={{ fontSize: 12 }}>
              Pour a cup and say hello whenever you're ready.
            </span>
          </div>
        )}

        {!msgsLoading &&
          !msgsError &&
          messages.map((msg) => {
            const isMeeting = msg.type === "meeting";
            const meeting = isMeeting ? msg.metadata : null;
            const isLive = meeting?.status === "live";

            return (
              <div
                key={msg._id}
                style={{
                  padding: "6px 16px",
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "var(--bg-subtle)")
                }
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <InitialsAvatar username={msg.sender?.username} size={32} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: 8,
                      marginBottom: 2,
                    }}
                  >
                    <button
                      onClick={() =>
                        msg.sender?._id && navigate(`/users/${msg.sender._id}`)
                      }
                      style={{
                        background: "none",
                        border: "none",
                        padding: 0,
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: 700,
                        color: "var(--accent-primary)",
                      }}
                    >
                      @{msg.sender?.username || "unknown"}
                    </button>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {formatTime(msg.createdAt)}
                    </span>
                  </div>

                  {isMeeting ? (
                    <div
                      style={{
                        padding: "10px 14px",
                        border: `1.5px solid ${isLive ? "var(--accent-secondary)" : "var(--border-hairline)"}`,
                        borderRadius: 4,
                        background: isLive
                          ? "var(--accent-secondary-soft)"
                          : "var(--bg-surface)",
                        maxWidth: 380,
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                        {meeting.title || "Meeting"}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 12,
                        }}
                      >
                        <span
                          style={{
                            padding: "1px 8px",
                            borderRadius: 10,
                            border: `1px solid ${isLive ? "var(--accent-secondary)" : "var(--border-hairline)"}`,
                            color: isLive
                              ? "var(--accent-secondary)"
                              : "var(--text-muted)",
                            fontWeight: 700,
                          }}
                        >
                          {isLive ? "● live" : meeting.status}
                        </span>
                        {meeting.duration > 0 && (
                          <span style={{ color: "var(--text-muted)" }}>
                            {formatDuration(meeting.duration)}
                          </span>
                        )}
                      </div>
                      {isLive && canWrite && meeting.roomId && (
                        <button
                          className="btn-success"
                          onClick={() => navigate(`/meet/${meeting.roomId}`)}
                          style={{
                            marginTop: 8,
                            padding: "4px 14px",
                            fontSize: 12,
                          }}
                        >
                          Join
                        </button>
                      )}
                    </div>
                  ) : (
                    <pre
                      style={{
                        margin: 0,
                        fontSize: 13,
                        color: "var(--text-primary)",
                        fontFamily: "inherit",
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                        lineHeight: 1.5,
                      }}
                    >
                      {msg.text}
                    </pre>
                  )}
                </div>
              </div>
            );
          })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div
        style={{
          padding: "12px 16px",
          borderTop: "1.5px solid var(--border-hairline)",
          background: "var(--bg-sidebar)",
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <div
            style={{
              flex: 1,
              border: "1.5px solid var(--border-hairline)",
              borderRadius: 3,
              background: "var(--bg-canvas)",
              overflow: "hidden",
            }}
          >
            <textarea
              rows={1}
              maxLength={MAX_MSG_LEN}
              value={text}
              onChange={(e) => {
                if (e.target.value.length <= MAX_MSG_LEN) {
                  setText(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                }
              }}
              onKeyDown={handleKeyDown}
              disabled={!selectedChannel || !!joinError}
              placeholder={`Message #${selectedChannel?.name || "channel"}`}
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: 13,
                border: "none",
                outline: "none",
                background: "transparent",
                color: "var(--text-primary)",
                resize: "none",
                fontFamily: "inherit",
                lineHeight: 1.5,
                boxSizing: "border-box",
              }}
            />
          </div>
          <button
            className={text.trim() ? "btn-primary" : "btn"}
            onClick={onSend}
            disabled={!text.trim() || !selectedChannel || !!joinError}
            style={{
              width: 36,
              height: 36,
              flexShrink: 0,
              fontSize: 16,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PixelIcon name="send" />
          </button>
        </div>
        <div
          style={{
            textAlign: "right",
            fontSize: 12,
            color:
              text.length > MAX_MSG_LEN * 0.9
                ? "var(--accent-primary)"
                : "var(--text-muted)",
            marginTop: 3,
          }}
        >
          {text.length}/{MAX_MSG_LEN}
        </div>
      </div>
    </div>
  );
}

// ── Root component ────────────────────────────────────────────────────────────

export default function DiscordChannels({
  repoId: propRepoId,
  isOwner,
  canWrite,
  liveMeeting,
  onMeetingStart,
  callLoading,
}) {
  const { repoId: routeRepoId } = useParams();
  const repoId = propRepoId || routeRepoId;
  const [searchParams] = useSearchParams();
  const requestedChannelId = searchParams.get("channelId");

  const navigate = useNavigate();
  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesBoxRef = useRef(null);
  const selectedChannelRef = useRef(null);
  const joinedChannelRef = useRef(null);
  const loadMeetingsRef = useRef(() => {});

  const [channels, setChannels] = useState([]);
  const [channelsLoading, setChannelsLoading] = useState(true);
  const [channelsError, setChannelsError] = useState("");
  const [selectedChannel, setSelectedChannel] = useState(null);

  // Meetings are kept in three buckets, exactly as the API returns them
  const [meetings, setMeetings] = useState({ live: [], scheduled: [], ended: [] });

  const [messages, setMessages] = useState([]);
  const [msgsLoading, setMsgsLoading] = useState(false);
  const [msgsError, setMsgsError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const [text, setText] = useState("");
  const [sendError, setSendError] = useState("");

  // ── Meetings ─────────────────────────────────────────────────────────────
  const loadMeetings = useCallback(async () => {
    try {
      const res = await listMeetings(repoId);
      const d = res.data || {};
      setMeetings({
        live: d.live || [],
        scheduled: d.scheduled || [],
        ended: d.ended || [],
      });
    } catch {
      /* keep previous list on failure */
    }
  }, [repoId]);

  loadMeetingsRef.current = loadMeetings;

  // initial load + whenever the live meeting prop changes (start / end)
  useEffect(() => {
    loadMeetings();
  }, [loadMeetings, liveMeeting]);

  // poll so scheduled → live → ended transitions show up without a reload
  useEffect(() => {
    const t = setInterval(() => loadMeetings(), MEETINGS_REFRESH_MS);
    return () => clearInterval(t);
  }, [loadMeetings]);

  // clock so "Starts in 3m" / "Due now" update without a refetch
  const [now, setNow] = useState(() => Date.now());
  const [busyId, setBusyId] = useState(null);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  // Derived lists
  const liveMeetings = (() => {
    const list = [...meetings.live];
    // include the prop's live meeting if the API list doesn't have it yet
    if (
      liveMeeting &&
      !list.some(
        (m) =>
          (m.roomId && m.roomId === liveMeeting.roomId) ||
          (m._id && m._id === liveMeeting._id),
      )
    ) {
      list.unshift(liveMeeting);
    }
    return list;
  })();

  const upcomingMeetings = [...meetings.scheduled]
    .filter((m) => m.status === "scheduled" || !m.status)
    .sort((a, b) => new Date(a.scheduledFor || 0) - new Date(b.scheduledFor || 0));

  const pastMeetings = [...meetings.ended].sort(
    (a, b) =>
      new Date(b.endedAt || b.updatedAt || b.scheduledFor || 0) -
      new Date(a.endedAt || a.updatedAt || a.scheduledFor || 0),
  );

  // ── Socket ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const socket = connectSocket(SOCKET_URL, {
      auth: { token: localStorage.getItem("token") },
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    // repo-wide meeting events (need join-repo-room, see effect below)
    const refreshMeetings = () => loadMeetingsRef.current();
    [
      "meeting:scheduled",
      "meeting:started",
      "meeting:ended",
      "meeting:cancelled",
      "meeting:reminder",
    ].forEach((evt) => socket.on(evt, refreshMeetings));

    socket.on("channel:message", (msg) => {
      // any meeting message means the meeting lists may have changed
      if (msg.type === "meeting") loadMeetingsRef.current();

      const cur = selectedChannelRef.current;
      if (!cur || msg.channel !== cur._id) return;
      setMessages((prev) =>
        prev.some((m) => m._id === msg._id) ? prev : [...prev, msg],
      );
      const box = messagesBoxRef.current;
      if (box) {
        const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
        if (nearBottom)
          setTimeout(
            () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }),
            50,
          );
      }
    });

    return () => {
      if (joinedChannelRef.current)
        socket.emit("channel:leave", joinedChannelRef.current);
      socket.disconnect();
    };
  }, []);

  // ── Join repo-wide room so meeting:* events reach this page ──────────────
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !/^[0-9a-fA-F]{24}$/.test(repoId || "")) return;
    const join = () => socket.emit("join-repo-room", repoId);
    if (socket.connected) join();
    socket.on("connect", join); // also re-joins after a reconnect
    return () => socket.off("connect", join);
  }, [repoId]);

  // ── Load channels ────────────────────────────────────────────────────────
  const loadChannels = useCallback(async () => {
    setChannelsLoading(true);
    setChannelsError("");
    const isMongoId = /^[0-9a-fA-F]{24}$/.test(repoId);
    if (!isMongoId && seedDataEnabled) {
      setChannels(SEEDED_CHANNELS);
      setSelectedChannel(SEEDED_CHANNELS[0]);
      selectedChannelRef.current = SEEDED_CHANNELS[0];
      setChannelsLoading(false);
      return;
    }

    try {
      const res = await client.get(`/chat/repos/${repoId}/channels`);
      const list = res.data || [];
      if (list.length > 0 || !seedDataEnabled) {
        setChannels(list);
        const gen =
          list.find((channel) => String(channel._id) === requestedChannelId) ||
          list.find((channel) => channel.name === "general") ||
          list[0] ||
          null;
        setSelectedChannel(gen);
        selectedChannelRef.current = gen;
      } else {
        setChannels(SEEDED_CHANNELS);
        setSelectedChannel(SEEDED_CHANNELS[0]);
        selectedChannelRef.current = SEEDED_CHANNELS[0];
      }
    } catch (err) {
      setChannels([]);
      setSelectedChannel(null);
      selectedChannelRef.current = null;
      setChannelsError(
        err.response?.data?.message || "Couldn't load channels. Please try again.",
      );
    } finally {
      setChannelsLoading(false);
    }
  }, [repoId, requestedChannelId]);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  // ── Load messages ────────────────────────────────────────────────────────
  const loadMessages = useCallback(async (channelId, before = null) => {
    const url = before
      ? `/chat/channels/${channelId}/messages?before=${encodeURIComponent(before)}`
      : `/chat/channels/${channelId}/messages`;
    const res = await client.get(url);
    return res.data || [];
  }, []);

  const joinChannel = useCallback(
    async (channel) => {
      const socket = socketRef.current;
      if (!socket) return;
      setJoinError("");
      setMsgsError("");
      setMsgsLoading(true);
      setMessages([]);
      setHasOlder(false);

      if (joinedChannelRef.current && joinedChannelRef.current !== channel._id) {
        socket.emit("channel:leave", joinedChannelRef.current);
        joinedChannelRef.current = null;
      }

      await new Promise((resolve) => {
        socket.emit("channel:join", channel._id, (ack) => {
          if (!ack?.ok) setJoinError(ack?.reason || "Could not join channel.");
          else joinedChannelRef.current = channel._id;
          resolve();
        });
      });

      try {
        const msgs = await loadMessages(channel._id);
        setMessages(msgs);
        setHasOlder(msgs.length === 50);
      } catch (err) {
        setMsgsError(err?.response?.data?.message || "Failed to load messages.");
      } finally {
        setMsgsLoading(false);
      }

      setTimeout(
        () => messagesEndRef.current?.scrollIntoView({ behavior: "auto" }),
        50,
      );
    },
    [loadMessages],
  );

  useEffect(() => {
    if (!selectedChannel) return;
    selectedChannelRef.current = selectedChannel;
    joinChannel(selectedChannel);
  }, [selectedChannel, joinChannel]);

  const handleSelectChannel = (ch) => {
    setSelectedChannel(ch);
    selectedChannelRef.current = ch;
  };

  const handleOpenMeetingsChannel = () => {
    const ch = channels.find((c) => c.name === "meetings");
    if (ch) handleSelectChannel(ch);
  };

  const handleLoadOlder = async () => {
    if (!selectedChannel || messages.length === 0) return;
    const before = messages[0].createdAt;
    setLoadingOlder(true);
    try {
      const older = await loadMessages(selectedChannel._id, before);
      const box = messagesBoxRef.current;
      const prevH = box ? box.scrollHeight : 0;
      setMessages((prev) => {
        const ids = new Set(prev.map((m) => m._id));
        return [...older.filter((m) => !ids.has(m._id)), ...prev];
      });
      setHasOlder(older.length === 50);
      if (box)
        setTimeout(() => {
          box.scrollTop = box.scrollHeight - prevH;
        }, 0);
    } catch (err) {
      setMsgsError(err?.response?.data?.message || "Failed to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleAddChannel = async (name) => {
    const res = await client.post(`/chat/repos/${repoId}/channels`, { name });
    const newCh = res.data;
    setChannels((prev) => [...prev, newCh]);
    handleSelectChannel(newCh);
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || !selectedChannel || joinError) return;
    setText("");
    setSendError("");
    try {
      await client.post(`/chat/channels/${selectedChannel._id}/messages`, {
        text: trimmed,
      });
    } catch (err) {
      setSendError(err?.response?.data?.message || "Failed to send.");
      setText(trimmed);
    }
  };

  const handleJoinMeeting = (roomId) => {
    if (roomId) navigate(`/meet/${roomId}`);
  };

  const handleStartScheduled = async (meeting) => {
    setBusyId(meeting._id);
    try {
      const res = await startMeetingApi(repoId, { meetingId: meeting._id });
      await loadMeetings();
      const roomId = res?.data?.roomId || meeting.roomId;
      if (roomId) navigate(`/meet/${roomId}`);
    } catch (err) {
      setSendError(err?.response?.data?.message || "Failed to start meeting.");
      loadMeetings();
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelScheduled = async (meeting) => {
    if (!window.confirm(`Cancel "${meeting.title || "this meeting"}"?`)) return;
    setBusyId(meeting._id);
    try {
      await cancelMeetingApi(repoId, meeting._id);
      await loadMeetings();
    } catch (err) {
      setSendError(err?.response?.data?.message || "Failed to cancel meeting.");
    } finally {
      setBusyId(null);
    }
  };

  // error toast disappears on its own
  useEffect(() => {
    if (!sendError) return;
    const t = setTimeout(() => setSendError(""), 5000);
    return () => clearTimeout(t);
  }, [sendError]);

  const handleRetry = () => {
    if (selectedChannel) joinChannel(selectedChannel);
  };

  if (channelsLoading) {
    return (
      <div
        style={{
          display: "flex",
          height: "calc(100vh - 120px)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <LoadingState message="Loading channels…" />
      </div>
    );
  }

  if (channelsError) {
    return (
      <div
        style={{
          display: "flex",
          height: "calc(100vh - 120px)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ErrorState message={channelsError} onRetry={loadChannels} />
      </div>
    );
  }

  return (
    <div className="komorebi-shell" style={{ display: "flex", height: "calc(100vh - 120px)", overflow: "hidden" }}>
      <Sidebar
        repoId={repoId}
        channels={channels}
        selectedChannel={selectedChannel}
        onSelectChannel={handleSelectChannel}
        isOwner={isOwner}
        onAddChannel={handleAddChannel}
        liveMeetings={liveMeetings}
        upcomingMeetings={upcomingMeetings}
        hasPast={pastMeetings.length > 0}
        onOpenMeetingsChannel={handleOpenMeetingsChannel}
        canWrite={canWrite}
        onStartMeeting={onMeetingStart}
        callLoading={callLoading}
        onJoin={handleJoinMeeting}
        onScheduled={loadMeetings}
        now={now}
        busyId={busyId}
        onStartScheduled={handleStartScheduled}
        onCancelScheduled={handleCancelScheduled}
      />

      {selectedChannel ? (
        <ChatArea
          selectedChannel={selectedChannel}
          messages={messages}
          msgsLoading={msgsLoading}
          msgsError={msgsError}
          hasOlder={hasOlder}
          loadingOlder={loadingOlder}
          onLoadOlder={handleLoadOlder}
          text={text}
          setText={setText}
          onSend={handleSend}
          joinError={joinError}
          onRetry={handleRetry}
          messagesBoxRef={messagesBoxRef}
          messagesEndRef={messagesEndRef}
          canWrite={canWrite}
          pastMeetings={pastMeetings}
        />
      ) : (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--text-muted)",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <span className="komorebi-empty-illustration"><PixelIcon name="plant" size={30} /></span>
          <span style={{ fontSize: 14 }}>It's a quiet studio... no channels yet.</span>
          {isOwner && (
            <span style={{ fontSize: 12 }}>
              Create a channel using the + button in the sidebar.
            </span>
          )}
        </div>
      )}

      {sendError && (
        <div
          style={{
            position: "fixed",
            bottom: 70,
            right: 20,
            zIndex: 50,
            padding: "8px 14px",
            borderRadius: 3,
            background: "var(--accent-primary-soft)",
            border: "1px solid var(--accent-primary)",
            color: "var(--accent-primary)",
            fontSize: 12,
          }}
        >
          {sendError}
        </div>
      )}
    </div>
  );
}
