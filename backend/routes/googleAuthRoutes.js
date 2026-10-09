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
  connectGoogle,
  googleCallback,
  getGoogleAccounts,
  getGoogleLocations,
} = require(
  "../controllers/googleAuthController"
);


// =====================================================
// GOOGLE CONNECTION ROUTES
// =====================================================


// Start Google OAuth
// Leave unchanged for now.
// We will secure the OAuth flow separately.
router.get(
  "/api/google/connect",
  protect,
  adminOnly,
  connectGoogle
);


// Google redirects here after authorization.
// This cannot simply use Bearer-token protection.
router.get(
  "/api/google/callback",
  googleCallback
);


// =====================================================
// GOOGLE BUSINESS ACCOUNTS
// ADMIN ONLY
// =====================================================

router.get(
  "/api/google/accounts",
  protect,
  adminOnly,
  getGoogleAccounts
);


// =====================================================
// GOOGLE BUSINESS LOCATIONS
// ADMIN ONLY
// =====================================================

router.get(
  "/api/google/locations",
  protect,
  adminOnly,
  getGoogleLocations
);


module.exports =
  router;