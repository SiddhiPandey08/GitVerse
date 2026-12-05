// channels.js — API client for the chat/channel endpoints.
// Talks to: backend chat.router.js via client.js.

import client from "./client";

/** List all channels for a repository. Auto-provisions general/collab-requests/meetings. */
export const listChannels = (repoId) =>
  client.get(`/chat/repos/${repoId}/channels`);

/** Create a custom channel in a repository (owner only). */
export const createChannel = (repoId, name) =>
  client.post(`/chat/repos/${repoId}/channels`, { name });

/** Fetch message history for a channel (up to 50, oldest-first). */
export const getChannelMessages = (channelId, before = null) =>
  client.get(`/chat/channels/${channelId}/messages`, {
    params: before ? { before } : {},
  });

