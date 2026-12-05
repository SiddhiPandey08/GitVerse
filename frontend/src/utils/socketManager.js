import { io } from "socket.io-client";

const sockets = new Set();

export function connectSocket(url, options) {
  const socket = io(url, options);
  sockets.add(socket);
  socket.once("disconnect", () => sockets.delete(socket));
  return socket;
}

export function disconnectAllSockets() {
  sockets.forEach((socket) => socket.disconnect());
  sockets.clear();
}
