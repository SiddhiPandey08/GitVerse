import express from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import {
  createOrStartMeeting,
  getLiveMeeting,
  listMeetings,
  joinMeeting,
  endMeeting,
  // keeping legacy history endpoints for backward compatibility
  getHistory,
  addToHistory,
} from "../controllers/meetingControllers.js";

const router = express.Router();

// New repo‑aware meeting endpoints
router.post("/:repoId/meetings", authMiddleware, createOrStartMeeting);
router.get("/:repoId/meetings/live", authMiddleware, getLiveMeeting);
router.get("/:repoId/meetings", authMiddleware, listMeetings);

// Meeting participant actions (meetingId scoped)
router.post("/meetings/:meetingId/join", authMiddleware, joinMeeting);
router.post("/meetings/:meetingId/end", authMiddleware, endMeeting);

// Legacy history endpoints (may be deprecated)
router.get("/history", authMiddleware, getHistory);
router.post("/history", authMiddleware, addToHistory);

router.get("/me", authMiddleware, (req, res) => {
  res.json({ username: req.user.username });
});

export default router;
