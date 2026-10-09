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
  syncClientReviews,
  syncAllReviews,
  getClientReviews,
  generateReviewReply,
  editReviewReply,
  approveReviewReply,
  postReviewReply,
  getTodayReviewAutomationClients,
  syncTodayReviewAutomationClients,
  previewTodayReviewAutomation,
  generateTodayReviewAutomationReplies,
  postTodayReviewAutomationReplies,
  runTodayReviewAutomationNow,
} = require(
  "../controllers/reviewController"
);


// =====================================================
// GOOGLE REVIEW ROUTES
// =====================================================


// Sync one business
router.post(
  "/api/google/clients/:clientId/reviews/sync",
  protect,
  adminOnly,
  syncClientReviews
);


// Sync all eligible businesses
router.post(
  "/api/google/reviews/sync-all",
  protect,
  adminOnly,
  syncAllReviews
);


// Get saved reviews
router.get(
  "/api/google/clients/:clientId/reviews",
  protect,
  adminOnly,
  getClientReviews
);


// Generate AI reply
router.post(
  "/api/ai/reviews/:mongoReviewId/generate-reply",
  protect,
  adminOnly,
  generateReviewReply
);


// Edit AI reply
router.patch(
  "/api/ai/reviews/:mongoReviewId/edit-reply",
  protect,
  adminOnly,
  editReviewReply
);


// Approve AI reply
router.post(
  "/api/ai/reviews/:mongoReviewId/approve-reply",
  protect,
  adminOnly,
  approveReviewReply
);


// Post approved reply to Google
router.post(
  "/api/google/reviews/:mongoReviewId/post-reply",
  protect,
  adminOnly,
  postReviewReply
);

router.get(
  "/api/admin/review-automation/eligible-today",
  protect,
  adminOnly,
  getTodayReviewAutomationClients
);

router.post(
  "/api/admin/review-automation/sync-today",
  protect,
  adminOnly,
  syncTodayReviewAutomationClients
);

router.get(
  "/api/admin/review-automation/preview-today",
  protect,
  adminOnly,
  previewTodayReviewAutomation
);

router.post(
  "/api/admin/review-automation/generate-today",
  protect,
  adminOnly,
  generateTodayReviewAutomationReplies
);

router.post(
  "/api/admin/review-automation/post-generated",
  protect,
  adminOnly,
  postTodayReviewAutomationReplies
);

router.post(
  "/api/admin/review-automation/run-today",
  protect,
  adminOnly,
  runTodayReviewAutomationNow
);


module.exports = router;