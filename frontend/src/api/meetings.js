import client from "./client";

export const scheduleMeeting = (repoId, payload) =>
  client.post(`/repositories/${repoId}/meetings/schedule`, payload);

// GET /repositories/:repoId/meetings — ordered: live, then scheduled asc, then ended desc
export const listMeetings = (repoId, params = {}) =>
  client.get(`/repositories/${repoId}/meetings`, { params });

// GET /repositories/:repoId/meetings/live
export const getLiveMeeting = (repoId) =>
  client.get(`/repositories/${repoId}/meetings/live`);

export const getUpcomingMeetings = (repoId) =>
  client.get(`/repositories/${repoId}/meetings/upcoming`);

export const cancelMeeting = (repoId, meetingId) =>
  client.patch(`/repositories/${repoId}/meetings/${meetingId}/cancel`);

export const startMeeting = (repoId) =>
  client.post(`/repositories/${repoId}/meetings`);
