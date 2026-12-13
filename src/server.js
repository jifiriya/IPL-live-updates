
import dotenv from "dotenv";
dotenv.config();

import { createServer } from "node:http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import app from "./app.js";
import connectDB from "./config/database.js";
import startTeamChangeListener from "./listeners/teamChangeListener.js";

const PORT = process.env.PORT || 5001;

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

// Authenticate every socket connection using the user's JWT.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication token required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

// Give each user a private room for notifications.
io.on("connection", (socket) => {
  const userRoom = `user:${socket.user.userId}`;

  socket.join(userRoom);

  console.log(`Socket connected: ${socket.user.userId}`);

  socket.on("disconnect", () => {
    console.log(`Socket disconnected: ${socket.user.userId}`);
  });
});

const startServer = async () => {
  try {
    await connectDB();

    // Start watching team updates and send notifications through Socket.IO.
    await startTeamChangeListener(io);

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
