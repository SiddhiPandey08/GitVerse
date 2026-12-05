import mongoose from "mongoose";
import { Schema } from "mongoose";

const UserSchema = new Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
  },
  repositories: [
    {
      type: Schema.Types.ObjectId,
      ref: "Repository",
    },
  ],
  followedUsers: [
    {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  ],
  starredRepositories: [
    {
      type: Schema.Types.ObjectId,
      ref: "Repository",
    },
  ],
  bio: { type: String, trim: true, maxlength: 280, default: "" },
  location: { type: String, trim: true, maxlength: 100, default: "" },
  website: {
    type: String,
    trim: true,
    maxlength: 200,
    match: /^(https:\/\/|$)/i,
    default: "",
  },
  socials: {
    type: Map,
    of: {
      type: String,
      trim: true,
      maxlength: 200,
      match: /^(https:\/\/|$)/i,
    },
    default: {},
  },
  skills: {
    type: [{ type: String, trim: true, maxlength: 40 }],
    validate: [(skills) => skills.length <= 20, "A maximum of 20 skills is allowed"],
    default: [],
  },
  pinnedRepos: {
    type: [{ type: Schema.Types.ObjectId, ref: "Repository" }],
    validate: [(repos) => repos.length <= 6, "A maximum of 6 pinned repositories is allowed"],
    default: [],
  },
});

const User = mongoose.model("User", UserSchema);
export default User;
