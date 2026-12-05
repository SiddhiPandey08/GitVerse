import client from "./client";

export const login = (credentials) => client.post("/users/login", credentials);
export const signUp = (payload) => client.post("/users/signup", payload);
export const getAllUsers = () => client.get("/users/");
export const getUserProfile = (userId) =>
  client.get(`/users/userProfile/${userId}`);
export const updateUserProfile = (userId, payload) =>
  client.put(`/users/updateProfile/${userId}`, payload);

/**
 * Fetch the current user's activity feed.
 * @param {{ limit?: number, cursor?: string }} params
 */
export const getUserActivity = (params = {}) =>
  client.get("/users/me/activity", { params });
export const updateOwnProfile = (payload) =>
  client.put("/users/me/profile", payload);
export const getPublicProfileByUsername = (username) =>
  client.get(`/users/${encodeURIComponent(username)}/profile`);

