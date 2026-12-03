const express = require("express");
const rateLimit = require("express-rate-limit");
const { protect } = require("../middleware/auth");
const { summarizeTask } = require("../controllers/aiController");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "AI summary limit reached. Try again in 15 minutes.",
  },
});

router.post("/summarize", protect, aiLimiter, summarizeTask);

module.exports = router;
