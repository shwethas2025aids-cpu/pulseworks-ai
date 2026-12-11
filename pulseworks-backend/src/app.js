const multer = require("multer");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const taskRoutes = require("./routes/taskRoutes");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/authRoutes");
const aiRoutes = require("./routes/aiRoutes");
const documentQARoutes = require("./routes/documentQARoutes");

const app = express();

// Security headers
app.use(helmet());

// Restricted CORS
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Rate limiting
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: "Too many requests. Please try again later.",
  })
);

// Request parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));


app.use(cookieParser());


// MongoDB operator and field-name sanitization
function sanitizeObject(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }

  if (value && typeof value === "object") {
    const clean = {};

    for (const [key, item] of Object.entries(value)) {
      if (!key.startsWith("$") && !key.includes(".")) {
        clean[key] = sanitizeObject(item);
      }
    }

    return clean;
  }

  return typeof value === "string" ? value.trim() : value;
}

app.use((req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeObject(req.body);
  }
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);

// Task routes
app.use("/api/tasks", taskRoutes);


app.use("/api/documents", documentQARoutes);

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "PulseWorks Backend API is running",
  });
});

// Not found handler
app.use((req, res, next) => {
  const error = new Error("Route not found");
  error.status = 404;
  next(error);
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err);

  let status = err.status || 500;
  let message = err.message || "Internal Server Error";

  if (err instanceof multer.MulterError) {
    status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;

    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Image size must not exceed 5 MB"
        : err.message;
  } else if (err.name === "ValidationError") {
    status = 400;
    message = "Validation failed";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid resource ID or value";
  } else if (err.code === 11000) {
    status = 409;
    message = "Duplicate value already exists";
  }

  res.status(status).json({
    success: false,
    message,
  });
});

module.exports = app;

