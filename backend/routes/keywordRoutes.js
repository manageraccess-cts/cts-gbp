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
  fetchKeywords,
  fetchKeywordTrend,
  getClientKeywords,
} = require(
  "../controllers/keywordController"
);


router.get(
  "/api/google/keywords",
  protect,
  adminOnly,
  fetchKeywords
);

router.get(
  "/api/google/keywords-trend",
  protect,
  adminOnly,
  fetchKeywordTrend
);

router.get(
  "/api/cts/clients/:clientId/keywords",
  protect,
  getClientKeywords
);


module.exports = router;