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
  getClientDashboard,
  getClientDashboardHtml,
  downloadClientPdfReport,
} = require(
  "../controllers/reportController"
);


// =====================================================
// CLIENT DASHBOARD
// =====================================================

router.get(
  "/api/cts/clients/:clientId/dashboard",
  protect,
  getClientDashboard
);


// =====================================================
// SIMPLE HTML DASHBOARD
// =====================================================

router.get(
  "/client-dashboard/:clientId",
  protect,
  getClientDashboardHtml
);


// =====================================================
// CLIENT PDF REPORT
// =====================================================

router.get(
  "/api/cts/clients/:clientId/report-pdf",
  protect,
  downloadClientPdfReport
);


module.exports =
  router;