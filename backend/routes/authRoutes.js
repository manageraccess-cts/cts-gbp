const express =
  require("express");

const router =
  express.Router();

const {
  protect,
  adminOnly,
} = require(
  "../middleware/authMiddleware"
);

const {
  createAdmin,
  login,
  getMe,
} = require(
  "../controllers/authController"
);


// =====================================================
// AUTH ROUTES
// =====================================================

router.post(
  "/create-admin",
  protect,
  adminOnly,
  createAdmin
);

router.post(
  "/login",
  login
);

router.get(
  "/me",
  protect,
  getMe
);


module.exports = router;