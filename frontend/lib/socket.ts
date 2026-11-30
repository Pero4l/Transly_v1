import { io, Socket } from "socket.io-client";
import { API_BASE_URL } from "./api";

let socket: Socket | null = null;

export const getSocket = () => {
  if (!socket) {
    const token = typeof window !== "undefined" ? localStorage.getItem("transly_token") : null;

    socket = io(API_BASE_URL, {
      transports: ["websocket"],
      withCredentials: true,
      auth: { token },
    });
  }
  return socket;
};
