const express =
  require("express");

const router =
  express.Router();

const {
  protect,
} = require(
  "../middleware/authMiddleware"
);

const {
  getClientWorkReport,
} = require(
  "../controllers/workReportController"
);


// =====================================================
// CLIENT WORK REPORT
// =====================================================

router.get(
  "/api/cts/clients/:clientId/work-report",
  protect,
  getClientWorkReport
);


module.exports =
  router;