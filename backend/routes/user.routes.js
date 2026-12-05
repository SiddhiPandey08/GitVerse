import express from "express";
import rateLimit from "express-rate-limit";
import {
  getAllUsers,
  signUp,
  login,
  getUser,
  updateUser,
  deleteUser,
  getUserActivity,
  updateOwnProfile,
  getPublicProfile,
} from "../controllers/userControllers.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const userRouter = express.Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts, please try again later" },
});

userRouter.get("/", authMiddleware, getAllUsers);
userRouter.post("/signup", authLimiter, signUp);
userRouter.post("/login", authLimiter, login);
userRouter.get("/userProfile/:id", authMiddleware, getUser);

// Activity feed for the current user
userRouter.get("/me/activity", authMiddleware, getUserActivity);
userRouter.put("/me/profile", authMiddleware, updateOwnProfile);
userRouter.get("/:username/profile", authMiddleware, getPublicProfile);

const requireSelf = (req, res, next) => {
  if (String(req.user._id) !== String(req.params.id)) {
    return res.status(403).json({ message: "You can only modify your own profile" });
  }
  next();
};

userRouter.put("/updateProfile/:id", authMiddleware, requireSelf, updateUser);
userRouter.delete("/deleteUser/:id", authMiddleware, requireSelf, deleteUser);

export default userRouter;
