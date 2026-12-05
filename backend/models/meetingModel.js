import mongoose from "mongoose";

const meetingSchema = new mongoose.Schema({
  repoId: { type: mongoose.Schema.Types.ObjectId, ref: "Repository", required: true, index: true },
  title: { type: String, trim: true },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  // status is the single source of truth – do NOT write separate live/active flags
  status: {
    type: String,
    enum: ["scheduled", "live", "ended", "cancelled"],
    default: "scheduled",
  },
  scheduledFor: { type: Date },
  startedAt: { type: Date },
  endedAt: { type: Date },
  participants: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    joinedAt: { type: Date },
    leftAt: { type: Date },
  }],
  // Legacy / compatibility fields (kept so existing data doesn't break)
  meetingCode: { type: String },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  date: { type: Date, default: Date.now },
  roomId: { type: String },
  messageId: { type: mongoose.Schema.Types.ObjectId, ref: "ChatMessage" },
});

// Compound index for efficient lookup by repo and status
meetingSchema.index({ repoId: 1, status: 1 });

export default mongoose.model("Meeting", meetingSchema);
