import User from "../models/userModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { MongoClient, ObjectId } from "mongodb";
import mongoose from "mongoose";
import Repository from "../models/repoModel.js";
import { handleControllerError } from "../utils/handleControllerError.js";

let _client = null;
let connected = false;
const PROFILE_FIELDS = ["bio", "location", "website", "socials", "skills", "pinnedRepos"];
const HTTPS_URL = /^https:\/\/\S+$/i;

const validateProfile = async (payload, userId) => {
  const errors = [];
  if (payload.bio !== undefined && (typeof payload.bio !== "string" || payload.bio.length > 280)) {
    errors.push("bio must be 280 characters or fewer");
  }
  if (payload.location !== undefined && (typeof payload.location !== "string" || payload.location.length > 100)) {
    errors.push("location must be 100 characters or fewer");
  }
  if (payload.website !== undefined && payload.website !== "" && !HTTPS_URL.test(payload.website)) {
    errors.push("website must be an https URL");
  }
  if (payload.socials !== undefined) {
    if (!payload.socials || typeof payload.socials !== "object" || Array.isArray(payload.socials)) {
      errors.push("socials must be an object");
    } else if (Object.keys(payload.socials).length > 8) {
      errors.push("a maximum of 8 social links is allowed");
    } else if (Object.values(payload.socials).some((url) => url !== "" && !HTTPS_URL.test(url))) {
      errors.push("social links must be https URLs");
    }
  }
  if (payload.skills !== undefined) {
    if (!Array.isArray(payload.skills) || payload.skills.length > 20 ||
        payload.skills.some((skill) => typeof skill !== "string" || skill.length > 40)) {
      errors.push("skills must contain at most 20 values of 40 characters or fewer");
    }
  }
  if (payload.pinnedRepos !== undefined) {
    if (!Array.isArray(payload.pinnedRepos) || payload.pinnedRepos.length > 6 ||
        payload.pinnedRepos.some((id) => !mongoose.isValidObjectId(id))) {
      errors.push("pinnedRepos must contain at most 6 valid repository ids");
    } else {
      const ownedOrCollaborated = await Repository.countDocuments({
        _id: { $in: payload.pinnedRepos },
        $or: [{ owner: userId }, { collaborators: userId }],
      });
      if (ownedOrCollaborated !== payload.pinnedRepos.length) {
        errors.push("pinned repositories must be owned or collaborated repositories");
      }
    }
  }
  return errors;
};

function getClient() {
  if (!_client) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not defined in environment");
    _client = new MongoClient(uri);
  }
  return _client;
}

export async function connectClient() {
  const client = getClient();
  if (!connected) {
    await client.connect();
    connected = true;
    console.log("Connected to MongoDB client");
  }
  return client;
}

export const signUp = async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const client = await connectClient();
    const db = client.db("GitVerse");
    const userCollection = db.collection("users");
    const user = await userCollection.findOne({ username });
    if (user) {
      return res.status(400).json({ message: "User already exists" });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = {
      username,
      password: hashedPassword,
      email,
      bio: "",
      location: "",
      website: "",
      repositories: [],
      followedUsers: [],
      starRepos: [],
    };

    const result = await userCollection.insertOne(newUser);
    const userId = result.insertedId.toString();

    const token = jwt.sign({ id: userId }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });

    res.json({ token, userId, username });
  } catch (error) {
    console.error("Error signing up:", error);
    return handleControllerError(res, error, "userControllers");
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const client = await connectClient();
    const db = client.db("GitVerse");
    const usersCollection = db.collection("users");

    const user = await usersCollection.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials!" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials!" });
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "1h",
    });
    res.json({ token, userId: user._id, username: user.username });
  } catch (err) {
    return handleControllerError(res, err, "userControllers");
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const client = await connectClient();
    const db = client.db("GitVerse");
    const usersCollection = db.collection("users");
    const users = await usersCollection.find({}).toArray();
    res.json(users);
  } catch (error) {
    return handleControllerError(res, error, "userControllers");
  }
};

