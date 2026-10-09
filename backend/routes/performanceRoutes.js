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
  fetchPerformance,
  getSavedPerformance,
} = require(
  "../controllers/performanceController"
);


// =====================================================
// FETCH GOOGLE PERFORMANCE
// ADMIN ONLY
// =====================================================

router.get(
  "/api/google/performance",
  protect,
  adminOnly,
  fetchPerformance
);


// =====================================================
// GET SAVED PERFORMANCE
// ADMIN ONLY
// =====================================================

router.get(
  "/api/google/saved-performance",
  protect,
  adminOnly,
  getSavedPerformance
);


module.exports =
  router;