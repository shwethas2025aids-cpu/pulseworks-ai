
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./models/User");

let io;

function initializeSocket(server) {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  // Authenticate socket using the existing JWT cookie
  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie || "";

      const tokenCookie = cookieHeader
        .split("; ")
        .find((cookie) => cookie.startsWith("token="));

      if (!tokenCookie) {
        return next(new Error("Authentication required"));
      }

      const token = tokenCookie.substring("token=".length);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id);

      if (!user) {
        return next(new Error("User not found"));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };

      next();
    } catch (error) {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.user.name}`);

    socket.join("workspace");

    socket.emit("activity:connected", {
      message: "Connected to live workspace",
      user: socket.user,
    });

    socket.on("chat:send", (data) => {
      if (!data || typeof data.message !== "string") return;

      const message = data.message.trim();

      if (!message || message.length > 1000) return;

      io.to("workspace").emit("chat:message", {
        userId: socket.user.id,
        userName: socket.user.name,
        message,
        timestamp: new Date(),
      });
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.user.name}`);
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error("Socket.io has not been initialized");
  }

  return io;
}

module.exports = { initializeSocket, getIO };