export const getUser = async (req, res) => {
  const currentID = req.params.id;
  try {
    const client = await connectClient();
    const db = client.db("GitVerse");
    const usersCollection = db.collection("users");
    const user = await usersCollection.findOne({
      _id: new ObjectId(currentID),
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    return handleControllerError(res, error, "userControllers");
  }
};

export const updateUser = async (req, res) => {
  const currentID = req.params.id;
  const { username, email, password, bio, location, website } = req.body;
  try {
    const client = await connectClient();
    const db = client.db("GitVerse");
    const usersCollection = db.collection("users");

    const updateFields = {};
    if (username !== undefined) updateFields.username = username;
    if (email !== undefined) updateFields.email = email;
    if (bio !== undefined) updateFields.bio = bio;
    if (location !== undefined) updateFields.location = location;
    if (website !== undefined) updateFields.website = website;

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateFields.password = await bcrypt.hash(password, salt);
    }

    const result = await usersCollection.findOneAndUpdate(
      { _id: new ObjectId(currentID) },
      { $set: updateFields },
      { returnDocument: "after" },
    );

    if (!result) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(result);
  } catch (error) {
    return handleControllerError(res, error, "userControllers");
  }
};

/**
 * GET /users/me/activity?limit=20&cursor=
 * Returns a merged, reverse-chronological activity feed for the current user.
 * Event types: commit_pushed, issue_opened, repo_created, meeting_joined, collaborator_changed.
 * Each item: { _id, type, repoId, repoName, createdAt, meta }
 * Cursor: ISO date string of the last item's createdAt (items older than cursor are returned).
 */
export const getUserActivity = async (req, res) => {
  try {
    const userId = req.user._id;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const cursor = req.query.cursor ? new Date(req.query.cursor) : null;

    const db = mongoose.connection.db;

    const cursorFilter = cursor ? { $lt: cursor } : null;

    // Helper: build $match for createdAt cursor
    const withCursor = (base) =>
      cursorFilter ? { ...base, createdAt: cursorFilter } : base;

    // 1. Commits pushed by this user
    const commits = await db
      .collection("commits")
      .aggregate([
        { $match: withCursor({ author: userId }) },
        { $sort: { createdAt: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: "repositories",
            localField: "repository",
            foreignField: "_id",
            as: "repo",
          },
        },
        { $unwind: { path: "$repo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            type: { $literal: "commit_pushed" },
            repoId: "$repository",
            repoName: { $ifNull: ["$repo.name", "unknown"] },
            createdAt: 1,
            meta: { message: "$message", sha: "$sha" },
          },
        },
      ])
      .toArray();

    // 2. Issues opened by this user
    const issues = await db
      .collection("issues")
      .aggregate([
        { $match: withCursor({ author: userId }) },
        { $sort: { createdAt: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: "repositories",
            localField: "repository",
            foreignField: "_id",
            as: "repo",
          },
        },
        { $unwind: { path: "$repo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            type: { $literal: "issue_opened" },
            repoId: "$repository",
            repoName: { $ifNull: ["$repo.name", "unknown"] },
            createdAt: 1,
            meta: { title: "$title", status: "$status" },
          },
        },
      ])
      .toArray();

    // 3. Repos created by this user
    const repos = await db
      .collection("repositories")
      .aggregate([
        { $match: withCursor({ owner: userId }) },
        { $sort: { createdAt: -1 } },
        { $limit: limit },
        {
          $project: {
            _id: 1,
            type: { $literal: "repo_created" },
            repoId: "$_id",
            repoName: "$name",
            createdAt: 1,
            meta: { visibility: "$visibility" },
          },
        },
      ])
      .toArray();

    // 4. Meetings joined by this user (participant entry)
    const meetings = await db
      .collection("meetings")
      .aggregate([
        {
          $match: {
            "participants.userId": userId,
            ...(cursorFilter
              ? { "participants.joinedAt": cursorFilter }
              : {}),
          },
        },
        { $sort: { startedAt: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: "repositories",
            localField: "repoId",
            foreignField: "_id",
            as: "repo",
          },
        },
        { $unwind: { path: "$repo", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            type: { $literal: "meeting_joined" },
            repoId: "$repoId",
            repoName: { $ifNull: ["$repo.name", "unknown"] },
            createdAt: "$startedAt",
            meta: { title: "$title", status: "$status" },
          },
        },
      ])
      .toArray();

    // Merge all, sort by createdAt desc, paginate
    const all = [...commits, ...issues, ...repos, ...meetings]
      .filter((x) => x.createdAt) // drop items without a date
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, limit);

    const nextCursor =
      all.length === limit ? all[all.length - 1].createdAt : null;

    res.json({ results: all, nextCursor });
  } catch (err) {
    console.error("getUserActivity error:", err);
    return handleControllerError(res, err, "userControllers");
  }
};

export const deleteUser = async (req, res) => {
  const currentID = req.params.id;
  try {
    const client = await connectClient();
    const db = client.db("GitVerse");
    const usersCollection = db.collection("users");

    const result = await usersCollection.deleteOne({
      _id: new ObjectId(currentID),
    });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    return handleControllerError(res, error, "userControllers");
  }
};

export const updateOwnProfile = async (req, res) => {
  const payload = req.body || {};
  const unknownFields = Object.keys(payload).filter((field) => !PROFILE_FIELDS.includes(field));
  if (unknownFields.length) {
    return res.status(400).json({ message: `Unsupported profile fields: ${unknownFields.join(", ")}` });
  }
  const errors = await validateProfile(payload, req.user._id);
  if (errors.length) return res.status(400).json({ message: errors.join("; ") });

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: payload },
    { new: true, runValidators: true, select: "-password" },
  );
  if (!user) return res.status(404).json({ message: "User not found" });
  return res.json(user);
};

export const getPublicProfile = async (req, res) => {
  const user = await User.findOne({ username: req.params.username }).select(
    "username bio location website socials skills pinnedRepos createdAt",
  );
  if (!user) return res.status(404).json({ message: "User not found" });

  const repositories = await Repository.find({
    owner: user._id,
    $or: [
      { visibility: true },
      { owner: req.user._id },
      { collaborators: req.user._id },
    ],
  }).select("name description visibility owner");

  return res.json({ user, repositories });
};
