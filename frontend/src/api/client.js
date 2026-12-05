import axios from "axios";
import { disconnectAllSockets } from "../utils/socketManager";
import { API_URL } from "../config/runtimeConfig";

const client = axios.create({
  baseURL: API_URL,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      localStorage.removeItem("username");
      disconnectAllSockets();
      delete client.defaults.headers.common.Authorization;
      if (window.location.pathname !== "/auth") {
        window.location.replace("/auth");
      }
    }
    return Promise.reject(error);
  },
);

export default client;
