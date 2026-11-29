import { Server } from "socket.io";
import socketAuth from "../middleware/socket.auth.middleware.js";

let io;

const initializeSocket = (server) => {
  const frontendOrigin = process.env.FRONTEND_URL?.replace(/\/+$/, "");
  io = new Server(server, {
    cors: {
      origin: ["http://localhost:5173", "http://127.0.0.1:5173", frontendOrigin].filter(Boolean),
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    const user = socket.data.user;

    console.log("Authenticated Socket.IO client connected");

    if (user.role === "admin") {
      socket.join("admin");
    }

    if (user.role === "user") {
      socket.join(`user_${user._id}`);
    }

    if (user.role === "delivery") {
      socket.join(`delivery_${user._id}`);
    }

    socket.on("disconnect", () => {
      console.log("Socket.IO client disconnected");
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO is not initialized");
  }

  return io;
};

export default initializeSocket;