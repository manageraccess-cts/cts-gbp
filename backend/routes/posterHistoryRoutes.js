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
  getPosterHistory,
} = require(
  "../controllers/posterHistoryController"
);


// =====================================================
// POSTER HISTORY
// =====================================================

router.get(
  "/api/admin/poster-history",
  protect,
  adminOnly,
  getPosterHistory
);


module.exports =
  router;