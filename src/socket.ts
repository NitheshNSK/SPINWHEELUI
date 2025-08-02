// src/socket.ts
import { io, Socket } from "socket.io-client";

const socket: Socket = io(import.meta.env.VITE_API_URL, {
  transports: ["websocket"],
  withCredentials: true,
  autoConnect: false, // Don't auto-connect, we'll connect when user is authenticated
});

// Authentication state
let isAuthenticated = false;

// ✅ Connection management
export const connectSocket = (token?: string) => {
  if (token && socket.disconnected) {
    socket.auth = { token };
    socket.connect();
    isAuthenticated = true;
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
    isAuthenticated = false;
  }
};

// ✅ Logging connection status
socket.on("connect", () => {
  console.log("✅ Socket connected:", socket.id);
});

socket.on("connect_error", (err) => {
  console.error("❌ Socket connection error:", err.message);
});

socket.on("disconnect", (reason) => {
  console.warn("⚠️ Socket disconnected:", reason);
  isAuthenticated = false;
});

socket.on("reconnect", (attemptNumber) => {
  console.log("🔄 Socket reconnected after attempt:", attemptNumber);
});

// Global error handler
socket.on("error", (error) => {
  console.error("🚨 Socket error:", error);
});

export { isAuthenticated };
export default socket;
