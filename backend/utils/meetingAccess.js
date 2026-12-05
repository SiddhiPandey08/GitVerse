// utils/meetingAccess.js
// Central helper to determine if a user can join a repository meeting.
// Returns true only for repository owners or collaborators. Viewers are denied.

import { getRepoAccess } from "./repoAccess.js";

export const canJoinRepoMeeting = async (user, repoId) => {
  if (!user) return false;
  const access = await getRepoAccess(repoId, user);
  if (!access) return false;
  // Owner or collaborator can join meetings.
  return access.isOwner || access.isCollaborator;
};

