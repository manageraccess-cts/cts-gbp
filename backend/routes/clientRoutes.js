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
  createClientHandler,
  getClientsHandler,
  mapGoogleLocationHandler,
  updateClientHandler,
  deleteClientHandler,
  updateLoginStatusHandler,
  resetPasswordHandler,
  getRenewalRemindersHandler,
  renewServiceHandler,
  stopServiceHandler,
} = require(
  "../controllers/clientController"
);


// =====================================================
// CLIENT MANAGEMENT ROUTES
// =====================================================

router.post(
  "/api/cts/clients",
  protect,
  adminOnly,
  createClientHandler
);

router.get(
  "/api/cts/clients",
  protect,
  adminOnly,
  getClientsHandler
);

router.put(
  "/api/cts/clients/:clientId/map-google",
  protect,
  adminOnly,
  mapGoogleLocationHandler
);

router.put(
  "/api/cts/clients/:clientId",
  protect,
  adminOnly,
  updateClientHandler
);

router.delete(
  "/api/cts/clients/:clientId",
  protect,
  adminOnly,
  deleteClientHandler
);

router.patch(
  "/api/cts/clients/:clientId/login-status",
  protect,
  adminOnly,
  updateLoginStatusHandler
);

router.post(
  "/api/cts/clients/:clientId/reset-password",
  protect,
  adminOnly,
  resetPasswordHandler
);

router.get(
  "/api/admin/renewal-reminders",
  protect,
  adminOnly,
  getRenewalRemindersHandler
);

router.post(
  "/api/cts/clients/:clientId/renew-service",
  protect,
  adminOnly,
  renewServiceHandler
);

router.post(
  "/api/cts/clients/:clientId/stop-service",
  protect,
  adminOnly,
  stopServiceHandler
);


module.exports = router;