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
  syncAllNow,
  getSyncHistory,
  getSyncHistoryById,
} = require(
  "../controllers/syncController"
);


// Manual sync all
router.post(
  "/api/admin/sync-all-now",
  protect,
  adminOnly,
  syncAllNow
);


// Sync history list
router.get(
  "/api/admin/sync-history",
  protect,
  adminOnly,
  getSyncHistory
);


// Individual sync history
router.get(
  "/api/admin/sync-history/:id",
  protect,
  adminOnly,
  getSyncHistoryById
);


module.exports = router;