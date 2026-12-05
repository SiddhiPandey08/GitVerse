const configuredApiUrl = import.meta.env.VITE_API_URL;

if (!configuredApiUrl && import.meta.env.PROD) {
  throw new Error(
    "VITE_API_URL is required in production. Set it to the deployed API URL before building.",
  );
}

export const API_URL = configuredApiUrl || "http://localhost:3000";
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL;
