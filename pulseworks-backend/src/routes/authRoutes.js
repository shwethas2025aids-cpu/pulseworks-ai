
const express = require("express");

const router = express.Router();

const {
  register,
  login,
  logout,
  getMe,
  adminDashboard,
  memberDashboard,
} = require("../controllers/authController");

const { protect, authorize } = require("../middleware/auth");

// Public routes
router.post("/register", register);
router.post("/login", login);

// Protected authentication routes
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);

// RBAC routes
router.get(
  "/admin",
  protect,
  authorize("admin"),
  adminDashboard
);

router.get(
  "/member",
  protect,
  authorize("member", "admin"),
  memberDashboard
);

module.exports = router;
